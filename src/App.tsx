import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { iniciarSincronizacaoAutomatica, agendarSync } from './lib/estado'
import Layout from './components/Layout'
import Login from './pages/Login'
import Inicio from './pages/Inicio'
import Ficha from './pages/Ficha'
import Itens from './pages/Itens'
import Relatorio from './pages/Relatorio'
import Mais from './pages/Mais'
import Importar from './pages/Importar'

let iniciado = false

export default function App() {
  const [sessao, setSessao] = useState<Session | null | undefined>(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSessao(s)
      if (s) agendarSync(200)
    })
    if (!iniciado) {
      iniciado = true
      iniciarSincronizacaoAutomatica()
    }
    return () => data.subscription.unsubscribe()
  }, [])

  if (sessao === undefined) return <div className="p-8 text-center text-slate-500">Carregando…</div>
  if (supabase && !sessao) return <Login />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="itens" element={<Itens />} />
        <Route path="item/novo" element={<Ficha />} />
        <Route path="item/:id" element={<Ficha />} />
        <Route path="relatorio" element={<Relatorio />} />
        <Route path="mais" element={<Mais />} />
        <Route path="mais/importar" element={<Importar />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
