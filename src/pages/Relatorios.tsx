import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatarNumero, formatarReais, somar, valorTotal } from '../lib/format'
import { RELATORIO_PADRAO } from '../lib/db'
import { definirRelatorioAtivo, useConferencias, useInventarioAtivo, useRelatorioAtivo, useRelatorios, useTodosItens } from '../lib/hooks'
import { criarRelatorio, excluirRelatorio, renomearRelatorio } from '../lib/repo'
import type { Relatorio } from '../lib/types'
import { Confirmar, Selo, Titulo } from '../components/Comuns'
import { usePermissoes } from '../lib/perfil'
import { IconeMais } from '../components/Icones'

/** Aba Relatórios: listas separadas de itens, cada uma com seu nome */
export default function Relatorios() {
  const relatorios = useRelatorios()
  const ativo = useRelatorioAtivo()
  const itens = useTodosItens()
  const inv = useInventarioAtivo()
  const conferencias = useConferencias()
  const nav = useNavigate()
  const { ehAdmin } = usePermissoes()
  const [novo, setNovo] = useState<string | null>(null)
  const [renomear, setRenomear] = useState<{ r: Relatorio; nome: string } | null>(null)
  const [excluir, setExcluir] = useState<Relatorio | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  const resumo = useMemo(() => {
    const conferidos = new Set(conferencias.filter((c) => c.inventario_id === inv?.id && c.situacao === 'conferido').map((c) => c.item_id))
    const m = new Map<string, { itens: number; conferidos: number; valores: (number | null)[] }>()
    for (const i of itens) {
      const k = i.relatorio_id ?? RELATORIO_PADRAO
      const g = m.get(k) ?? { itens: 0, conferidos: 0, valores: [] }
      g.itens++
      if (conferidos.has(i.id)) g.conferidos++
      g.valores.push(valorTotal(i.quantidade, i.valor_mercado))
      m.set(k, g)
    }
    return m
  }, [itens, conferencias, inv?.id])

  const nomeExiste = (nome: string, exceto?: string) =>
    relatorios.some((r) => r.id !== exceto && r.nome.trim().toLowerCase() === nome.trim().toLowerCase())

  async function salvarNovo() {
    const nome = (novo ?? '').trim()
    if (!nome) return setErro('Escreva o nome do relatório.')
    if (nomeExiste(nome)) return setErro('Já existe um relatório com esse nome.')
    const id = await criarRelatorio(nome)
    definirRelatorioAtivo(id)
    setNovo(null)
    setErro(null)
  }

  function abrir(r: Relatorio) {
    definirRelatorioAtivo(r.id)
    nav('/relatorio')
  }

  return (
    <div>
      <Titulo>Relatórios</Titulo>
      <p className="-mt-2 mb-4 text-base text-slate-600">
        Cada relatório tem os seus próprios itens. Toque em um para trabalhar nele e ver os totais.
      </p>

      {!ehAdmin ? null : novo === null ? (
        <button className="btn-primario mb-4 w-full" onClick={() => { setNovo(''); setErro(null) }}>
          <IconeMais /> Novo relatório
        </button>
      ) : (
        <div className="cartao mb-4 space-y-3">
          <label className="block">
            <span className="rotulo">Nome do novo relatório</span>
            <input className="campo" autoFocus placeholder="Ex.: Loja Centro" value={novo}
              onChange={(e) => { setNovo(e.target.value); setErro(null) }}
              onKeyDown={(e) => e.key === 'Enter' && void salvarNovo()} />
          </label>
          {erro && <p className="text-base font-medium text-red-700">{erro}</p>}
          <div className="grid grid-cols-2 gap-3">
            <button className="btn-secundario" onClick={() => { setNovo(null); setErro(null) }}>Cancelar</button>
            <button className="btn-primario" onClick={salvarNovo}>Criar</button>
          </div>
        </div>
      )}

      <ul className="space-y-3">
        {relatorios.map((r) => {
          const g = resumo.get(r.id) ?? { itens: 0, conferidos: 0, valores: [] }
          const emUso = ativo?.id === r.id
          return (
            <li key={r.id} className={`cartao p-0 ${emUso ? 'ring-2 ring-marca' : ''}`}>
              <button className="block w-full p-4 text-left active:bg-slate-50" onClick={() => abrir(r)}>
                <span className="flex items-start gap-2">
                  <span className="min-w-0 flex-1 break-words text-xl font-bold">{r.nome}</span>
                  {emUso && <Selo cor="azul">Em uso</Selo>}
                </span>
                <span className="mt-1 block text-base text-slate-600">
                  {formatarNumero(g.itens)} {g.itens === 1 ? 'item' : 'itens'} · {formatarNumero(g.conferidos)} {g.conferidos === 1 ? 'conferido' : 'conferidos'}{inv ? ` em ${inv.ano}` : ''}
                </span>
                <span className="mt-0.5 block text-lg font-semibold text-marca">{formatarReais(somar(g.valores))}</span>
              </button>
              {ehAdmin && <div className="flex border-t border-slate-100">
                <button className="h-12 flex-1 text-base font-medium text-marca" onClick={() => setRenomear({ r, nome: r.nome })}>Renomear</button>
                {relatorios.length > 1 && (
                  <button className="h-12 flex-1 border-l border-slate-100 text-base font-medium text-red-700" onClick={() => setExcluir(r)}>Excluir</button>
                )}
              </div>}
            </li>
          )
        })}
      </ul>

      {renomear && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={() => setRenomear(null)}>
          <div role="dialog" aria-modal="true" className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold">Renomear relatório</h2>
            <input className="campo" autoFocus aria-label="Novo nome" value={renomear.nome}
              onChange={(e) => { setRenomear({ ...renomear, nome: e.target.value }); setErro(null) }} />
            {erro && <p className="text-base font-medium text-red-700">{erro}</p>}
            <div className="grid grid-cols-2 gap-3">
              <button className="btn-secundario" onClick={() => { setRenomear(null); setErro(null) }}>Cancelar</button>
              <button className="btn-primario" onClick={async () => {
                const nome = renomear.nome.trim()
                if (!nome) return setErro('Escreva o nome do relatório.')
                if (nomeExiste(nome, renomear.r.id)) return setErro('Já existe um relatório com esse nome.')
                await renomearRelatorio(renomear.r.id, nome)
                setRenomear(null)
              }}>Salvar</button>
            </div>
          </div>
        </div>
      )}

      <Confirmar aberto={!!excluir} titulo={`Excluir "${excluir?.nome ?? ''}"?`} perigo confirmar="Excluir"
        texto={<>O relatório e os seus <b>{formatarNumero(resumo.get(excluir?.id ?? '')?.itens ?? 0)} itens</b> vão sair do sistema para todos. Esta ação não pode ser desfeita pelo app.</>}
        aoCancelar={() => setExcluir(null)}
        aoConfirmar={async () => {
          const id = excluir!.id
          setExcluir(null)
          await excluirRelatorio(id)
          if (ativo?.id === id) {
            const outro = relatorios.find((r) => r.id !== id)
            if (outro) definirRelatorioAtivo(outro.id)
          }
        }} />
    </div>
  )
}
