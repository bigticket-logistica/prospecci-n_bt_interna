import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
// BTF-097 · Primero la llave publicable nueva (sb_publishable_…); la anon antigua queda de respaldo hasta apagarla.
const anon = import.meta.env.VITE_SB_MX_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anon) {
  console.error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY. Revisa tu archivo .env.')
}

export const supabase = createClient(url, anon)
export const BUCKET = 'proceso_certificacion_bt'
