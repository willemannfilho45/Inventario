import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { formatarNumero } from '../lib/format'
import { definirInventarioAtivo, useConferencias, useInventarioAtivo, useInventarios, useItens, useListas } from '../lib/hooks'
import { adicionarOpcao, alterarOpcao, criarInventario } from '../lib/repo'
import { supabase } from '../lib/supabase'
import { StatusEnvio } from '../components/Layout'
import { Aviso, Confirmar, Titulo } from '../components/Comuns'
import type { Opcao } from '../lib/types'
import { rotuloPapel, usePerfil, usePermissoes } from '../lib/perfil'
import Usuarios from './Usuarios'

export default function Mais() {
  const inventarios = useInventarios()
  const ativo = useInventarioAtivo()
  const itens = useItens()
  const conferencias = useConferencias()
  const [ano, setAno] = useState('')
  const [erroAno, setErroAno] = useState<string | null>(null)
  const [sair, setSair] = useState(false)
  const perfil = usePerfil()
  const { ehAdmin, papel } = usePermissoes()
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
    return () => clearTimeout(t)
  }, [hash])
  const email = perfil?.email
  const idsItens = new Set(itens.map((i) => i.id))

  async function novoInventario() {
    const n = Number(ano)
    if (!/^\d{4}$/.test(ano) || n < 1900 || n > 2100) return setErroAno('Digite o ano com 4 dígitos.')
    if (inventarios.some((i) => i.ano === n)) return setErroAno(`O inventário ${n} já existe.`)
    const id = await criarInventario(n)
    definirInventarioAtivo(id)
    setAno('')
    setErroAno(null)
  }

  return (
    <div className="space-y-8">
      <Titulo voltar>Configurações</Titulo>

      {supabase && ehAdmin && <Usuarios />}

      <section>
        <h2 className="mb-2 text-xl font-bold">Inventários por ano</h2>
        <p className="mb-3 text-base text-slate-600">Toque para escolher o inventário em andamento neste aparelho.</p>
        <ul className="space-y-2">
          {[...inventarios].reverse().map((inv) => {
            const conf = conferencias.filter((c) => c.inventario_id === inv.id && c.situacao === 'conferido' && idsItens.has(c.item_id)).length
            const sel = ativo?.id === inv.id
            return (
              <li key={inv.id}>
                <button onClick={() => definirInventarioAtivo(inv.id)}
                  className={`flex w-full items-center justify-between rounded-xl border-2 p-4 text-left ${sel ? 'border-marca bg-marca-clara' : 'border-slate-200 bg-white'}`}>
                  <span>
                    <span className="block text-xl font-bold">{inv.ano}</span>
                    <span className="text-base text-slate-600">{formatarNumero(conf)} de {formatarNumero(itens.length)} conferidos</span>
                  </span>
                  {sel && <span className="rounded-full bg-marca px-3 py-1 text-sm font-semibold text-white">Em andamento</span>}
                </button>
              </li>
            )
          })}
        </ul>
        {ehAdmin && <div className="mt-3 flex gap-2">
          <input className="campo" inputMode="numeric" maxLength={4} placeholder="Novo ano, ex.: 2027" aria-label="Ano do novo inventário"
            value={ano} onChange={(e) => setAno(e.target.value.replace(/\D/g, ''))} />
          <button className="btn-primario shrink-0" onClick={novoInventario}>Criar</button>
        </div>}
        {erroAno && <p className="mt-1 text-base font-medium text-red-700">{erroAno}</p>}
      </section>

      {ehAdmin && <>
      <section id="listas" className="scroll-mt-20">
        <h2 className="mb-3 text-xl font-bold">Listas</h2>
        <EditorLista lista="categorias" titulo="Categorias" />
        <div className="h-4" />
        <EditorLista lista="setores" titulo="Setores" />
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Planilha</h2>
        <Link to="/mais/importar" className="btn-secundario w-full">Importar planilha (.xlsx)</Link>
      </section>
      </>}

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Envio e conta</h2>
        <StatusEnvio grande />
        {supabase ? (
          <>
            {email && <p className="text-base text-slate-600">Conectado como <b>{perfil?.nome ? `${perfil.nome} · ` : ''}{email}</b></p>}
            <p className="text-base text-slate-600">Nível de acesso: <b>{rotuloPapel(papel)}</b></p>
            <button className="btn-perigo w-full" onClick={() => setSair(true)}>Sair</button>
          </>
        ) : (
          <Aviso tipo="alerta">Configure o Supabase (veja o arquivo LEIA-ME) para usar login e compartilhar os dados entre aparelhos.</Aviso>
        )}
      </section>

      <Confirmar aberto={sair} titulo="Sair do sistema?" confirmar="Sair" perigo
        texto={<SaidaTexto />}
        aoCancelar={() => setSair(false)}
        aoConfirmar={async () => {
          await supabase!.auth.signOut()
          setSair(false)
        }} />
    </div>
  )
}

function SaidaTexto() {
  const pend = useLiveQuery(() => db.itens.where('pendente').equals(1).count(), [], 0)
  return pend ? <b className="text-red-700">Atenção: há {pend} item(ns) aguardando envio. Eles continuam guardados neste aparelho.</b> : <>Você precisará entrar de novo.</>
}

function EditorLista({ lista, titulo }: { lista: 'setores' | 'categorias'; titulo: string }) {
  const todas = useListas()[lista]
  const [novo, setNovo] = useState('')
  const [editando, setEditando] = useState<string | null>(null)
  const [nome, setNome] = useState('')

  async function mover(o: Opcao, d: -1 | 1) {
    const ativas = todas
    const i = ativas.findIndex((x) => x.id === o.id)
    const outro = ativas[i + d]
    if (!outro) return
    await alterarOpcao(lista, o.id, { ordem: outro.ordem })
    await alterarOpcao(lista, outro.id, { ordem: o.ordem === outro.ordem ? o.ordem + d : o.ordem })
  }

  return (
    <div className="cartao">
      <h3 className="mb-2 text-lg font-bold">{titulo}</h3>
      <ul className="divide-y divide-slate-100">
        {todas.map((o, idx) => (
          <li key={o.id} className="flex items-center gap-2 py-2">
            {editando === o.id ? (
              <>
                <input className="campo h-12" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus aria-label="Nome" />
                <button className="btn-primario h-12 px-3 text-base" onClick={async () => {
                  if (nome.trim()) await alterarOpcao(lista, o.id, { nome: nome.trim() })
                  setEditando(null)
                }}>OK</button>
              </>
            ) : (
              <>
                <span className={`min-w-0 flex-1 break-words text-lg ${o.ativo ? '' : 'text-slate-400 line-through'}`}>{o.nome}</span>
                <button className="size-10 rounded-lg text-xl text-slate-600 disabled:opacity-30" aria-label="Subir" disabled={idx === 0} onClick={() => mover(o, -1)}>↑</button>
                <button className="size-10 rounded-lg text-xl text-slate-600 disabled:opacity-30" aria-label="Descer" disabled={idx === todas.length - 1} onClick={() => mover(o, 1)}>↓</button>
                <button className="h-10 rounded-lg px-2 text-base font-medium text-marca underline" onClick={() => { setEditando(o.id); setNome(o.nome) }}>Renomear</button>
                <button className="h-10 rounded-lg px-2 text-base font-medium text-slate-700 underline" onClick={() => alterarOpcao(lista, o.id, { ativo: !o.ativo })}>
                  {o.ativo ? 'Ocultar' : 'Mostrar'}
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-1 text-sm text-slate-500">Itens ocultos não aparecem para escolha, mas os itens que já usam continuam com o nome.</p>
      <div className="mt-3 flex gap-2">
        <input className="campo h-12" placeholder={`Adicionar ${lista === 'setores' ? 'setor' : 'categoria'}`} value={novo}
          onChange={(e) => setNovo(e.target.value)} aria-label={`Nova ${titulo}`} />
        <button className="btn-primario h-12 shrink-0 px-4 text-base" onClick={async () => {
          if (!novo.trim()) return
          await adicionarOpcao(lista, novo)
          setNovo('')
        }}>Adicionar</button>
      </div>
    </div>
  )
}
