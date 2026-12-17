import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEstadoSync, sincronizarAgora, limparRecusadas } from '../lib/estado'
import { contarAguardando } from '../lib/sync'
import { modoLocal } from '../lib/supabase'
import { useRelatorioAtivo } from '../lib/hooks'
import { usePermissoes } from '../lib/perfil'
import { IconeEngrenagem, IconeInicio, IconeLista, IconeMais, IconeNuvem, IconeNuvemOff, IconeRelatorio } from './Icones'

export function StatusEnvio({ grande = false }: { grande?: boolean }) {
  const { online, sincronizando, erro } = useEstadoSync()
  const aguardando = useLiveQuery(() => contarAguardando(), [], 0)
  if (modoLocal)
    return grande ? (
      <div className="rounded-xl bg-amber-50 p-3 text-amber-900 ring-1 ring-amber-200">
        <b>Modo de teste:</b> o Supabase ainda não foi configurado, então não há login e os dados ficam só neste aparelho.
      </div>
    ) : null
  const texto = !online
    ? aguardando ? `Sem internet · ${aguardando} aguardando envio` : 'Sem internet'
    : sincronizando ? 'Enviando…'
    : aguardando ? `${aguardando} aguardando envio`
    : erro ? 'Erro ao enviar' : 'Tudo enviado'
  const cor = !online || erro ? 'bg-amber-100 text-amber-900' : aguardando ? 'bg-blue-100 text-marca' : 'bg-emerald-100 text-emerald-800'
  return (
    <button
      onClick={() => void sincronizarAgora()}
      title={erro ?? 'Tocar para enviar agora'}
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${cor} ${grande ? 'h-12 px-4 text-base' : 'h-9 px-3 text-sm'}`}
    >
      {online ? <IconeNuvem width={18} height={18} /> : <IconeNuvemOff width={18} height={18} />}
      {texto}
    </button>
  )
}

export default function Layout() {
  const local = useLocation()
  const naFicha = local.pathname.startsWith('/item/')
  const relatorio = useRelatorioAtivo()
  const { podeConferir } = usePermissoes()
  const naAbaRelatorios = local.pathname === '/relatorio' || local.pathname === '/relatorios'
  const item = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold ${isActive ? 'text-marca' : 'text-slate-500'}`
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col">
      <header className="pt-safe sticky top-0 z-20 bg-marca text-white shadow">
        <div className="flex h-14 items-center gap-2 px-4">
          <Link to="/relatorios" className="min-w-0 flex-1 leading-tight" aria-label="Trocar de relatório">
            <span className="block text-xs font-medium text-blue-200">{podeConferir ? 'Inventário · relatório' : 'Auditor · só visualização'}</span>
            <span className="block truncate text-lg font-bold">{relatorio?.nome ?? 'Inventário'} ▾</span>
          </Link>
          <StatusEnvio />
          <Link to="/mais" aria-label="Configurações" className="grid size-11 place-items-center rounded-full active:bg-white/15">
            <IconeEngrenagem />
          </Link>
        </div>
      </header>
      <AvisoRecusadas />
      <main className={`flex-1 px-4 pt-4 ${naFicha ? 'pb-8' : 'pb-28'}`}>
        <Outlet />
      </main>
      {!naFicha && (
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white">
          <div className="mx-auto flex h-[72px] max-w-3xl items-stretch">
            <NavLink to="/" end className={item}><IconeInicio />Início</NavLink>
            <NavLink to="/itens" className={item}><IconeLista />Itens</NavLink>
            {podeConferir && <div className="flex flex-[1.3] justify-center">
              <Link to="/item/novo" className="-mt-6 flex flex-col items-center gap-0.5 text-[13px] font-bold text-marca">
                <span className="grid size-16 place-items-center rounded-full bg-marca text-white shadow-lg ring-4 ring-white">
                  <IconeMais width={34} height={34} strokeWidth={2.6} />
                </span>
                Novo item
              </Link>
            </div>}
            <NavLink to="/relatorios" className={() => item({ isActive: naAbaRelatorios })}><IconeRelatorio />Relatórios</NavLink>
          </div>
        </nav>
      )}
    </div>
  )
}

/** Avisa quando o servidor recusou alterações por causa do nível de acesso */
function AvisoRecusadas() {
  const { recusadas } = useEstadoSync()
  if (!recusadas) return null
  return (
    <div role="alert" className="mx-4 mt-3 flex items-start gap-2 rounded-xl bg-amber-100 p-3 text-base text-amber-900 ring-1 ring-amber-300">
      <span className="flex-1">
        {recusadas === 1 ? '1 alteração não foi aceita' : `${recusadas} alterações não foram aceitas`} porque o seu nível de acesso não permite. {recusadas === 1 ? 'Ela foi desfeita.' : 'Elas foram desfeitas.'}
      </span>
      <button className="font-semibold underline" onClick={limparRecusadas}>OK</button>
    </div>
  )
}
