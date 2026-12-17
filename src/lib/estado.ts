import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'
import { remotoSupabase, sincronizar } from './sync'

interface EstadoSync {
  online: boolean
  sincronizando: boolean
  erro: string | null
  /** alterações desfeitas porque o nível de acesso não permite */
  recusadas: number
}

let estado: EstadoSync = { online: typeof navigator === 'undefined' ? true : navigator.onLine, sincronizando: false, erro: null, recusadas: 0 }
const ouvintes = new Set<() => void>()
function definir(p: Partial<EstadoSync>) {
  estado = { ...estado, ...p }
  ouvintes.forEach((f) => f())
}

export function useEstadoSync() {
  return useSyncExternalStore(
    (f) => (ouvintes.add(f), () => ouvintes.delete(f)),
    () => estado,
  )
}

let acessoLiberado = false
/** Só sincroniza depois que a conta foi aprovada */
export function definirAcesso(v: boolean) {
  acessoLiberado = v
  if (v) agendarSync(200)
}

let rodando: Promise<void> | null = null
let deNovo = false
let timer: ReturnType<typeof setTimeout> | undefined

export async function sincronizarAgora(): Promise<void> {
  if (!supabase || !acessoLiberado) return
  if (rodando) {
    deNovo = true
    return rodando
  }
  const { data } = await supabase.auth.getSession()
  if (!data.session || !navigator.onLine) return
  definir({ sincronizando: true })
  rodando = (async () => {
    try {
      const { recusadas } = await sincronizar(remotoSupabase(supabase))
      definir({ erro: null, recusadas: estado.recusadas + recusadas })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      definir({ erro: /fetch|network|Failed/i.test(msg) ? 'Sem conexão com o servidor' : msg })
    } finally {
      definir({ sincronizando: false })
      rodando = null
      if (deNovo) {
        deNovo = false
        agendarSync(500)
      }
    }
  })()
  return rodando
}

/** Pede uma sincronização em breve (agrupa várias alterações seguidas) */
export function agendarSync(ms = 1500) {
  clearTimeout(timer)
  timer = setTimeout(() => void sincronizarAgora(), ms)
}

export function iniciarSincronizacaoAutomatica() {
  window.addEventListener('online', () => {
    definir({ online: true })
    agendarSync(300)
  })
  window.addEventListener('offline', () => definir({ online: false }))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') agendarSync(300)
  })
  setInterval(() => void sincronizarAgora(), 60_000)
  agendarSync(300)
}

export function limparRecusadas() {
  definir({ recusadas: 0 })
}
