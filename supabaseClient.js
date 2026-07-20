import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[Runic] .envにVITE_SUPABASE_URLとVITE_SUPABASE_ANON_KEYを設定してください（.env.exampleを参照）'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
