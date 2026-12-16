import { useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { traduzirErro } from '../lib/perfil'
import { Aviso } from '../components/Comuns'

type Modo = 'entrar' | 'criar' | 'esqueci'
const enderecoApp = () => `${window.location.origin}${import.meta.env.BASE_URL}`

export function Moldura({ children, subtitulo = 'Imobilizado da loja' }: { children: ReactNode; subtitulo?: string }) {
  return (
    <div className="flex min-h-dvh flex-col justify-center bg-marca px-5 py-10">
      <div className="mx-auto w-full max-w-sm">
        <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="mx-auto size-20 rounded-2xl ring-4 ring-white/30" />
        <h1 className="mt-4 text-center text-3xl font-bold text-white">Inventário</h1>
        <p className="mt-1 text-center text-lg text-blue-100">{subtitulo}</p>
        <div className="mt-8 rounded-2xl bg-white p-5 shadow-xl">{children}</div>
      </div>
    </div>
  )
}

export default function Login() {
  const [modo, setModo] = useState<Modo>('entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [senha2, setSenha2] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState<ReactNode | null>(null)
  const [enviando, setEnviando] = useState(false)

  function trocar(m: Modo) {
    setModo(m)
    setErro(null)
    setOk(null)
    setSenha('')
    setSenha2('')
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setOk(null)
    const mail = email.trim().toLowerCase()
    if (modo === 'criar') {
      if (nome.trim().length < 2) return setErro('Escreva seu nome.')
      if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
      if (senha !== senha2) return setErro('As duas senhas não são iguais.')
    }
    setEnviando(true)
    try {
      if (modo === 'entrar') {
        const { error } = await supabase!.auth.signInWithPassword({ email: mail, password: senha })
        if (error) throw error
      } else if (modo === 'criar') {
        const { data, error } = await supabase!.auth.signUp({
          email: mail, password: senha, options: { data: { nome: nome.trim() }, emailRedirectTo: enderecoApp() },
        })
        if (error) throw error
        if (data.user && data.user.identities?.length === 0) throw new Error('already registered')
        if (!data.session) {
          trocar('entrar')
          setEmail(mail)
          setOk(<>Conta criada! Enviamos um link de confirmação para <b>{mail}</b>. Abra o e-mail, toque no link e depois entre aqui.</>)
        }
      } else {
        const { error } = await supabase!.auth.resetPasswordForEmail(mail, { redirectTo: enderecoApp() })
        if (error) throw error
        setOk(<>Se existir uma conta com <b>{mail}</b>, você receberá um e-mail com o link para criar uma nova senha.</>)
      }
    } catch (e) {
      setErro(traduzirErro(e instanceof Error ? e.message : String(e)))
    } finally {
      setEnviando(false)
    }
  }

  const titulo = { entrar: 'Entrar', criar: 'Criar conta', esqueci: 'Recuperar senha' }[modo]
  return (
    <Moldura>
      {modo !== 'esqueci' && (
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
          {(['entrar', 'criar'] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={modo === m} onClick={() => trocar(m)}
              className={`h-12 rounded-lg text-lg font-semibold ${modo === m ? 'bg-white text-marca shadow' : 'text-slate-600'}`}>
              {m === 'entrar' ? 'Entrar' : 'Criar conta'}
            </button>
          ))}
        </div>
      )}
      {modo === 'esqueci' && <h2 className="mb-4 text-xl font-bold">{titulo}</h2>}

      <form onSubmit={enviar} className="space-y-4" noValidate>
        {modo === 'criar' && (
          <div>
            <label className="rotulo" htmlFor="nome">Seu nome</label>
            <input id="nome" className="campo" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
        )}
        <div>
          <label className="rotulo" htmlFor="email">E-mail</label>
          <input id="email" type="email" className="campo" autoComplete="email" inputMode="email" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {modo !== 'esqueci' && (
          <div>
            <label className="rotulo" htmlFor="senha">Senha</label>
            <input id="senha" type="password" className="campo" required
              autoComplete={modo === 'criar' ? 'new-password' : 'current-password'}
              value={senha} onChange={(e) => setSenha(e.target.value)} />
            {modo === 'criar' && <p className="mt-1 text-sm text-slate-500">Pelo menos 8 caracteres.</p>}
          </div>
        )}
        {modo === 'criar' && (
          <div>
            <label className="rotulo" htmlFor="senha2">Repita a senha</label>
            <input id="senha2" type="password" className="campo" autoComplete="new-password" required
              value={senha2} onChange={(e) => setSenha2(e.target.value)} />
          </div>
        )}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        {ok && <Aviso tipo="ok">{ok}</Aviso>}
        <button className="btn-primario w-full" disabled={enviando}>
          {enviando ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : modo === 'criar' ? 'Criar minha conta' : 'Enviar link'}
        </button>
        {modo === 'entrar' && (
          <button type="button" className="w-full py-2 text-base font-medium text-marca underline" onClick={() => trocar('esqueci')}>
            Esqueci minha senha
          </button>
        )}
        {modo === 'esqueci' && (
          <button type="button" className="w-full py-2 text-base font-medium text-marca underline" onClick={() => trocar('entrar')}>
            Voltar para entrar
          </button>
        )}
        {modo === 'criar' && (
          <p className="text-center text-sm text-slate-500">Depois de criar a conta, um administrador precisa liberar o seu acesso.</p>
        )}
      </form>
    </Moldura>
  )
}

/** Tela mostrada quando a pessoa abre o link "nova senha" do e-mail */
export function NovaSenha({ aoConcluir }: { aoConcluir: () => void }) {
  const [senha, setSenha] = useState('')
  const [senha2, setSenha2] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
    if (senha !== senha2) return setErro('As duas senhas não são iguais.')
    setEnviando(true)
    const { error } = await supabase!.auth.updateUser({ password: senha })
    setEnviando(false)
    if (error) return setErro(traduzirErro(error.message))
    aoConcluir()
  }
  return (
    <Moldura subtitulo="Criar nova senha">
      <form onSubmit={salvar} className="space-y-4" noValidate>
        <div>
          <label className="rotulo" htmlFor="ns1">Nova senha</label>
          <input id="ns1" type="password" className="campo" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </div>
        <div>
          <label className="rotulo" htmlFor="ns2">Repita a nova senha</label>
          <input id="ns2" type="password" className="campo" autoComplete="new-password" value={senha2} onChange={(e) => setSenha2(e.target.value)} />
        </div>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <button className="btn-primario w-full" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar nova senha'}</button>
      </form>
    </Moldura>
  )
}

/** Conta criada, mas ainda não liberada pelo administrador */
export function AguardandoAprovacao({ nome, email, semPerfil, aoVerificar }: { nome?: string | null; email?: string; semPerfil: boolean; aoVerificar: () => Promise<void> }) {
  const [verificando, setVerificando] = useState(false)
  const [nada, setNada] = useState(false)
  return (
    <Moldura subtitulo="Acesso em análise">
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Olá{nome ? `, ${nome}` : ''}!</h2>
        {semPerfil ? (
          <Aviso tipo="alerta">Não encontramos o seu cadastro no servidor. Peça ao administrador para conferir a configuração (arquivo supabase/schema.sql).</Aviso>
        ) : (
          <p className="text-lg text-slate-700">
            Sua conta <b>{email}</b> foi criada. Agora um <b>administrador precisa liberar o seu acesso</b>. Avise o responsável pelo inventário.
          </p>
        )}
        {nada && <Aviso>Ainda não foi liberado. Tente de novo daqui a pouco.</Aviso>}
        <button className="btn-primario w-full" disabled={verificando} onClick={async () => {
          setVerificando(true)
          setNada(false)
          await aoVerificar()
          setVerificando(false)
          setNada(true)
        }}>{verificando ? 'Verificando…' : 'Já fui liberado'}</button>
        <button className="btn-secundario w-full" onClick={() => supabase!.auth.signOut()}>Sair</button>
      </div>
    </Moldura>
  )
}
