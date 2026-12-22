// Supabase client for the Sonipat factory site.
// This file is now unified to prevent multiple GoTrueClient instances.
// All Supabase operations use a single client instance.

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabaseReady = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

// Create a single global instance to avoid multiple GoTrueClient warnings
let globalInstance = null

export const supabase = supabaseReady
  ? (() => {
      if (!globalInstance) {
        globalInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        })
      }
      return globalInstance
    })()
  : null

// Get current user from localStorage (set during login)
export const getCurrentUser = () => {
  if (typeof window === 'undefined') return null
  
  try {
    const userPhone = localStorage.getItem('user_phone')
    const userName = localStorage.getItem('user_name')
    const userRole = localStorage.getItem('user_role')
    
    return {
      phone: userPhone,
      name: userName,
      role: userRole,
    }
  } catch (err) {
    console.error('Error reading user from localStorage:', err)
    return null
  }
}

// Get user ID (use phone as unique identifier)
export const getUserId = () => {
  const user = getCurrentUser()
  return user?.phone || 'unknown'
}
