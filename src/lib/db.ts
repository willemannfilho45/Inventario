import Dexie, { type Table } from 'dexie'
import type { Conferencia, Foto, Inventario, Item, Opcao, Rascunho } from './types'
import { idInventario } from './format'

export class BancoLocal extends Dexie {
  itens!: Table<Item, string>
  fotos!: Table<Foto, string>
  setores!: Table<Opcao, string>
  categorias!: Table<Opcao, string>
  inventarios!: Table<Inventario, string>
  conferencias!: Table<Conferencia, [string, string]>
  rascunhos!: Table<Rascunho, string>
  meta!: Table<{ chave: string; valor: unknown }, string>

  constructor(nome = 'inventario-imobilizado') {
    super(nome)
    this.version(1).stores({
      itens: 'id, pendente, atualizado_em',
      fotos: 'id, item_id, pendente',
      setores: 'id, pendente',
      categorias: 'id, pendente',
      inventarios: 'id, ano, pendente',
      conferencias: '[inventario_id+item_id], item_id, inventario_id, pendente',
      rascunhos: 'chave',
      meta: 'chave',
    })
  }
}

export const db = new BancoLocal()

const BASE = '1970-01-01T00:00:00.000Z'
export const SETORES_PADRAO: Opcao[] = ['Loja', 'Depósito', 'Caixa', 'Escritório', 'Outros'].map((nome, i) => ({
  id: `00000000-0000-4000-8000-10000000000${i + 1}`, nome, ordem: i + 1, ativo: true, atualizado_em: BASE, pendente: 0,
}))
export const CATEGORIAS_PADRAO: Opcao[] = [
  'Móveis', 'Veículos', 'Informática', 'Máquinas e equipamentos', 'Climatização', 'Outros',
].map((nome, i) => ({
  id: `00000000-0000-4000-8000-20000000000${i + 1}`, nome, ordem: i + 1, ativo: true, atualizado_em: BASE, pendente: 0,
}))

/** Garante as listas e inventários iniciais (mesmos códigos do banco no Supabase) */
export async function prepararBanco(banco: BancoLocal = db) {
  await banco.transaction('rw', banco.setores, banco.categorias, banco.inventarios, async () => {
    if ((await banco.setores.count()) === 0) await banco.setores.bulkPut(SETORES_PADRAO)
    if ((await banco.categorias.count()) === 0) await banco.categorias.bulkPut(CATEGORIAS_PADRAO)
    if ((await banco.inventarios.count()) === 0)
      await banco.inventarios.bulkPut(
        [2023, 2026].map((ano) => ({ id: idInventario(ano), ano, criado_em: BASE, atualizado_em: BASE, pendente: 0 as const })),
      )
  })
}

export async function lerMeta<T>(chave: string, padrao: T, banco: BancoLocal = db): Promise<T> {
  const r = await banco.meta.get(chave)
  return (r?.valor as T) ?? padrao
}
export const gravarMeta = (chave: string, valor: unknown, banco: BancoLocal = db) => banco.meta.put({ chave, valor })
