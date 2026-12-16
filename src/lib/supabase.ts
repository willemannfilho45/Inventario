import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * Sem as chaves configuradas o sistema roda em "modo local" (dados só neste aparelho),
 * útil para testar. Com as chaves, exige login e sincroniza com o Supabase.
 */
export const supabase: SupabaseClient | null =
  url && chave ? createClient(url, chave, { auth: { persistSession: true, autoRefreshToken: true } }) : null

export const modoLocal = !supabase
