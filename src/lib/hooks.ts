import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { db, RELATORIO_PADRAO } from './db'
import { reduzirImagem } from './image'
import { supabase } from './supabase'
import type { Conferencia, Foto, Inventario, Item, Opcao, Relatorio, Situacao } from './types'

const vazio: never[] = []

/** Itens do relatório em uso (ou de outro relatório, se informado) */
export function useItens(relatorioId?: string): Item[] {
  const ativo = useRelatorioAtivo()
  // enquanto o relatório em uso não carregou, não mostra itens (evita piscar a lista de outro)
  const rid = relatorioId ?? ativo?.id ?? null
  return useLiveQuery(
    () => (rid ? db.itens.filter((i) => !i.excluido_em && (i.relatorio_id ?? RELATORIO_PADRAO) === rid).toArray() : []),
    [rid], vazio as Item[],
  ) ?? vazio
}

/** Todos os itens de todos os relatórios (para contagens na aba Relatórios) */
export function useTodosItens(): Item[] {
  return useLiveQuery(() => db.itens.filter((i) => !i.excluido_em).toArray(), [], vazio as Item[]) ?? vazio
}

export function useRelatorios(): Relatorio[] {
  const rs = useLiveQuery(() => db.relatorios.filter((r) => !r.excluido_em).toArray(), [], vazio as Relatorio[])
  return [...rs].sort((a, b) => a.criado_em.localeCompare(b.criado_em) || a.nome.localeCompare(b.nome, 'pt-BR'))
}

// ---------------- relatório em uso (preferência do aparelho) ----------------
const CHAVE_REL = 'relatorioAtivo'
const ouvintesRel = new Set<() => void>()
export function definirRelatorioAtivo(id: string) {
  localStorage.setItem(CHAVE_REL, id)
  ouvintesRel.forEach((f) => f())
}
export function useRelatorioAtivo(): Relatorio | null {
  const relatorios = useRelatorios()
  const escolhido = useSyncExternalStore(
    (f) => (ouvintesRel.add(f), () => ouvintesRel.delete(f)),
    () => localStorage.getItem(CHAVE_REL),
  )
  return relatorios.find((r) => r.id === escolhido) ?? relatorios.find((r) => r.id === RELATORIO_PADRAO) ?? relatorios[0] ?? null
}

export function useListas() {
  const setores = useLiveQuery(() => db.setores.toArray(), [], vazio as Opcao[])
  const categorias = useLiveQuery(() => db.categorias.toArray(), [], vazio as Opcao[])
  const ord = (a: Opcao, b: Opcao) => a.ordem - b.ordem || a.nome.localeCompare(b.nome)
  return { setores: [...setores].sort(ord), categorias: [...categorias].sort(ord) }
}

export function useInventarios(): Inventario[] {
  return useLiveQuery(() => db.inventarios.orderBy('ano').toArray(), [], vazio as Inventario[])
}

export function useConferencias(): Conferencia[] {
  return useLiveQuery(() => db.conferencias.toArray(), [], vazio as Conferencia[])
}

/** Fotos não excluídas agrupadas por item */
export function useFotosPorItem(): Map<string, Foto[]> {
  const fotos = useLiveQuery(() => db.fotos.filter((f) => !f.excluido_em).toArray(), [], vazio as Foto[])
  const m = new Map<string, Foto[]>()
  for (const f of fotos) {
    const l = m.get(f.item_id) ?? []
    l.push(f)
    m.set(f.item_id, l)
  }
  for (const l of m.values()) l.sort((a, b) => a.ordem - b.ordem)
  return m
}

/** situação de cada item no inventário: Map<item_id, Situacao> */
export function mapaSituacao(conferencias: Conferencia[], inventarioId: string | null | undefined) {
  const m = new Map<string, Situacao>()
  if (!inventarioId) return m
  for (const c of conferencias) if (c.inventario_id === inventarioId) m.set(c.item_id, c.situacao)
  return m
}

// ---------------- inventário ativo (preferência do aparelho) ----------------
const CHAVE_INV = 'inventarioAtivo'
const ouvintesInv = new Set<() => void>()
export function definirInventarioAtivo(id: string) {
  localStorage.setItem(CHAVE_INV, id)
  ouvintesInv.forEach((f) => f())
}
export function useInventarioAtivo(): Inventario | null {
  const inventarios = useInventarios()
  const escolhido = useSyncExternalStore(
    (f) => (ouvintesInv.add(f), () => ouvintesInv.delete(f)),
    () => localStorage.getItem(CHAVE_INV),
  )
  return inventarios.find((i) => i.id === escolhido) ?? inventarios[inventarios.length - 1] ?? null
}

// ---------------- fotos: URL local ou baixada do servidor ----------------
const baixando = new Map<string, Promise<void>>()

/** Devolve uma URL para mostrar a foto. Fotos do servidor são baixadas e viram miniatura local. */
export function useUrlFoto(foto: Foto | undefined, grande = false): string | null {
  const [url, setUrl] = useState<string | null>(null)
  const blob = grande ? (foto?.blob ?? foto?.miniatura) : (foto?.miniatura ?? foto?.blob)
  useEffect(() => {
    if (!foto) return setUrl(null)
    if (blob && !(grande && !foto.blob && supabase)) {
      const u = URL.createObjectURL(blob)
      setUrl(u)
      return () => URL.revokeObjectURL(u)
    }
    if (!supabase || !navigator.onLine) {
      if (blob) {
        const u = URL.createObjectURL(blob)
        setUrl(u)
        return () => URL.revokeObjectURL(u)
      }
      return setUrl(null)
    }
    let vivo = true
    if (grande) {
      supabase.storage.from('fotos').createSignedUrl(foto.caminho, 3600).then(({ data }) => vivo && setUrl(data?.signedUrl ?? null))
    } else if (!baixando.has(foto.id)) {
      baixando.set(foto.id, baixarMiniatura(foto).finally(() => baixando.delete(foto.id)))
    }
    return () => { vivo = false }
  }, [foto?.id, blob, grande])
  return url
}

async function baixarMiniatura(foto: Foto) {
  const { data } = await supabase!.storage.from('fotos').download(foto.caminho)
  if (!data) return
  const miniatura = await reduzirImagem(data, 320, 0.75)
  await db.fotos.update(foto.id, { miniatura })
}

/** Imagem completa (para o PDF): local ou baixada do servidor */
export async function obterImagemFoto(foto: Foto): Promise<Blob | null> {
  if (foto.blob) return foto.blob
  if (supabase && navigator.onLine) {
    const { data } = await supabase.storage.from('fotos').download(foto.caminho)
    if (data) return data
  }
  return foto.miniatura ?? null
}
