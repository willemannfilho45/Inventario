export type Situacao = 'conferido' | 'pendente' | 'nao_encontrado'

export interface Opcao {
  id: string
  nome: string
  ordem: number
  ativo: boolean
  atualizado_em: string
  pendente?: 0 | 1
}

export interface Item {
  id: string
  /** relatório (lista) a que o item pertence */
  relatorio_id?: string
  quantidade: number
  descricao: string
  ano_compra: number | null
  categoria_id: string | null
  /** texto livre quando a categoria é "Outros" */
  categoria_outro?: string | null
  setor_id: string | null
  /** texto livre quando o setor é "Outros" */
  setor_outro?: string | null
  valor_contabil: number | null
  valor_mercado: number | null
  observacoes: string | null
  origem: string | null
  criado_por: string | null
  criado_em: string
  atualizado_em: string
  excluido_em: string | null
  pendente?: 0 | 1
}

export interface Relatorio {
  id: string
  nome: string
  criado_em: string
  atualizado_em: string
  excluido_em: string | null
  pendente?: 0 | 1
}

export interface Foto {
  id: string
  item_id: string
  caminho: string
  ordem: number
  criado_em: string
  atualizado_em: string
  excluido_em: string | null
  /** imagem reduzida (máx. 1600px), guardada até ser enviada */
  blob?: Blob
  /** miniatura local (máx. 320px) */
  miniatura?: Blob
  pendente?: 0 | 1
}

export interface Inventario {
  id: string
  ano: number
  criado_em: string
  atualizado_em: string
  pendente?: 0 | 1
}

export interface Conferencia {
  inventario_id: string
  item_id: string
  situacao: Situacao
  atualizado_em: string
  pendente?: 0 | 1
}

export interface FotoRascunho {
  id: string
  blob: Blob
  miniatura: Blob
}

export interface Rascunho {
  chave: string // 'novo' ou id do item
  dados: Record<string, unknown>
  fotos: FotoRascunho[]
  atualizado_em: string
}

export const SITUACOES: { valor: Situacao; rotulo: string }[] = [
  { valor: 'conferido', rotulo: 'Conferido' },
  { valor: 'pendente', rotulo: 'Pendente' },
  { valor: 'nao_encontrado', rotulo: 'Não encontrado' },
]
