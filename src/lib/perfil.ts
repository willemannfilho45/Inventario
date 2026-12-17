import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

export interface Perfil {
  id: string
  email: string | null
  nome: string | null
  aprovado: boolean
  admin: boolean
  papel?: Papel
  criado_em?: string
}

export type Papel = 'admin' | 'conferente' | 'auditor'
export const PAPEIS: { valor: Papel; rotulo: string; descricao: string }[] = [
  { valor: 'admin', rotulo: 'Administrador', descricao: 'Acesso geral' },
  { valor: 'conferente', rotulo: 'Conferente', descricao: 'Faz o inventário, sem alterar descrição e valores já salvos' },
  { valor: 'auditor', rotulo: 'Auditor', descricao: 'Só visualiza e emite relatórios' },
]
export const rotuloPapel = (p: Papel) => PAPEIS.find((x) => x.valor === p)!.rotulo

/** Nível de acesso da conta (sem Supabase, no modo de teste, é administrador) */
export function papelDe(p: Perfil | null): Papel {
  if (!supabase) return 'admin'
  if (!p?.aprovado) return 'auditor'
  return p.papel ?? (p.admin ? 'admin' : 'conferente')
}

let atual: Perfil | null = null
const ouvintes = new Set<() => void>()
export function definirPerfil(p: Perfil | null) {
  atual = p
  ouvintes.forEach((f) => f())
}
export const usePerfil = () => useSyncExternalStore((f) => (ouvintes.add(f), () => ouvintes.delete(f)), () => atual)

/** O que a pessoa logada pode fazer */
export function usePermissoes() {
  const papel = papelDe(usePerfil())
  return {
    papel,
    ehAdmin: papel === 'admin',
    /** cadastrar itens, fotos, situação, quantidade, setor... */
    podeConferir: papel !== 'auditor',
    /** alterar descrição e valores de item já salvo, excluir, mexer em listas e relatórios */
    podeEditarTudo: papel === 'admin',
  }
}

const chave = (id: string) => `perfil:${id}`

/** Busca o perfil no servidor; sem internet, usa o último que foi lido neste aparelho */
export async function carregarPerfil(userId: string): Promise<Perfil | null> {
  try {
    const { data, error } = await supabase!.from('perfis').select('*').eq('id', userId).maybeSingle()
    if (error) throw error
    if (data) localStorage.setItem(chave(userId), JSON.stringify(data))
    else localStorage.removeItem(chave(userId))
    return data as Perfil | null
  } catch {
    const salvo = localStorage.getItem(chave(userId))
    return salvo ? (JSON.parse(salvo) as Perfil) : null
  }
}

export async function listarPerfis(): Promise<Perfil[]> {
  const { data, error } = await supabase!.from('perfis').select('*').order('criado_em')
  if (error) throw error
  return data as Perfil[]
}

export async function alterarPerfil(id: string, mudancas: Partial<Pick<Perfil, 'aprovado' | 'papel'>>) {
  const { error } = await supabase!.from('perfis').update(mudancas).eq('id', id)
  if (error) throw error
}

export async function removerPerfil(id: string) {
  const { error } = await supabase!.from('perfis').delete().eq('id', id)
  if (error) throw error
}

/** Traduz as mensagens de erro do Supabase Auth */
export function traduzirErro(msg: string): string {
  if (/invalid login credentials/i.test(msg)) return 'E-mail ou senha incorretos.'
  if (/email not confirmed/i.test(msg)) return 'Confirme seu e-mail antes de entrar: abra o link que enviamos para sua caixa de entrada.'
  if (/already registered|already exists/i.test(msg)) return 'Já existe uma conta com este e-mail. Use "Entrar" ou "Esqueci minha senha".'
  if (/password should be at least|weak/i.test(msg)) return 'Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.'
  if (/invalid.*email|unable to validate email/i.test(msg)) return 'E-mail inválido.'
  if (/rate limit|too many/i.test(msg)) return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.'
  if (/signups not allowed|signup.*disabled/i.test(msg)) return 'A criação de contas está desativada no servidor.'
  if (/fetch|network/i.test(msg)) return 'Sem internet. É preciso estar conectado para entrar ou criar conta.'
  return msg
}
