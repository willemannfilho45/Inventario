import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { iniciarSincronizacaoAutomatica, definirAcesso } from './lib/estado'
import { carregarPerfil, definirPerfil, usePerfil } from './lib/perfil'
import Layout from './components/Layout'
import Login, { AguardandoAprovacao, Moldura, NovaSenha } from './pages/Login'
import Inicio from './pages/Inicio'
import Ficha from './pages/Ficha'
import Itens from './pages/Itens'
import Relatorio from './pages/Relatorio'
import Relatorios from './pages/Relatorios'
import Mais from './pages/Mais'
import Importar from './pages/Importar'

let iniciado = false

export default function App() {
  const [sessao, setSessao] = useState<Session | null | undefined>(supabase ? undefined : null)
  const [recuperandoSenha, setRecuperandoSenha] = useState(false)
  const [perfilCarregado, setPerfilCarregado] = useState(!supabase)
  const perfil = usePerfil()
  const userId = sessao?.user.id

  const atualizarPerfil = useCallback(async () => {
    if (!userId) return
    const p = await carregarPerfil(userId)
    definirPerfil(p)
    definirAcesso(!!p?.aprovado)
    setPerfilCarregado(true)
  }, [userId])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      if (evento === 'PASSWORD_RECOVERY') setRecuperandoSenha(true)
      setSessao(s)
    })
    if (!iniciado) {
      iniciado = true
      iniciarSincronizacaoAutomatica()
    }
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase) return
    if (!userId) {
      definirPerfil(null)
      definirAcesso(false)
      setPerfilCarregado(false)
      return
    }
    void atualizarPerfil()
  }, [userId, atualizarPerfil])

  // Site publicado sem as chaves do Supabase: não abre sem conta
  if (!supabase && import.meta.env.PROD)
    return (
      <Moldura subtitulo="Configuração pendente">
        <p className="text-lg text-slate-700">
          Este site ainda não foi ligado ao banco de dados, por isso não é possível criar conta nem entrar.
        </p>
        <p className="mt-3 text-base text-slate-600">
          Responsável: cadastre <b>VITE_SUPABASE_URL</b> e <b>VITE_SUPABASE_ANON_KEY</b> na publicação (veja o LEIA-ME) e publique de novo.
        </p>
      </Moldura>
    )
  if (sessao === undefined) return <div className="p-8 text-center text-slate-500">Carregando…</div>
  if (supabase && recuperandoSenha && sessao) return <NovaSenha aoConcluir={() => setRecuperandoSenha(false)} />
  if (supabase && !sessao) return <Login />
  if (supabase && !perfilCarregado) return <div className="p-8 text-center text-slate-500">Carregando…</div>
  if (supabase && !perfil?.aprovado)
    return <AguardandoAprovacao nome={perfil?.nome ?? (sessao?.user.user_metadata?.nome as string | undefined)}
      email={sessao?.user.email} semPerfil={!perfil} aoVerificar={atualizarPerfil} />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="itens" element={<Itens />} />
        <Route path="item/novo" element={<Ficha />} />
        <Route path="item/:id" element={<Ficha />} />
        <Route path="relatorio" element={<Relatorio />} />
        <Route path="relatorios" element={<Relatorios />} />
        <Route path="mais" element={<Mais />} />
        <Route path="mais/importar" element={<Importar />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
