const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** R$ 1.234,56 — ou "sem valor" quando vazio (vazio é diferente de zero) */
export function formatarReais(v: number | null | undefined, vazio = 'sem valor'): string {
  if (v === null || v === undefined || Number.isNaN(v)) return vazio
  return brl.format(v).replace(/ /g, ' ')
}

/** Converte reais em centavos inteiros (evita erros de arredondamento) */
export const centavos = (v: number) => Math.round(v * 100)

/** Valor total = quantidade × valor de mercado unitário. null quando não há valor. */
export function valorTotal(quantidade: number, valorMercado: number | null | undefined): number | null {
  if (valorMercado === null || valorMercado === undefined) return null
  return (Math.max(0, Math.trunc(quantidade)) * centavos(valorMercado)) / 100
}

/** Soma valores ignorando vazios; devolve null se todos forem vazios */
export function somar(valores: (number | null | undefined)[]): number {
  let c = 0
  for (const v of valores) if (v !== null && v !== undefined) c += centavos(v)
  return c / 100
}

/**
 * Máscara de moeda: a pessoa digita só números e o valor "anda" da direita
 * para a esquerda (1 → R$ 0,01, 1234 → R$ 12,34). Apagar tudo → vazio.
 */
export function mascaraReais(digitado: string): { texto: string; valor: number | null } {
  const digitos = digitado.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 13)
  if (!digitos) return { texto: '', valor: null }
  const valor = Number(digitos) / 100
  return { texto: formatarReais(valor), valor }
}

/**
 * Lê um valor em dinheiro vindo de planilha: número, "1.234,56", "R$ 1234.5", "1,234.56".
 * Devolve undefined quando não dá para entender (para avisar como problema).
 */
export function lerReais(v: unknown): number | null | undefined {
  if (v === null || v === undefined) return null
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 100) / 100 : undefined
  let s = String(v).trim()
  if (!s || s === '-' || /^sem valor$/i.test(s)) return null
  s = s.replace(/R\$|\s/gi, '')
  const neg = /^\(.*\)$/.test(s) || s.startsWith('-')
  s = s.replace(/[()\-]/g, '')
  const temVirgula = s.includes(','), temPonto = s.includes('.')
  if (temVirgula && temPonto) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.')
    else s = s.replace(/,/g, '')
  } else if (temVirgula) {
    s = s.replace(',', '.')
  } else if (temPonto && /^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '')
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return undefined
  const n = Math.round(Number(s) * 100) / 100
  return neg ? -n : n
}

export const agora = () => new Date().toISOString()

export function novoId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

/** Código do inventário derivado do ano: igual em todos os aparelhos */
export const idInventario = (ano: number) => `00000000-0000-4000-8000-${String(ano).padStart(12, '0')}`

export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/** A categoria escolhida é "Outros"? (aceita "Outro", "outros"…) */
export const ehOutros = (nome: string | null | undefined) => !!nome && /^outros?$/.test(normalizar(nome))

export function formatarNumero(n: number): string {
  return new Intl.NumberFormat('pt-BR').format(n)
}
