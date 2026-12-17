import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listarPerfis, usePermissoes } from '../lib/perfil'
import { supabase } from '../lib/supabase'
import { formatarNumero } from '../lib/format'
import { mapaSituacao, useConferencias, useFotosPorItem, useInventarioAtivo, useItens, useRelatorioAtivo } from '../lib/hooks'
import { StatusEnvio } from '../components/Layout'
import { IconeMais } from '../components/Icones'

export default function Inicio() {
  const itens = useItens()
  const inv = useInventarioAtivo()
  const relatorio = useRelatorioAtivo()
  const sit = mapaSituacao(useConferencias(), inv?.id)
  const fotos = useFotosPorItem()

  const conferidos = itens.filter((i) => sit.get(i.id) === 'conferido').length
  const naoEncontrados = itens.filter((i) => sit.get(i.id) === 'nao_encontrado').length
  const pendentes = itens.length - conferidos - naoEncontrados
  const semFoto = itens.filter((i) => !fotos.get(i.id)?.length).length
  const semValor = itens.filter((i) => i.valor_mercado === null).length
  const { ehAdmin, podeConferir } = usePermissoes()
  const [aguardando, setAguardando] = useState(0)
  useEffect(() => {
    if (supabase && ehAdmin && navigator.onLine)
      listarPerfis().then((l) => setAguardando(l.filter((p) => !p.aprovado).length)).catch(() => undefined)
  }, [ehAdmin])
  const pct = itens.length ? Math.round((conferidos / itens.length) * 100) : 0

  return (
    <div className="space-y-4">
      {aguardando > 0 && (
        <Link to="/mais#usuarios" className="block rounded-xl bg-amber-100 p-3 text-base font-semibold text-amber-900 ring-1 ring-amber-300">
          {aguardando} conta(s) aguardando liberação. Toque para liberar.
        </Link>
      )}
      <div className="cartao">
        <Link to="/relatorios" className="mb-1 block truncate text-base font-semibold text-slate-600">{relatorio?.nome} ▾</Link>
        <div className="flex items-baseline justify-between">
          <h1 className="text-xl font-bold">Inventário {inv?.ano ?? '—'}</h1>
          <Link to="/mais" className="text-base font-medium text-marca underline">trocar</Link>
        </div>
        <p className="mt-3 text-3xl font-bold text-marca" data-testid="progresso">
          {formatarNumero(conferidos)} de {formatarNumero(itens.length)} conferidos
        </p>
        <div className="mt-3 h-4 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-base text-slate-600">{pct}% concluído</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Atalho para={`/itens?situacao=pendente`} n={pendentes} rotulo="Pendentes" cor="text-amber-700" />
          <Atalho para={`/itens?situacao=nao_encontrado`} n={naoEncontrados} rotulo="Não encontrados" cor="text-red-700" />
          <Atalho para="/itens?semfoto=1" n={semFoto} rotulo="Sem foto" cor="text-slate-800" />
          <Atalho para="/itens?semvalor=1" n={semValor} rotulo="Sem valor" cor="text-slate-800" />
        </div>
      </div>

      <StatusEnvio grande />

      {podeConferir && (
        <Link to="/item/novo" className="btn-primario h-20 w-full text-xl">
          <IconeMais width={30} height={30} strokeWidth={2.6} /> Novo item
        </Link>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Link to="/itens" className="btn-secundario">Ver itens</Link>
        <Link to="/relatorio" className="btn-secundario">Totais e PDF</Link>
      </div>
    </div>
  )
}

function Atalho({ para, n, rotulo, cor }: { para: string; n: number; rotulo: string; cor: string }) {
  return (
    <Link to={para} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 active:bg-slate-100">
      <span className={`block text-2xl font-bold ${cor}`}>{formatarNumero(n)}</span>
      <span className="text-base text-slate-700">{rotulo}</span>
    </Link>
  )
}
