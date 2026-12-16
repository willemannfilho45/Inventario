import { describe, expect, it } from 'vitest'
import { formatarReais, lerReais, mascaraReais, valorTotal } from '../src/lib/format'
import { analisarLinhas, detectarCabecalho, mapaAutomatico, type Celula } from '../src/lib/importar'
import { montarRelatorio } from '../src/lib/relatorio'
import { CATEGORIAS_PADRAO, SETORES_PADRAO } from '../src/lib/db'
import type { Item } from '../src/lib/types'

describe('valores', () => {
  it('2 bancadas de R$ 500,00 = R$ 1.000,00', () => {
    expect(formatarReais(valorTotal(2, 500))).toBe('R$ 1.000,00')
  })
  it('vazio é diferente de zero', () => {
    expect(formatarReais(null)).toBe('sem valor')
    expect(formatarReais(valorTotal(3, null))).toBe('sem valor')
    expect(formatarReais(0)).toBe('R$ 0,00')
  })
  it('máscara enquanto digita', () => {
    expect(mascaraReais('1').texto).toBe('R$ 0,01')
    expect(mascaraReais('123456').texto).toBe('R$ 1.234,56')
    expect(mascaraReais('R$ 1.234,567').valor).toBe(12345.67)
    expect(mascaraReais('').valor).toBeNull()
  })
  it('sem erro de arredondamento', () => {
    expect(valorTotal(3, 0.1)).toBe(0.3)
  })
  it('lê valores da planilha', () => {
    expect(lerReais(1234.5)).toBe(1234.5)
    expect(lerReais('R$ 1.234,56')).toBe(1234.56)
    expect(lerReais('1,234.56')).toBe(1234.56)
    expect(lerReais('1.500')).toBe(1500)
    expect(lerReais('')).toBeNull()
    expect(lerReais('abc')).toBeUndefined()
  })
})

const CAB: Celula[] = ['QUANT', 'DESCRIÇÃO', 'ANO', 'SETOR', 'PRÇ PLANILHA LEO', 'VALOR UNIT', 'VALOR TOTAL', 2023, 2026, 'OBSERVAÇÕES', 'Origem']

describe('importação', () => {
  const linhas: Celula[][] = [
    ['Inventário da loja', null, null, null, null, null, null, null, null, null, null],
    CAB,
    [2, 'Bancada de ferramentas elétricas', 2019, 'Loja', 300, 500, 1000, 'Ok', 'Ok', null, 'Revisão PW'],
    [1, 'Caminhão', 2015, 'Depósito', null, 'R$ 120.000,00', null, 'Ok', null, 'Sem funcionar', 'Inclusão manual (PDF)'],
    [null, null, null, null, null, null, null, null, null, null, null],
    ['x', 'Mesa', 'abc', 'Garagem', null, 'caro', 999, 'talvez', null, null, null],
    [null, null, null, 'Loja', null, 10, null, null, null, null, null],
    [null, 'TOTAL', null, null, null, null, 121000, null, null, null, null],
    [null, null, null, null, null, null, null, null, null, null, null],
  ]
  const cab = detectarCabecalho(linhas)
  const { mapa, anos } = mapaAutomatico(linhas[cab])
  const r = analisarLinhas(linhas, cab, mapa, anos, SETORES_PADRAO, CATEGORIAS_PADRAO)

  it('acha cabeçalho e colunas', () => {
    expect(cab).toBe(1)
    expect(mapa.valor_contabil).toBe(4)
    expect(mapa.valor_mercado).toBe(5)
    expect(mapa.origem).toBe(10)
    expect(anos).toEqual({ 7: 2023, 8: 2026 })
  })
  it('não descarta linhas em silêncio', () => {
    // 6 linhas depois do cabeçalho até a última com conteúdo (a vazia do fim é desconsiderada)
    expect(r.map((l) => l.linha)).toEqual([3, 4, 5, 6, 7, 8])
    expect(r.find((l) => l.linha === 5)!.vazia).toBe(true)
    expect(r.find((l) => l.linha === 7)!.importar).toBe(false) // sem descrição
    expect(r.find((l) => l.linha === 8)!.importar).toBe(false) // linha de total
    for (const l of r.filter((x) => !x.importar)) expect(l.problemas.length).toBeGreaterThan(0)
  })
  it('converte colunas corretamente', () => {
    const b = r[0].dados
    expect(b).toMatchObject({ quantidade: 2, valor_contabil: 300, valor_mercado: 500, origem: 'Revisão PW' })
    expect(b.conferencias).toEqual([{ ano: 2023, situacao: 'conferido' }, { ano: 2026, situacao: 'conferido' }])
    expect(r[1].dados.valor_mercado).toBe(120000)
    expect(r[1].dados.conferencias).toEqual([{ ano: 2023, situacao: 'conferido' }])
  })
  it('aponta problemas', () => {
    const p = r.find((l) => l.linha === 6)!.problemas.map((x) => x.texto).join(' | ')
    expect(p).toMatch(/Quantidade/)
    expect(p).toMatch(/Ano/)
    expect(p).toMatch(/Garagem/)
    expect(p).toMatch(/Valor unitário/)
    expect(p).toMatch(/2023/)
  })
})

describe('relatório', () => {
  const base = { criado_por: null, criado_em: '', atualizado_em: '', excluido_em: null, origem: null, observacoes: null, ano_compra: null, categoria_id: null }
  const itens: Item[] = [
    { ...base, id: 'a', quantidade: 2, descricao: 'Bancada', setor_id: SETORES_PADRAO[0].id, valor_contabil: 300, valor_mercado: 500 },
    { ...base, id: 'b', quantidade: 3, descricao: 'Cadeira', setor_id: SETORES_PADRAO[1].id, valor_contabil: null, valor_mercado: null },
    { ...base, id: 'c', quantidade: 1, descricao: 'Excluído', setor_id: null, valor_contabil: 1, valor_mercado: 1, excluido_em: 'x' },
  ]
  const inventarios = [{ id: 'i26', ano: 2026, criado_em: '', atualizado_em: '' }]
  const conferencias = [{ inventario_id: 'i26', item_id: 'a', situacao: 'conferido' as const, atualizado_em: '' }]
  const rel = (setorId = '') => montarRelatorio({
    itens, setores: SETORES_PADRAO, categorias: CATEGORIAS_PADRAO, inventarios, conferencias, fotos: new Map(),
    filtros: { inventarioId: 'i26', setorId, situacao: '' },
  })
  it('totais', () => {
    const r = rel()
    expect(r.resumo).toMatchObject({ itens: 2, unidades: 5, contabil: 600, mercado: 1000, semValorMercado: 1 })
    expect(r.porSetor.map((g) => g.nome)).toEqual(['Loja', 'Depósito'])
    expect(r.pendencias.naoConferidos.map((l) => l.item.id)).toEqual(['b'])
    expect(r.pendencias.semFoto.length).toBe(2)
  })
  it('categoria "Outros" com texto livre', () => {
    const outros = CATEGORIAS_PADRAO.find((c) => c.nome === 'Outros')!
    const r = montarRelatorio({
      itens: [{ ...itens[0], categoria_id: outros.id, categoria_outro: 'Ferramentas' }], setores: SETORES_PADRAO, categorias: CATEGORIAS_PADRAO,
      inventarios, conferencias, fotos: new Map(), filtros: { inventarioId: 'i26', setorId: '', situacao: '' },
    })
    expect(r.linhas[0].categoriaDetalhe).toBe('Outros: Ferramentas')
    expect(r.porCategoria.map((g) => g.nome)).toEqual(['Outros']) // agrupa em "Outros"
  })
  it('setor "Outros" com texto livre', () => {
    const outros = SETORES_PADRAO.find((c) => c.nome === 'Outros')!
    const r = montarRelatorio({
      itens: [{ ...itens[0], setor_id: outros.id, setor_outro: 'Garagem' }], setores: SETORES_PADRAO, categorias: CATEGORIAS_PADRAO,
      inventarios, conferencias, fotos: new Map(), filtros: { inventarioId: 'i26', setorId: outros.id, situacao: '' },
    })
    expect(r.linhas[0].setorDetalhe).toBe('Outros: Garagem')
    expect(r.porSetor.map((g) => g.nome)).toEqual(['Outros'])
  })
  it('filtro por setor', () => {
    expect(rel(SETORES_PADRAO[1].id).resumo.itens).toBe(1)
  })
})
