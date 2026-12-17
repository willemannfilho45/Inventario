import type { SupabaseClient } from '@supabase/supabase-js'
import { db as bancoPadrao, gravarMeta, type BancoLocal } from './db'
import type { Foto } from './types'

/** O que o sincronizador precisa do servidor (permite testar sem Supabase) */
export interface Remoto {
  listar(tabela: string): Promise<Record<string, unknown>[]>
  gravar(tabela: string, linhas: Record<string, unknown>[], conflito: string): Promise<void>
  enviarFoto(caminho: string, blob: Blob): Promise<void>
  apagarFoto(caminho: string): Promise<void>
}

export function remotoSupabase(sb: SupabaseClient): Remoto {
  return {
    async listar(tabela) {
      const todas: Record<string, unknown>[] = []
      for (let de = 0; ; de += 1000) {
        const { data, error } = await sb.from(tabela).select('*').range(de, de + 999)
        if (error) throw error
        todas.push(...(data ?? []))
        if (!data || data.length < 1000) break
      }
      return todas
    },
    async gravar(tabela, linhas, conflito) {
      for (let i = 0; i < linhas.length; i += 200) {
        const { error } = await sb.from(tabela).upsert(linhas.slice(i, i + 200), { onConflict: conflito })
        if (error) throw error
      }
    },
    async enviarFoto(caminho, blob) {
      const { error } = await sb.storage.from('fotos').upload(caminho, blob, { contentType: 'image/jpeg', upsert: true })
      if (error) throw error
    },
    async apagarFoto(caminho) {
      await sb.storage.from('fotos').remove([caminho])
    },
  }
}

/** O servidor recusou por falta de permissão (nível de acesso) ou porque o item não existe mais lá */
export function ehRecusa(e: unknown): boolean {
  const o = (e ?? {}) as { code?: string; message?: string; statusCode?: string | number; status?: number }
  return o.code === '42501' || o.code === '23503' || String(o.statusCode ?? o.status) === '403'
    || /row-level security|sem permiss/i.test(o.message ?? '')
}

const LOCAIS = ['pendente', 'blob', 'miniatura', 'valor_total']
function paraServidor<T extends object>(r: T): Record<string, unknown> {
  const o: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(r)) if (!LOCAIS.includes(k)) o[k] = v
  if (o.criado_por === null) delete o.criado_por
  return o
}

type NomeTabela = 'setores' | 'categorias' | 'relatorios' | 'inventarios' | 'itens' | 'fotos' | 'conferencias'
const ORDEM: { tabela: NomeTabela; conflito: string }[] = [
  { tabela: 'setores', conflito: 'id' },
  { tabela: 'categorias', conflito: 'id' },
  { tabela: 'relatorios', conflito: 'id' },
  { tabela: 'inventarios', conflito: 'id' },
  { tabela: 'itens', conflito: 'id' },
  { tabela: 'fotos', conflito: 'id' },
  { tabela: 'conferencias', conflito: 'inventario_id,item_id' },
]

/**
 * Envia tudo que está marcado como pendente e depois baixa a versão do servidor.
 * Alterações que o servidor recusa por falta de permissão são desfeitas neste aparelho
 * (voltam a ser iguais ao servidor), para não travar o envio do resto.
 * Devolve quantas foram desfeitas.
 */
export async function sincronizar(remoto: Remoto, banco: BancoLocal = bancoPadrao): Promise<{ recusadas: number }> {
  let recusadas = 0
  const chaveDe = (tabela: string, p: Record<string, unknown>) => (tabela === 'conferencias' ? [p.inventario_id, p.item_id] : p.id)
  // 1) ENVIAR
  for (const { tabela, conflito } of ORDEM) {
    const t = banco.table(tabela)
    const pendentes = (await t.where('pendente').equals(1).toArray()) as Record<string, unknown>[]
    if (!pendentes.length) continue
    if (tabela === 'fotos') {
      for (const f of pendentes as unknown as Foto[]) {
        try {
          if (f.excluido_em) await remoto.apagarFoto(f.caminho).catch(() => undefined)
          else if (f.blob) await remoto.enviarFoto(f.caminho, f.blob)
          await remoto.gravar('fotos', [paraServidor(f)], 'id')
        } catch (e) {
          if (!ehRecusa(e)) throw e
          recusadas++
          await banco.fotos.delete(f.id)
          continue
        }
        // a foto já está no servidor: guarda só a miniatura para economizar espaço
        await banco.fotos.update(f.id, { pendente: 0, blob: undefined })
      }
      continue
    }
    let aceitas = pendentes
    const recusadasAqui: Record<string, unknown>[] = []
    try {
      await remoto.gravar(tabela, pendentes.map(paraServidor), conflito)
    } catch (e) {
      if (!ehRecusa(e)) throw e
      // descobre quais linhas foram recusadas enviando uma a uma
      aceitas = []
      for (const p of pendentes) {
        try {
          await remoto.gravar(tabela, [paraServidor(p)], conflito)
          aceitas.push(p)
        } catch (e2) {
          if (!ehRecusa(e2)) throw e2
          recusadasAqui.push(p)
        }
      }
    }
    await banco.transaction('rw', t, async () => {
      for (const p of aceitas) {
        const chave = chaveDe(tabela, p)
        const atual = (await t.get(chave as never)) as Record<string, unknown> | undefined
        // só limpa se não foi alterado de novo durante o envio
        if (atual && atual.atualizado_em === p.atualizado_em) await t.update(chave as never, { pendente: 0 } as never)
      }
      // recusadas: apaga a cópia local; a versão do servidor volta na etapa "BAIXAR"
      for (const p of recusadasAqui) await t.delete(chaveDe(tabela, p) as never)
    })
    recusadas += recusadasAqui.length
  }

  // 2) BAIXAR
  for (const { tabela } of ORDEM) {
    const linhas = await remoto.listar(tabela)
    const t = banco.table(tabela)
    await banco.transaction('rw', t, async () => {
      for (const l of linhas) {
        const chave = chaveDe(tabela, l)
        const local = (await t.get(chave as never)) as Record<string, unknown> | undefined
        if (local?.pendente === 1) continue // alteração local ainda não enviada vence
        const novo: Record<string, unknown> = { ...l, pendente: 0 }
        for (const k of ['valor_contabil', 'valor_mercado'])
          if (novo[k] !== null && novo[k] !== undefined) novo[k] = Number(novo[k])
        delete novo.valor_total
        if (tabela === 'fotos' && local) novo.miniatura = local.miniatura
        await t.put(novo as never)
      }
    })
  }
  await gravarMeta('ultimaSincronizacao', new Date().toISOString(), banco)
  return { recusadas }
}

/** Quantos itens têm alguma alteração aguardando envio */
export async function contarAguardando(banco: BancoLocal = bancoPadrao): Promise<number> {
  const ids = new Set<string>()
  ;(await banco.itens.where('pendente').equals(1).primaryKeys()).forEach((k) => ids.add(k))
  ;(await banco.fotos.where('pendente').equals(1).toArray()).forEach((f) => ids.add(f.item_id))
  ;(await banco.conferencias.where('pendente').equals(1).toArray()).forEach((c) => ids.add(c.item_id))
  return ids.size
}
