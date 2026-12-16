import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { formatarNumero, formatarReais, normalizar, valorTotal } from '../lib/format'
import { mapaSituacao, useConferencias, useFotosPorItem, useInventarioAtivo, useItens, useListas } from '../lib/hooks'
import { SITUACOES, type Situacao } from '../lib/types'
import { FotoMini, Selo, Titulo } from '../components/Comuns'
import { IconeBusca, IconeX } from '../components/Icones'

export const rotuloSituacao = (s: Situacao) => SITUACOES.find((x) => x.valor === s)!.rotulo
export const corSituacao = (s: Situacao) => (s === 'conferido' ? 'verde' : s === 'nao_encontrado' ? 'vermelho' : 'amarelo') as 'verde'

export default function Itens() {
  const itens = useItens()
  const { setores, categorias } = useListas()
  const fotos = useFotosPorItem()
  const inv = useInventarioAtivo()
  const situacoes = mapaSituacao(useConferencias(), inv?.id)
  const [params, setParams] = useSearchParams()
  const [painel, setPainel] = useState(false)

  const busca = params.get('q') ?? ''
  const setor = params.get('setor') ?? ''
  const categoria = params.get('categoria') ?? ''
  const situacao = params.get('situacao') ?? ''
  const semFoto = params.get('semfoto') === '1'
  const semValor = params.get('semvalor') === '1'
  const definir = (k: string, v: string) => {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v)
    else p.delete(k)
    setParams(p, { replace: true })
  }
  const nFiltros = [setor, categoria, situacao, semFoto, semValor].filter(Boolean).length

  const nomeSetor = useMemo(() => new Map(setores.map((s) => [s.id, s.nome])), [setores])
  const filtrados = useMemo(() => {
    const q = normalizar(busca)
    return itens
      .filter((i) => !q || normalizar(i.descricao).includes(q))
      .filter((i) => !setor || (setor === 'nenhum' ? !i.setor_id : i.setor_id === setor))
      .filter((i) => !categoria || (categoria === 'nenhuma' ? !i.categoria_id : i.categoria_id === categoria))
      .filter((i) => !situacao || (situacoes.get(i.id) ?? 'pendente') === situacao)
      .filter((i) => !semFoto || !fotos.get(i.id)?.length)
      .filter((i) => !semValor || i.valor_mercado === null)
      .sort((a, b) => a.descricao.localeCompare(b.descricao, 'pt-BR'))
  }, [itens, busca, setor, categoria, situacao, semFoto, semValor, situacoes, fotos])

  return (
    <div>
      <Titulo direita={<span className="text-base text-slate-600">{formatarNumero(filtrados.length)} de {formatarNumero(itens.length)}</span>}>
        Itens
      </Titulo>

      <div className="relative">
        <IconeBusca className="pointer-events-none absolute left-4 top-4 text-slate-400" />
        <input type="search" className="campo pl-12" placeholder="Buscar por descrição" value={busca}
          onChange={(e) => definir('q', e.target.value)} aria-label="Buscar por descrição" />
      </div>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <button className={`chip ${nFiltros ? 'border-marca bg-marca text-white' : 'border-slate-300 bg-white text-slate-800'}`} onClick={() => setPainel(!painel)}>
          Filtros{nFiltros ? ` (${nFiltros})` : ''} {painel ? '▲' : '▼'}
        </button>
        <Alternar ativo={semFoto} aoClicar={() => definir('semfoto', semFoto ? '' : '1')}>Sem foto</Alternar>
        <Alternar ativo={semValor} aoClicar={() => definir('semvalor', semValor ? '' : '1')}>Sem valor</Alternar>
        {nFiltros > 0 && (
          <button className="chip border-transparent text-marca underline" onClick={() => setParams(busca ? { q: busca } : {}, { replace: true })}>
            <IconeX width={18} height={18} /> Limpar
          </button>
        )}
      </div>

      {painel && (
        <div className="cartao mt-3 space-y-3">
          <Filtro rotulo="Setor" valor={setor} aoMudar={(v) => definir('setor', v)}
            opcoes={[...setores.map((s) => ({ v: s.id, r: s.nome })), { v: 'nenhum', r: '(sem setor)' }]} />
          <Filtro rotulo="Categoria" valor={categoria} aoMudar={(v) => definir('categoria', v)}
            opcoes={[...categorias.map((s) => ({ v: s.id, r: s.nome })), { v: 'nenhuma', r: '(sem categoria)' }]} />
          <Filtro rotulo={`Situação${inv ? ` em ${inv.ano}` : ''}`} valor={situacao} aoMudar={(v) => definir('situacao', v)}
            opcoes={SITUACOES.map((s) => ({ v: s.valor, r: s.rotulo }))} />
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {filtrados.map((i) => {
          const fs = fotos.get(i.id)
          const sit = situacoes.get(i.id) ?? 'pendente'
          const total = valorTotal(i.quantidade, i.valor_mercado)
          return (
            <li key={i.id}>
              <Link to={`/item/${i.id}`} className="cartao flex gap-3 p-3 active:bg-slate-50">
                <FotoMini foto={fs?.[0]} classe="size-20" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-lg font-semibold leading-snug">{i.descricao}</p>
                  <p className="text-base text-slate-600">
                    Qtd {i.quantidade} · {i.setor_id ? nomeSetor.get(i.setor_id) ?? '—' : 'sem setor'}{i.setor_outro ? `: ${i.setor_outro}` : ''}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className={`text-base font-bold ${total === null ? 'text-slate-500' : 'text-marca'}`}>{formatarReais(total)}</span>
                    {inv && <Selo cor={corSituacao(sit)}>{rotuloSituacao(sit)}</Selo>}
                    {!fs?.length && <Selo cor="cinza">sem foto</Selo>}
                    {i.pendente === 1 && <Selo cor="azul">aguardando envio</Selo>}
                  </div>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
      {filtrados.length === 0 && (
        <p className="mt-10 text-center text-lg text-slate-500">
          {itens.length ? 'Nenhum item encontrado com esses filtros.' : 'Nenhum item cadastrado ainda. Toque em "Novo item".'}
        </p>
      )}
    </div>
  )
}

function Alternar({ ativo, aoClicar, children }: { ativo: boolean; aoClicar: () => void; children: React.ReactNode }) {
  return (
    <button aria-pressed={ativo} onClick={aoClicar}
      className={`chip ${ativo ? 'border-marca bg-marca-clara text-marca' : 'border-slate-300 bg-white text-slate-800'}`}>
      {ativo && '✓ '}{children}
    </button>
  )
}

export function Filtro({ rotulo, valor, aoMudar, opcoes, todos = 'Todos' }: {
  rotulo: string; valor: string; aoMudar: (v: string) => void; opcoes: { v: string; r: string }[]; todos?: string
}) {
  return (
    <label className="block">
      <span className="rotulo">{rotulo}</span>
      <select className="campo" value={valor} onChange={(e) => aoMudar(e.target.value)}>
        <option value="">{todos}</option>
        {opcoes.map((o) => <option key={o.v} value={o.v}>{o.r}</option>)}
      </select>
    </label>
  )
}
