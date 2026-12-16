import { db, RELATORIO_PADRAO } from './db'
import { agora, idInventario, normalizar, novoId } from './format'
import { agendarSync } from './estado'
import { supabase } from './supabase'
import type { Foto, FotoRascunho, Item, Opcao, Situacao } from './types'

async function usuarioId(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.user.id ?? null
}

export type DadosItem = Pick<Item,
  'quantidade' | 'descricao' | 'ano_compra' | 'categoria_id' | 'categoria_outro' | 'setor_outro' | 'setor_id' | 'valor_contabil' | 'valor_mercado' | 'observacoes'>

/** Salva a ficha (nova ou existente), as fotos novas e a situação no inventário */
export async function salvarItem(opts: {
  id?: string
  dados: DadosItem
  fotosNovas: FotoRascunho[]
  fotosRemovidas: string[]
  inventarioId?: string | null
  situacao?: Situacao | null
  /** relatório onde o item novo entra */
  relatorioId?: string | null
}): Promise<string> {
  const t = agora()
  const id = opts.id ?? novoId()
  const criado_por = opts.id ? undefined : await usuarioId()
  await db.transaction('rw', db.itens, db.fotos, db.conferencias, async () => {
    const atual = opts.id ? await db.itens.get(opts.id) : undefined
    const item: Item = {
      origem: null,
      criado_por: criado_por ?? null,
      criado_em: t,
      excluido_em: null,
      ...atual,
      ...opts.dados,
      relatorio_id: atual?.relatorio_id ?? opts.relatorioId ?? RELATORIO_PADRAO,
      descricao: opts.dados.descricao.trim(),
      observacoes: opts.dados.observacoes?.trim() || null,
      id,
      atualizado_em: t,
      pendente: 1,
    }
    await db.itens.put(item)
    const existentes = await db.fotos.where('item_id').equals(id).filter((f) => !f.excluido_em).count()
    let ordem = existentes
    for (const f of opts.fotosNovas) {
      const foto: Foto = {
        id: f.id, item_id: id, caminho: `${id}/${f.id}.jpg`, ordem: ordem++, criado_em: t, atualizado_em: t,
        excluido_em: null, blob: f.blob, miniatura: f.miniatura, pendente: 1,
      }
      await db.fotos.put(foto)
    }
    for (const fid of opts.fotosRemovidas) await db.fotos.update(fid, { excluido_em: t, atualizado_em: t, pendente: 1 })
    if (opts.inventarioId && opts.situacao)
      await db.conferencias.put({ inventario_id: opts.inventarioId, item_id: id, situacao: opts.situacao, atualizado_em: t, pendente: 1 })
  })
  agendarSync()
  return id
}

export async function excluirItem(id: string) {
  const t = agora()
  await db.itens.update(id, { excluido_em: t, atualizado_em: t, pendente: 1 })
  agendarSync()
}

export async function definirSituacao(inventarioId: string, itemId: string, situacao: Situacao) {
  await db.conferencias.put({ inventario_id: inventarioId, item_id: itemId, situacao, atualizado_em: agora(), pendente: 1 })
  agendarSync()
}

export async function criarInventario(ano: number) {
  const id = idInventario(ano)
  if (await db.inventarios.get(id)) return id
  const t = agora()
  await db.inventarios.put({ id, ano, criado_em: t, atualizado_em: t, pendente: 1 })
  agendarSync()
  return id
}

type Lista = 'setores' | 'categorias'
export async function adicionarOpcao(lista: Lista, nome: string) {
  const tabela = db[lista]
  const todas = await tabela.toArray()
  const ordem = Math.max(0, ...todas.map((o) => o.ordem)) + 1
  const o: Opcao = { id: novoId(), nome: nome.trim(), ordem, ativo: true, atualizado_em: agora(), pendente: 1 }
  await tabela.put(o)
  agendarSync()
  return o
}
export async function alterarOpcao(lista: Lista, id: string, mudancas: Partial<Pick<Opcao, 'nome' | 'ativo' | 'ordem'>>) {
  await db[lista].update(id, { ...mudancas, atualizado_em: agora(), pendente: 1 })
  agendarSync()
}

/** Grava as linhas importadas da planilha. Devolve quantos itens foram criados. */
export async function gravarImportacao(
  linhas: import('./importar').LinhaImportada[],
  categoriaPadrao: string | null,
  relatorioId: string,
): Promise<number> {
  const t = agora()
  const usuario = await usuarioId()
  let criados = 0
  await db.transaction('rw', [db.itens, db.setores, db.categorias, db.inventarios, db.conferencias], async () => {
    const setores = await db.setores.toArray()
    const categorias = await db.categorias.toArray()
    const achar = async (lista: 'setores' | 'categorias', todas: Opcao[], nome: string | null) => {
      if (!nome) return null
      const n = normalizar(nome)
      let o = todas.find((x) => normalizar(x.nome) === n)
      if (!o) {
        o = { id: novoId(), nome: nome.trim(), ordem: Math.max(0, ...todas.map((x) => x.ordem)) + 1, ativo: true, atualizado_em: t, pendente: 1 }
        todas.push(o)
        await db[lista].put(o)
      }
      return o.id
    }
    const invPorAno = new Map((await db.inventarios.toArray()).map((i) => [i.ano, i.id]))
    for (const l of linhas) {
      const d = l.dados
      const id = novoId()
      await db.itens.put({
        id, relatorio_id: relatorioId, quantidade: d.quantidade, descricao: d.descricao, ano_compra: d.ano_compra,
        setor_id: await achar('setores', setores, d.setor),
        categoria_id: (await achar('categorias', categorias, d.categoria)) ?? categoriaPadrao, categoria_outro: null, setor_outro: null,
        valor_contabil: d.valor_contabil, valor_mercado: d.valor_mercado, observacoes: d.observacoes, origem: d.origem,
        criado_por: usuario, criado_em: t, atualizado_em: t, excluido_em: null, pendente: 1,
      })
      for (const c of d.conferencias) {
        let inv = invPorAno.get(c.ano)
        if (!inv) {
          inv = idInventario(c.ano)
          await db.inventarios.put({ id: inv, ano: c.ano, criado_em: t, atualizado_em: t, pendente: 1 })
          invPorAno.set(c.ano, inv)
        }
        await db.conferencias.put({ inventario_id: inv, item_id: id, situacao: c.situacao, atualizado_em: t, pendente: 1 })
      }
      criados++
    }
  })
  agendarSync()
  return criados
}

// ---------------- relatórios (listas separadas de itens) ----------------
export async function criarRelatorio(nome: string): Promise<string> {
  const t = agora()
  const id = novoId()
  await db.relatorios.put({ id, nome: nome.trim(), criado_em: t, atualizado_em: t, excluido_em: null, pendente: 1 })
  agendarSync()
  return id
}
export async function renomearRelatorio(id: string, nome: string) {
  await db.relatorios.update(id, { nome: nome.trim(), atualizado_em: agora(), pendente: 1 })
  agendarSync()
}
/** Exclui o relatório e os itens dele (ficam guardados no banco com a data da exclusão) */
export async function excluirRelatorio(id: string) {
  const t = agora()
  await db.transaction('rw', db.relatorios, db.itens, async () => {
    await db.relatorios.update(id, { excluido_em: t, atualizado_em: t, pendente: 1 })
    const itens = await db.itens.filter((i) => (i.relatorio_id ?? RELATORIO_PADRAO) === id && !i.excluido_em).toArray()
    for (const i of itens) await db.itens.update(i.id, { excluido_em: t, atualizado_em: t, pendente: 1 })
  })
  agendarSync()
}
