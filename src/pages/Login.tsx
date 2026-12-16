import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Aviso } from '../components/Comuns'

export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [entrando, setEntrando] = useState(false)

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setEntrando(true)
    const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password: senha })
    setEntrando(false)
    if (error) setErro(
      /invalid/i.test(error.message) ? 'E-mail ou senha incorretos.'
      : /fetch|network/i.test(error.message) ? 'Sem internet. Para o primeiro acesso é preciso estar conectado.'
      : error.message)
  }

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-marca px-5 py-10">
      <div className="mx-auto w-full max-w-sm">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="mx-auto size-20 rounded-2xl ring-4 ring-white/30" />
        <h1 className="mt-4 text-center text-3xl font-bold text-white">Inventário</h1>
        <p className="mt-1 text-center text-lg text-blue-100">Imobilizado da loja</p>
        <form onSubmit={entrar} className="mt-8 space-y-4 rounded-2xl bg-white p-5 shadow-xl">
          <div>
            <label className="rotulo" htmlFor="email">E-mail</label>
            <input id="email" type="email" className="campo" autoComplete="email" inputMode="email" required
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="rotulo" htmlFor="senha">Senha</label>
            <input id="senha" type="password" className="campo" autoComplete="current-password" required
              value={senha} onChange={(e) => setSenha(e.target.value)} />
          </div>
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          <button className="btn-primario w-full" disabled={entrando}>{entrando ? 'Entrando…' : 'Entrar'}</button>
          <p className="text-center text-sm text-slate-500">Não tem acesso? Peça ao responsável pelo inventário.</p>
        </form>
      </div>
    </div>
  )
}
