/**
 * apiAuth.js — Backend API authentication and authorization middleware
 * 
 * Use in Next.js API routes to verify auth tokens and enforce role-based access.
 */

import { supabase, supabaseReady } from '@/supabaseClient'
import { userHasAccess } from './accessControl'

/**
 * Extract and validate auth token from request headers.
 * Returns the user object if valid, null otherwise.
 * 
 * Expected header format: Authorization: Bearer <token>
 * 
 * @param {Object} req - Next.js API request
 * @returns {Promise<Object|null>} - User object or null if invalid
 */
export async function getAuthenticatedUser(req) {
  // Get token from Authorization header
  const authHeader = req.headers.authorization || ''
  const match = authHeader.match(/^Bearer\s+(\S+)$/)
  if (!match) return null

  const token = match[1]

  // Validate token against user_sessions table
  if (!supabaseReady || !supabase) return null

  try {
    const { data, error } = await supabase
      .from('user_sessions')
      .select('user_id, expires_at')
      .eq('token', token)
      .maybeSingle()

    if (error || !data) return null

    // Check expiry
    if (new Date(data.expires_at) < new Date()) return null

    // Fetch the user
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, name, phone, role, is_admin, department, designation')
      .eq('id', data.user_id)
      .maybeSingle()

    if (userError || !userData) return null

    return userData
  } catch {
    return null
  }
}

/**
 * API route middleware to check authentication.
 * Returns false and sends a 401 response if not authenticated.
 * 
 * Usage:
 *   const user = await verifyAuth(req, res)
 *   if (!user) return
 *   // proceed with request
 * 
 * @param {Object} req - Next.js API request
 * @param {Object} res - Next.js API response
 * @returns {Promise<Object|null>} - User object or null (401 sent)
 */
export async function verifyAuth(req, res) {
  const user = await getAuthenticatedUser(req)

  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return null
  }

  return user
}

/**
 * API route middleware to check both auth and role-based access.
 * Returns false and sends 401 or 403 if check fails.
 * 
 * Usage:
 *   const user = await verifyAccessControl(req, res, 'dryer-operator', 'write')
 *   if (!user) return
 *   // proceed with request
 * 
 * @param {Object} req - Next.js API request
 * @param {Object} res - Next.js API response
 * @param {string} section - Required section (e.g., 'dryer-operator')
 * @param {string} accessMode - 'read' or 'write'
 * @returns {Promise<Object|null>} - User object or null (401/403 sent)
 */
export async function verifyAccessControl(req, res, section, accessMode = 'read') {
  const user = await verifyAuth(req, res)
  if (!user) return null

  if (!userHasAccess(user, section, accessMode)) {
    res.status(403).json({
      error: 'Forbidden',
      message: `You do not have ${accessMode} access to this section.`,
    })
    return null
  }

  return user
}

/**
 * Attach user to request object for use in route handlers.
 * Useful when you want to pass the user through multiple middleware layers.
 * 
 * @param {Object} req - Next.js API request
 * @param {Object} user - User object
 */
export function attachUserToRequest(req, user) {
  req.user = user
}

/**
 * Quick validation: check if request has a Bearer token at all.
 * Does NOT validate the token, just checks format.
 * 
 * @param {Object} req - Next.js API request
 * @returns {boolean} - true if Authorization header with Bearer token exists
 */
export function hasAuthHeader(req) {
  const authHeader = req.headers.authorization || ''
  return /^Bearer\s+\S+$/.test(authHeader)
}
