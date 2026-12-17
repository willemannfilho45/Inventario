import { useCallback, useEffect, useState } from 'react'
import { alterarPerfil, listarPerfis, papelDe, PAPEIS, removerPerfil, rotuloPapel, traduzirErro, usePerfil, type Papel, type Perfil } from '../lib/perfil'
import { Aviso, Confirmar, Selo } from '../components/Comuns'

/** Administração das contas: liberar, bloquear e escolher o nível de acesso */
export default function Usuarios() {
  const eu = usePerfil()
  const [lista, setLista] = useState<Perfil[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [remover, setRemover] = useState<Perfil | null>(null)

  const carregar = useCallback(async () => {
    try {
      setLista(await listarPerfis())
      setErro(null)
    } catch (e) {
      setErro(navigator.onLine ? traduzirErro(e instanceof Error ? e.message : String(e)) : 'Conecte-se à internet para ver e aprovar usuários.')
    }
  }, [])
  useEffect(() => { void carregar() }, [carregar])

  async function mudar(p: Perfil, m: Partial<Pick<Perfil, 'aprovado' | 'papel'>>) {
    try {
      await alterarPerfil(p.id, m)
      await carregar()
    } catch (e) {
      setErro(traduzirErro(e instanceof Error ? e.message : String(e)))
    }
  }

  const aguardando = lista?.filter((p) => !p.aprovado) ?? []
  const ordenada = [...aguardando, ...(lista?.filter((p) => p.aprovado) ?? [])]

  return (
    <section id="usuarios" className="scroll-mt-20">
      <div className="mb-3 flex items-center gap-2">
        <h2 className="flex-1 text-xl font-bold">Usuários</h2>
        {aguardando.length > 0 && <Selo cor="amarelo">{aguardando.length} aguardando</Selo>}
      </div>
      <p className="mb-2 text-base text-slate-600">Quem cria conta só vê o inventário depois que você liberar. Escolha o nível de acesso de cada pessoa:</p>
      <ul className="mb-3 space-y-0.5 text-base text-slate-700">
        {PAPEIS.map((x) => <li key={x.valor}><b>{x.rotulo}:</b> {x.descricao.toLowerCase()}</li>)}
      </ul>
      {erro && <div className="mb-3"><Aviso tipo="alerta">{erro}</Aviso></div>}
      {!lista && !erro && <p className="text-slate-500">Carregando…</p>}
      <ul className="space-y-2">
        {ordenada.map((p) => {
          const souEu = p.id === eu?.id
          const papel = papelDe({ ...p, aprovado: true })
          return (
            <li key={p.id} className={`rounded-xl p-3 ring-1 ${p.aprovado ? 'bg-white ring-slate-200' : 'bg-amber-50 ring-amber-300'}`}>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="min-w-0 flex-1 break-words text-lg font-semibold">{p.nome || '(sem nome)'}{souEu && ' (você)'}</span>
                {p.aprovado ? <Selo cor={papel === 'admin' ? 'azul' : 'cinza'}>{rotuloPapel(papel)}</Selo> : <Selo cor="amarelo">Aguardando</Selo>}
              </div>
              <p className="break-all text-base text-slate-600">{p.email}</p>
              {p.criado_em && <p className="text-sm text-slate-500">Conta criada em {new Date(p.criado_em).toLocaleDateString('pt-BR')}</p>}
              {!souEu && (
                <div className="mt-2">
                  <p className="mb-1 text-base font-semibold text-slate-700">{p.aprovado ? 'Nível de acesso' : 'Liberar acesso como:'}</p>
                  <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-1.5" role={p.aprovado ? 'radiogroup' : undefined}>
                    {PAPEIS.map((x) => {
                      const atual = p.aprovado && papel === x.valor
                      return (
                        <button key={x.valor} role={p.aprovado ? 'radio' : undefined} aria-checked={p.aprovado ? atual : undefined}
                          className={`h-12 rounded-xl border-2 px-0.5 text-sm font-semibold leading-tight ${atual ? 'border-marca bg-marca text-white' : p.aprovado ? 'border-slate-300 bg-white text-slate-700' : 'border-marca bg-white text-marca'}`}
                          onClick={() => !atual && mudar(p, { aprovado: true, papel: x.valor as Papel })}>
                          {x.rotulo}
                        </button>
                      )
                    })}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {p.aprovado ? (
                      <button className="h-11 px-2 text-base font-medium text-red-700 underline" onClick={() => mudar(p, { aprovado: false })}>Bloquear acesso</button>
                    ) : (
                      <button className="h-11 px-2 text-base font-medium text-red-700 underline" onClick={() => setRemover(p)}>Recusar</button>
                    )}
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <Confirmar aberto={!!remover} titulo="Recusar este cadastro?" perigo confirmar="Recusar"
        texto={<>{remover?.email} não terá acesso ao inventário.</>}
        aoCancelar={() => setRemover(null)}
        aoConfirmar={async () => {
          try { await removerPerfil(remover!.id) } catch (e) { setErro(traduzirErro(e instanceof Error ? e.message : String(e))) }
          setRemover(null)
          await carregar()
        }} />
    </section>
  )
}
