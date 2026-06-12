// Supabase client, created only when credentials are present. Until you set
// VITE_DATA_SOURCE=supabase and the URL/key in .env.local, the app runs entirely
// on the local seed store (src/data/store.ts) and this stays null.
//
// When you go live: run supabase/migrations/0001_init.sql in your project, set
// the env vars, and build the supabase-backed store implementation behind the
// same interface the local store exposes. The UI does not change.

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const usingSupabase =
  (import.meta.env.VITE_DATA_SOURCE as string | undefined) === 'supabase' && !!url && !!anonKey

export const supabase: SupabaseClient | null = usingSupabase
  ? createClient(url as string, anonKey as string)
  : null
