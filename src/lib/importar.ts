import { lerReais, normalizar } from './format'
import type { Opcao, Situacao } from './types'

export type Campo = 'quantidade' | 'descricao' | 'ano_compra' | 'setor' | 'valor_contabil' | 'valor_mercado'
  | 'valor_total' | 'observacoes' | 'origem' | 'categoria'

export const CAMPOS: { campo: Campo; rotulo: string; apelidos: string[] }[] = [
  { campo: 'quantidade', rotulo: 'Quantidade', apelidos: ['quant', 'qtd', 'qtde', 'quantidade', 'quant.'] },
  { campo: 'descricao', rotulo: 'Descrição', apelidos: ['descricao', 'descrição', 'item', 'descricao do item'] },
  { campo: 'ano_compra', rotulo: 'Ano da compra', apelidos: ['ano', 'ano compra', 'ano da compra', 'ano de compra'] },
  { campo: 'setor', rotulo: 'Setor', apelidos: ['setor', 'local', 'localizacao'] },
  { campo: 'valor_contabil', rotulo: 'Valor contábil (unit.)', apelidos: ['prc planilha leo', 'prç planilha leo', 'preco planilha leo', 'valor contabil', 'valor contabil unit'] },
  { campo: 'valor_mercado', rotulo: 'Valor de mercado (unit.)', apelidos: ['valor unit', 'valor unit.', 'valor unitario', 'valor de mercado', 'valor estimado'] },
  { campo: 'valor_total', rotulo: 'Valor total (só conferência)', apelidos: ['valor total', 'total'] },
  { campo: 'observacoes', rotulo: 'Observações', apelidos: ['observacoes', 'observacao', 'obs', 'obs.'] },
  { campo: 'origem', rotulo: 'Origem', apelidos: ['origem', 'fonte'] },
  { campo: 'categoria', rotulo: 'Categoria', apelidos: ['categoria', 'grupo'] },
]

export type Mapa = Record<Campo, number> // índice da coluna (0-based) ou -1
export type Celula = string | number | boolean | Date | null

/** Converte o valor de uma célula do ExcelJS em algo simples */
export function valorCelula(v: unknown): Celula {
  if (v === null || v === undefined) return null
  if (typeof v === 'string') return v.trim() === '' ? null : v.trim()
  if (typeof v === 'number' || typeof v === 'boolean' || v instanceof Date) return v
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>
    if ('result' in o) return valorCelula(o.result)
    if ('richText' in o && Array.isArray(o.richText)) return valorCelula((o.richText as { text: string }[]).map((t) => t.text).join(''))
    if ('text' in o) return valorCelula(o.text)
    if ('error' in o) return null
  }
  return String(v)
}

const norm = (c: Celula) => normalizar(String(c ?? '')).replace(/[^\w ]/g, '').replace(/\s+/g, ' ').trim()

/** Procura a linha de cabeçalho nas primeiras 15 linhas */
export function detectarCabecalho(linhas: Celula[][]): number {
  let melhor = 0, pontos = -1
  for (let i = 0; i < Math.min(15, linhas.length); i++) {
    const p = linhas[i].filter((c) => {
      const n = norm(c)
      return /^\d{4}$/.test(n) || CAMPOS.some((f) => f.apelidos.some((a) => norm(a) === n))
    }).length
    if (p > pontos) { pontos = p; melhor = i }
  }
  return melhor
}

export function mapaAutomatico(cabecalho: Celula[]): { mapa: Mapa; anos: Record<number, number> } {
  const mapa = Object.fromEntries(CAMPOS.map((c) => [c.campo, -1])) as Mapa
  const anos: Record<number, number> = {}
  cabecalho.forEach((c, i) => {
    const n = norm(c)
    if (/^(19|20)\d{2}$/.test(n)) { anos[i] = Number(n); return }
    for (const f of CAMPOS) if (mapa[f.campo] === -1 && f.apelidos.some((a) => norm(a) === n)) { mapa[f.campo] = i; return }
  })
  // tentativa por "contém" para o que sobrou
  cabecalho.forEach((c, i) => {
    const n = norm(c)
    if (!n || Object.values(mapa).includes(i) || i in anos) return
    for (const f of CAMPOS) if (mapa[f.campo] === -1 && f.apelidos.some((a) => n.includes(norm(a)) && norm(a).length > 3)) { mapa[f.campo] = i; return }
  })
  return { mapa, anos }
}

export interface Problema { nivel: 'erro' | 'aviso'; texto: string }
export interface LinhaImportada {
  linha: number // número da linha no Excel
  vazia: boolean
  importar: boolean
  problemas: Problema[]
  dados: {
    quantidade: number
    descricao: string
    ano_compra: number | null
    setor: string | null
    categoria: string | null
    valor_contabil: number | null
    valor_mercado: number | null
    observacoes: string | null
    origem: string | null
    conferencias: { ano: number; situacao: Situacao }[]
  }
}

function lerSituacao(c: Celula): Situacao | null | undefined {
  if (c === null) return null
  if (c === true) return 'conferido'
  const n = norm(c)
  if (!n) return null
  if (['ok', 'sim', 'x', 'conferido', 's', 'v'].includes(n) || String(c).includes('✓')) return 'conferido'
  if (n.startsWith('nao encontrado') || n === 'nf' || n === 'nao localizado') return 'nao_encontrado'
  if (n === 'pendente' || n === 'nao' || n === 'n') return 'pendente'
  return undefined
}

export function analisarLinhas(
  linhas: Celula[][], cabecalho: number, mapa: Mapa, anos: Record<number, number>,
  setores: Opcao[], categorias: Opcao[],
): LinhaImportada[] {
  const setoresN = new Set(setores.map((s) => normalizar(s.nome)))
  const catsN = new Set(categorias.map((s) => normalizar(s.nome)))
  const col = (l: Celula[], c: Campo) => (mapa[c] >= 0 ? l[mapa[c]] ?? null : null)
  const texto = (v: Celula) => (v === null ? null : v instanceof Date ? v.toLocaleDateString('pt-BR') : String(v).trim() || null)
  const resultado: LinhaImportada[] = []

  for (let i = cabecalho + 1; i < linhas.length; i++) {
    const l = linhas[i] ?? []
    const problemas: Problema[] = []
    const vazia = l.every((c) => c === null || String(c).trim() === '')
    const descricao = texto(col(l, 'descricao')) ?? ''

    // quantidade
    const qBruta = col(l, 'quantidade')
    let quantidade = 1
    if (qBruta === null) problemas.push({ nivel: 'aviso', texto: 'Quantidade vazia: será usado 1.' })
    else {
      const q = typeof qBruta === 'number' ? qBruta : Number(String(qBruta).replace(',', '.'))
      if (!Number.isFinite(q) || q < 1) problemas.push({ nivel: 'aviso', texto: `Quantidade "${qBruta}" inválida: será usado 1.` })
      else {
        quantidade = Math.round(q)
        if (quantidade !== q) problemas.push({ nivel: 'aviso', texto: `Quantidade ${q} arredondada para ${quantidade}.` })
      }
    }

    // ano
    const aBruto = col(l, 'ano_compra')
    let ano_compra: number | null = null
    if (aBruto !== null) {
      const a = aBruto instanceof Date ? aBruto.getFullYear() : Number(String(aBruto).trim())
      if (Number.isInteger(a) && a >= 1900 && a <= 2100) ano_compra = a
      else problemas.push({ nivel: 'aviso', texto: `Ano "${texto(aBruto)}" não reconhecido: ficará vazio.` })
    }

    // valores
    const lerValor = (c: Campo, nome: string) => {
      const v = lerReais(col(l, c))
      if (v === undefined) { problemas.push({ nivel: 'aviso', texto: `${nome} "${col(l, c)}" não reconhecido: ficará sem valor.` }); return null }
      return v
    }
    const valor_contabil = lerValor('valor_contabil', 'Valor contábil')
    const valor_mercado = lerValor('valor_mercado', 'Valor unitário')
    const vt = mapa.valor_total >= 0 ? lerReais(col(l, 'valor_total')) : null
    if (vt !== null && vt !== undefined && valor_mercado !== null && Math.abs(vt - quantidade * valor_mercado) > 0.01)
      problemas.push({ nivel: 'aviso', texto: `Valor total da planilha (${vt.toFixed(2)}) diferente de quantidade × valor unitário (${(quantidade * valor_mercado).toFixed(2)}). O sistema usará o cálculo.` })
    if (vt !== null && vt !== undefined && vt !== 0 && valor_mercado === null)
      problemas.push({ nivel: 'aviso', texto: 'Tem valor total mas não tem valor unitário: ficará sem valor.' })

    // setor / categoria
    const setor = texto(col(l, 'setor'))
    if (setor && !setoresN.has(normalizar(setor))) problemas.push({ nivel: 'aviso', texto: `Setor "${setor}" não existe: será criado.` })
    const categoria = texto(col(l, 'categoria'))
    if (categoria && !catsN.has(normalizar(categoria))) problemas.push({ nivel: 'aviso', texto: `Categoria "${categoria}" não existe: será criada.` })

    // conferências por ano
    const conferencias: { ano: number; situacao: Situacao }[] = []
    for (const [c, ano] of Object.entries(anos)) {
      const s = lerSituacao(l[Number(c)] ?? null)
      if (s === undefined) problemas.push({ nivel: 'aviso', texto: `Coluna ${ano}: "${l[Number(c)]}" não reconhecido (use "Ok"). Ficará pendente.` })
      else if (s) conferencias.push({ ano, situacao: s })
    }

    let importar = !vazia
    if (vazia) problemas.push({ nivel: 'erro', texto: 'Linha vazia: não será importada.' })
    else if (!descricao) {
      problemas.push({ nivel: 'erro', texto: 'Sem descrição. Marque para importar mesmo assim.' })
      importar = false
    } else if (/^total\b/.test(normalizar(descricao)) && qBruta === null) {
      problemas.push({ nivel: 'erro', texto: 'Parece ser a linha de TOTAL da planilha. Marque se for um item.' })
      importar = false
    }

    resultado.push({
      linha: i + 1, vazia, importar, problemas,
      dados: {
        quantidade, descricao: descricao || `(sem descrição - linha ${i + 1})`, ano_compra, setor, categoria,
        valor_contabil, valor_mercado, observacoes: texto(col(l, 'observacoes')), origem: texto(col(l, 'origem')), conferencias,
      },
    })
  }
  // linhas vazias no fim do arquivo não contam como linhas do arquivo
  while (resultado.length && resultado[resultado.length - 1].vazia) resultado.pop()
  return resultado
}

/** Lê o .xlsx (no navegador) e devolve as abas como matrizes de células */
export async function lerXlsx(arquivo: ArrayBuffer): Promise<{ nome: string; linhas: Celula[][] }[]> {
  const ExcelJS = (await import('exceljs')).default
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(arquivo)
  return wb.worksheets.map((ws) => {
    const linhas: Celula[][] = []
    const nCol = ws.columnCount
    for (let r = 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r)
      const l: Celula[] = []
      for (let c = 1; c <= nCol; c++) l.push(valorCelula(row.getCell(c).value))
      linhas.push(l)
    }
    return { nome: ws.name, linhas }
  })
}
