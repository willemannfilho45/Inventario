import { centavos, valorTotal } from './format'
import type { Conferencia, Foto, Inventario, Item, Opcao, Situacao } from './types'

export interface FiltrosRelatorio {
  inventarioId: string | null
  setorId: string // '' = todos, 'nenhum' = sem setor
  situacao: '' | Situacao
}

export interface LinhaRelatorio {
  item: Item
  setor: string
  categoria: string
  /** categoria para exibir: "Outros: Ferramentas" quando houver texto livre */
  categoriaDetalhe: string
  /** setor para exibir: "Outros: Garagem" quando houver texto livre */
  setorDetalhe: string
  situacao: Situacao
  /** situação em cada ano de inventário */
  porAno: Map<number, Situacao>
  totalMercado: number | null
  totalContabil: number | null
  fotos: Foto[]
}

export interface Grupo {
  nome: string
  itens: number
  unidades: number
  contabil: number
  mercado: number
}

export interface Relatorio {
  inventario: Inventario | null
  linhas: LinhaRelatorio[]
  resumo: Grupo & { semValorMercado: number; semValorContabil: number }
  porSetor: Grupo[]
  porCategoria: Grupo[]
  pendencias: { semFoto: LinhaRelatorio[]; semValor: LinhaRelatorio[]; naoConferidos: LinhaRelatorio[] }
}

const SEM_SETOR = '(sem setor)'
const SEM_CATEGORIA = '(sem categoria)'

export function montarRelatorio(d: {
  itens: Item[]; setores: Opcao[]; categorias: Opcao[]; inventarios: Inventario[]
  conferencias: Conferencia[]; fotos: Map<string, Foto[]>; filtros: FiltrosRelatorio
}): Relatorio {
  const { filtros } = d
  const inventario = d.inventarios.find((i) => i.id === filtros.inventarioId) ?? null
  const nomeSetor = new Map(d.setores.map((s) => [s.id, s.nome]))
  const nomeCat = new Map(d.categorias.map((s) => [s.id, s.nome]))
  const anoInv = new Map(d.inventarios.map((i) => [i.id, i.ano]))
  const porItem = new Map<string, Map<number, Situacao>>()
  for (const c of d.conferencias) {
    const ano = anoInv.get(c.inventario_id)
    if (ano === undefined) continue
    const m = porItem.get(c.item_id) ?? new Map()
    m.set(ano, c.situacao)
    porItem.set(c.item_id, m)
  }

  const linhas: LinhaRelatorio[] = d.itens
    .filter((i) => !i.excluido_em)
    .filter((i) => !filtros.setorId || (filtros.setorId === 'nenhum' ? !i.setor_id : i.setor_id === filtros.setorId))
    .map((item) => {
      const porAno = porItem.get(item.id) ?? new Map()
      return {
        item,
        setor: item.setor_id ? nomeSetor.get(item.setor_id) ?? SEM_SETOR : SEM_SETOR,
        categoria: item.categoria_id ? nomeCat.get(item.categoria_id) ?? SEM_CATEGORIA : SEM_CATEGORIA,
        situacao: (inventario && porAno.get(inventario.ano)) || 'pendente',
        porAno,
        totalMercado: valorTotal(item.quantidade, item.valor_mercado),
        totalContabil: valorTotal(item.quantidade, item.valor_contabil),
        fotos: d.fotos.get(item.id) ?? [],
      }
    })
    .map((l) => {
      const extra = l.item.categoria_outro?.trim()
      const extraSetor = l.item.setor_outro?.trim()
      return {
        ...l,
        categoriaDetalhe: extra ? `${l.categoria}: ${extra}` : l.categoria,
        setorDetalhe: extraSetor ? `${l.setor}: ${extraSetor}` : l.setor,
      }
    })
    .filter((l) => !filtros.situacao || l.situacao === filtros.situacao)
    .sort((a, b) => a.setor.localeCompare(b.setor, 'pt-BR') || a.item.descricao.localeCompare(b.item.descricao, 'pt-BR'))

  const agrupar = (chave: (l: LinhaRelatorio) => string, ordem: string[]): Grupo[] => {
    const m = new Map<string, { itens: number; unidades: number; c: number; m: number }>()
    for (const l of linhas) {
      const k = chave(l)
      const g = m.get(k) ?? { itens: 0, unidades: 0, c: 0, m: 0 }
      g.itens++
      g.unidades += l.item.quantidade
      g.c += l.totalContabil === null ? 0 : centavos(l.totalContabil)
      g.m += l.totalMercado === null ? 0 : centavos(l.totalMercado)
      m.set(k, g)
    }
    const pos = (n: string) => { const i = ordem.indexOf(n); return i < 0 ? 999 : i }
    return [...m.entries()]
      .map(([nome, g]) => ({ nome, itens: g.itens, unidades: g.unidades, contabil: g.c / 100, mercado: g.m / 100 }))
      .sort((a, b) => pos(a.nome) - pos(b.nome) || a.nome.localeCompare(b.nome, 'pt-BR'))
  }
  const porSetor = agrupar((l) => l.setor, d.setores.map((s) => s.nome))
  const porCategoria = agrupar((l) => l.categoria, d.categorias.map((s) => s.nome))

  const soma = (f: (g: Grupo) => number) => porSetor.reduce((s, g) => s + centavos(f(g)), 0)
  return {
    inventario,
    linhas,
    resumo: {
      nome: 'Total',
      itens: linhas.length,
      unidades: porSetor.reduce((s, g) => s + g.unidades, 0),
      contabil: soma((g) => g.contabil) / 100,
      mercado: soma((g) => g.mercado) / 100,
      semValorMercado: linhas.filter((l) => l.item.valor_mercado === null).length,
      semValorContabil: linhas.filter((l) => l.item.valor_contabil === null).length,
    },
    porSetor,
    porCategoria,
    pendencias: {
      semFoto: linhas.filter((l) => !l.fotos.length),
      semValor: linhas.filter((l) => l.item.valor_mercado === null),
      naoConferidos: inventario ? linhas.filter((l) => l.situacao !== 'conferido') : [],
    },
  }
}
