// Supabase client initialization (unified to prevent multiple GoTrueClient instances)
// This is used for all database operations across the JSCI-Sonipat application

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// Create and export the Supabase client
// Will be null if environment variables are not set
// Use a global instance to avoid multiple GoTrueClient warnings

let globalInstance = null

export const supabase = supabaseUrl && supabaseAnonKey 
  ? (() => {
      if (!globalInstance) {
        globalInstance = createClient(supabaseUrl, supabaseAnonKey, {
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

// Check if Supabase is properly configured
export const supabaseReady = !!supabase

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

export default supabase
