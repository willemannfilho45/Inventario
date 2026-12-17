import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { BancoLocal, prepararBanco } from '../src/lib/db'
import { contarAguardando, sincronizar, type Remoto } from '../src/lib/sync'

/** Servidor falso em memória, que pode ficar "sem internet" */
function servidorFalso() {
  const tabelas: Record<string, Map<string, Record<string, unknown>>> = {}
  const arquivos = new Map<string, Blob>()
  let online = false
  /** simula o nível de acesso: devolve true para recusar a linha */
  let recusar: (t: string, l: Record<string, unknown>) => boolean = () => false
  const chk = () => { if (!online) throw new TypeError('Failed to fetch') }
  const chave = (t: string, l: Record<string, unknown>) => (t === 'conferencias' ? `${l.inventario_id}|${l.item_id}` : String(l.id))
  const remoto: Remoto = {
    async listar(t) { chk(); return [...(tabelas[t]?.values() ?? [])].map((l) => ({ ...l })) },
    async gravar(t, ls) {
      chk()
      tabelas[t] ??= new Map()
      if (ls.some((l) => recusar(t, l))) throw Object.assign(new Error('Sem permissão'), { code: '42501' })
      for (const l of ls) {
        if ('pendente' in l || 'blob' in l) throw new Error('campo local enviado ao servidor')
        const v = { ...l } as Record<string, unknown>
        if (t === 'itens') v.valor_total = v.valor_mercado == null ? null : String(Number(v.quantidade) * Number(v.valor_mercado))
        if (t === 'itens' && v.valor_mercado != null) v.valor_mercado = String(v.valor_mercado) // numeric vem como texto
        tabelas[t].set(chave(t, l), v)
      }
    },
    async enviarFoto(c, b) {
      chk()
      if (recusar('arquivos', { caminho: c })) throw Object.assign(new Error('new row violates row-level security policy'), { statusCode: '403' })
      arquivos.set(c, b)
    },
    async apagarFoto(c) { chk(); arquivos.delete(c) },
  }
  return { remoto, tabelas, arquivos, ligar: (v: boolean) => (online = v), definirRecusa: (f: typeof recusar) => (recusar = f) }
}

describe('uso sem internet', () => {
  it('item cadastrado sem internet aparece no servidor e em outro aparelho quando a conexão volta', async () => {
    const srv = servidorFalso()
    const celularA = new BancoLocal('celular-a')
    const celularB = new BancoLocal('celular-b')
    await prepararBanco(celularA)
    await prepararBanco(celularB)

    // sem internet: cria um relatório e cadastra item com foto nele
    const t = new Date().toISOString()
    await celularA.relatorios.put({ id: 'rel-loja', nome: 'Loja Shopping', criado_em: t, atualizado_em: t, excluido_em: null, pendente: 1 })
    await celularA.itens.put({
      id: 'item-1', relatorio_id: 'rel-loja', quantidade: 2, descricao: 'Bancada', ano_compra: null, categoria_id: null, setor_id: null,
      valor_contabil: null, valor_mercado: 500, observacoes: null, origem: null, criado_por: null, criado_em: t,
      atualizado_em: t, excluido_em: null, pendente: 1,
    })
    await celularA.fotos.put({ id: 'f1', item_id: 'item-1', caminho: 'item-1/f1.jpg', ordem: 0, criado_em: t, atualizado_em: t,
      excluido_em: null, blob: new Blob(['x']), miniatura: new Blob(['m']), pendente: 1 })
    await celularA.conferencias.put({ inventario_id: '00000000-0000-4000-8000-000000002026', item_id: 'item-1', situacao: 'conferido', atualizado_em: t, pendente: 1 })
    expect(await contarAguardando(celularA)).toBe(1)

    await expect(sincronizar(srv.remoto, celularA)).rejects.toThrow()
    expect(await contarAguardando(celularA)).toBe(1) // continua guardado

    // conexão volta
    srv.ligar(true)
    await sincronizar(srv.remoto, celularA)
    expect(await contarAguardando(celularA)).toBe(0)
    expect(srv.tabelas.itens.get('item-1')?.descricao).toBe('Bancada')
    expect(srv.arquivos.has('item-1/f1.jpg')).toBe(true)
    expect((await celularA.fotos.get('f1'))?.blob).toBeUndefined() // libera espaço depois de enviar
    expect((await celularA.fotos.get('f1'))?.miniatura).toBeDefined()

    // outro aparelho recebe na lista geral
    await sincronizar(srv.remoto, celularB)
    const noB = await celularB.itens.get('item-1')
    expect(noB?.descricao).toBe('Bancada')
    expect(noB?.valor_mercado).toBe(500)
    expect(noB?.relatorio_id).toBe('rel-loja')
    expect((await celularB.relatorios.get('rel-loja'))?.nome).toBe('Loja Shopping')
    expect(await celularB.fotos.where('item_id').equals('item-1').count()).toBe(1)
    expect((await celularB.conferencias.get(['00000000-0000-4000-8000-000000002026', 'item-1']))?.situacao).toBe('conferido')
  })

  it('alteração local ainda não enviada não é sobrescrita pelo servidor', async () => {
    const srv = servidorFalso()
    srv.ligar(true)
    const b = new BancoLocal('celular-c')
    await prepararBanco(b)
    const t = '2026-01-01T00:00:00.000Z'
    srv.tabelas.itens = new Map([['x', { id: 'x', quantidade: 1, descricao: 'Antigo', atualizado_em: t }]])
    await b.itens.put({ id: 'x', quantidade: 1, descricao: 'Novo', ano_compra: null, categoria_id: null, setor_id: null, valor_contabil: null,
      valor_mercado: null, observacoes: null, origem: null, criado_por: null, criado_em: t, atualizado_em: '2026-02-01T00:00:00.000Z', excluido_em: null, pendente: 1 })
    await sincronizar(srv.remoto, b)
    expect((await b.itens.get('x'))?.descricao).toBe('Novo')
    expect(srv.tabelas.itens.get('x')?.descricao).toBe('Novo')
  })

  it('alteração recusada pelo nível de acesso é desfeita sem travar o envio do resto', async () => {
    const srv = servidorFalso()
    srv.ligar(true)
    const b = new BancoLocal('celular-d')
    await prepararBanco(b)
    const t = '2026-01-01T00:00:00.000Z'
    const t2 = '2026-02-01T00:00:00.000Z'
    srv.tabelas.itens = new Map([['x', { id: 'x', quantidade: 1, descricao: 'Bancada', valor_mercado: '500', atualizado_em: t }]])
    // conferente: o servidor recusa mudança de descrição
    srv.definirRecusa((tab, l) => (tab === 'itens' && l.id === 'x' && l.descricao !== 'Bancada') || tab === 'arquivos')
    const base = { ano_compra: null, categoria_id: null, setor_id: null, valor_contabil: null, observacoes: null, origem: null,
      criado_por: null, criado_em: t, excluido_em: null, pendente: 1 as const }
    await b.itens.bulkPut([
      { ...base, id: 'x', quantidade: 3, descricao: 'Mudou', valor_mercado: 500, atualizado_em: t2 },
      { ...base, id: 'y', quantidade: 1, descricao: 'Mesa nova', valor_mercado: 100, atualizado_em: t2 },
    ])
    await b.fotos.put({ id: 'f9', item_id: 'y', caminho: 'y/f9.jpg', ordem: 0, criado_em: t, atualizado_em: t,
      excluido_em: null, blob: new Blob(['x']), miniatura: new Blob(['m']), pendente: 1 })

    const r = await sincronizar(srv.remoto, b)
    expect(r.recusadas).toBe(2)
    expect(srv.tabelas.itens.get('y')?.descricao).toBe('Mesa nova') // o resto foi enviado
    expect(srv.tabelas.itens.get('x')?.descricao).toBe('Bancada') // servidor não mudou
    expect((await b.itens.get('x'))?.descricao).toBe('Bancada') // aparelho voltou ao que está no servidor
    expect((await b.itens.get('x'))?.pendente).toBe(0)
    expect(await b.fotos.get('f9')).toBeUndefined()
    expect(await contarAguardando(b)).toBe(0)
  })
})
