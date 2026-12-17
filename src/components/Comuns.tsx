import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatarReais, mascaraReais } from '../lib/format'
import { useUrlFoto } from '../lib/hooks'
import type { Foto } from '../lib/types'
import { IconeSemFoto, IconeVoltar } from './Icones'

/** Campo de dinheiro: formata R$ 1.234,56 enquanto digita e abre o teclado numérico */
export function CampoReais({ id, valor, aoMudar, desativado }: { id: string; valor: number | null; aoMudar: (v: number | null) => void; desativado?: boolean }) {
  const [texto, setTexto] = useState(valor === null ? '' : formatarReais(valor))
  const ultimo = useRef(valor)
  useEffect(() => {
    if (valor !== ultimo.current) {
      ultimo.current = valor
      setTexto(valor === null ? '' : formatarReais(valor))
    }
  }, [valor])
  return (
    <input
      id={id}
      className="campo"
      inputMode="numeric"
      autoComplete="off"
      disabled={desativado}
      placeholder="sem valor"
      value={texto}
      onChange={(e) => {
        const r = mascaraReais(e.target.value)
        setTexto(r.texto)
        ultimo.current = r.valor
        aoMudar(r.valor)
      }}
    />
  )
}

export function Titulo({ children, voltar, direita }: { children: ReactNode; voltar?: boolean; direita?: ReactNode }) {
  const nav = useNavigate()
  return (
    <div className="mb-4 flex items-center gap-2">
      {voltar && (
        <button onClick={() => nav(-1)} aria-label="Voltar" className="-ml-2 grid size-11 place-items-center rounded-full text-marca active:bg-marca-clara">
          <IconeVoltar width={28} height={28} />
        </button>
      )}
      <h1 className="flex-1 text-2xl font-bold text-slate-900">{children}</h1>
      {direita}
    </div>
  )
}

export function FotoMini({ foto, classe = 'size-16' }: { foto?: Foto; classe?: string }) {
  const url = useUrlFoto(foto)
  return (
    <div className={`${classe} shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200`}>
      {url ? (
        <img src={url} alt="" className="size-full object-cover" loading="lazy" />
      ) : (
        <div className="grid size-full place-items-center text-slate-400">
          {foto ? <span className="text-xs">…</span> : <IconeSemFoto width={22} height={22} />}
        </div>
      )}
    </div>
  )
}

export function FotoGrande({ foto }: { foto: Foto }) {
  const url = useUrlFoto(foto, true)
  return url ? <img src={url} alt="" className="max-h-[80dvh] w-full rounded-xl object-contain" /> : <p className="p-8 text-center text-white">Carregando…</p>
}

/** Janela de confirmação simples */
export function Confirmar({ aberto, titulo, texto, confirmar, perigo, aoConfirmar, aoCancelar }: {
  aberto: boolean; titulo: string; texto?: ReactNode; confirmar: string; perigo?: boolean
  aoConfirmar: () => void; aoCancelar: () => void
}) {
  if (!aberto) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={aoCancelar}>
      <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold">{titulo}</h2>
        {texto && <div className="mt-2 text-base text-slate-700">{texto}</div>}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button className="btn-secundario" onClick={aoCancelar}>Cancelar</button>
          <button className={perigo ? 'btn bg-red-600 text-white' : 'btn-primario'} onClick={aoConfirmar}>{confirmar}</button>
        </div>
      </div>
    </div>
  )
}

export function Aviso({ tipo = 'info', children }: { tipo?: 'info' | 'ok' | 'alerta' | 'erro'; children: ReactNode }) {
  const cores = {
    info: 'bg-blue-50 text-blue-900 ring-blue-200',
    ok: 'bg-emerald-50 text-emerald-900 ring-emerald-200',
    alerta: 'bg-amber-50 text-amber-900 ring-amber-200',
    erro: 'bg-red-50 text-red-900 ring-red-200',
  }
  return <div className={`rounded-xl p-3 text-base ring-1 ${cores[tipo]}`}>{children}</div>
}

export function Selo({ cor, children }: { cor: 'verde' | 'amarelo' | 'vermelho' | 'cinza' | 'azul'; children: ReactNode }) {
  const c = {
    verde: 'bg-emerald-100 text-emerald-800', amarelo: 'bg-amber-100 text-amber-900',
    vermelho: 'bg-red-100 text-red-800', cinza: 'bg-slate-100 text-slate-700', azul: 'bg-blue-100 text-marca',
  }[cor]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold ${c}`}>{children}</span>
}
