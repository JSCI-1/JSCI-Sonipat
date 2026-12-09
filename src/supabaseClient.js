// Supabase client for the Sonipat factory site.
// Reads NEXT_PUBLIC_* vars from .env.local (they must be NEXT_PUBLIC_ so the
// browser bundle can see them). If either var is missing, the app falls back
// to state-only operation (supabase = null, supabaseReady = false).

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabaseReady = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

export const supabase = supabaseReady
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
