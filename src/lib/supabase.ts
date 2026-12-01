import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabaseConfigError = isSupabaseConfigured
  ? null
  : 'Supabase belum dikonfigurasi: VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY kosong. Set kedua env var itu di Vercel (Production + Preview), lalu Redeploy.'

if (!isSupabaseConfigured) {
  console.error(`[supabase] ${supabaseConfigError}`)
}

const emptyResult = { data: [] as any[], count: 0, error: null }

// Chainable no-op: supabase.from('x').select('*').order('name').eq('a', 1) -> resolves { data: [], count: 0 }
function createEmptyQuery(): any {
  const promise = Promise.resolve(emptyResult)
  return new Proxy(promise, {
    get(target, prop) {
      if (prop === 'then' || prop === 'catch' || prop === 'finally') {
        const value = (target as any)[prop]
        return typeof value === 'function' ? value.bind(target) : value
      }
      if (prop === 'single' || prop === 'maybeSingle') {
        return () => Promise.resolve({ data: null, count: 0, error: null })
      }
      return () => createEmptyQuery()
    },
  })
}

const notConfiguredAuth = {
  getSession: async () => ({ data: { session: null }, error: null }),
  getUser: async () => ({ data: { user: null }, error: null }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
  signInWithPassword: async () => ({
    data: { user: null, session: null },
    error: { message: supabaseConfigError ?? 'Supabase belum dikonfigurasi.' },
  }),
  signOut: async () => ({ error: null }),
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string)
  : ({
      from: () => createEmptyQuery(),
      rpc: () => createEmptyQuery(),
      auth: notConfiguredAuth,
      storage: { from: () => createEmptyQuery() },
    } as any)
