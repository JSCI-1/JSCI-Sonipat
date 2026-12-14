/**
 * accessControl.js — Runtime role-based access enforcement
 * 
 * Provides functions for checking access in both UI (client-side redirects)
 * and API routes (backend 403 responses).
 * 
 * Uses roleConfig.js as the single source of truth.
 */

import {
  ROLES,
  SECTIONS,
  ROLE_ACCESS_MATRIX,
  getAccessType,
  canRead,
  canWrite,
  getAccessibleSections,
} from './roleConfig'

/**
 * Check if a user (by role and admin flag) has access to a section.
 * 
 * @param {Object} user - User object { role, is_admin }
 * @param {string} section - Section path (e.g., 'dryer-operator')
 * @param {string} accessMode - 'read' or 'write' (default: 'read')
 * @returns {boolean} - true if access granted
 */
export function userHasAccess(user, section, accessMode = 'read') {
  if (!user || !user.role) return false
  
  const isAdmin = Boolean(user.is_admin)
  
  if (accessMode === 'write') {
    return canWrite(user.role, isAdmin, section)
  }
  
  return canRead(user.role, isAdmin, section)
}

/**
 * Get the access type for a user on a section.
 * Returns one of: 'full', 'readonly', 'admin', or null (no access).
 * 
 * @param {Object} user - User object { role, is_admin }
 * @param {string} section - Section path
 * @returns {string|null} - Access type or null
 */
export function getUserAccessType(user, section) {
  if (!user || !user.role) return null
  return getAccessType(user.role, Boolean(user.is_admin), section)
}

/**
 * Get all sections accessible to a user (for top nav rendering).
 * 
 * @param {Object} user - User object { role, is_admin }
 * @returns {Array<string>} - List of accessible section keys
 */
export function getUserAccessibleSections(user) {
  if (!user || !user.role) return [SECTIONS.DASHBOARD]
  return getAccessibleSections(user.role, Boolean(user.is_admin))
}

/**
 * Check if section exists and is valid.
 * 
 * @param {string} section - Section path to validate
 * @returns {boolean} - true if section exists in SECTIONS config
 */
export function isSectionValid(section) {
  return Object.values(SECTIONS).includes(section)
}

/**
 * API route middleware to enforce role-based access.
 * 
 * Call from an API route handler to check authorization:
 *   if (!enforceAccess(req, res, 'dryer-operator', 'write')) return
 *   // proceed with request
 * 
 * @param {Object} req - Next.js API request (expects req.user set by prior auth middleware)
 * @param {Object} res - Next.js API response
 * @param {string} section - Required section (e.g., 'dryer-operator')
 * @param {string} accessMode - 'read' or 'write'
 * @returns {boolean} - true if access granted, false if 403 sent
 */
export function enforceAccess(req, res, section, accessMode = 'read') {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' })
    return false
  }
  
  if (!userHasAccess(req.user, section, accessMode)) {
    res.status(403).json({
      error: 'Forbidden',
      message: `You do not have ${accessMode} access to this section.`,
    })
    return false
  }
  
  return true
}

/**
 * Build a 403 response payload for a request to an inaccessible section.
 * 
 * @param {string} section - Section being accessed
 * @param {string} accessMode - 'read' or 'write'
 * @returns {Object} - Response payload
 */
export function forbiddenResponse(section, accessMode = 'read') {
  return {
    error: 'Forbidden',
    message: `You do not have ${accessMode} access to ${section}.`,
    section,
    accessMode,
  }
}

/**
 * Build an "access denied" page response.
 * Shown when user has no assigned role or no access to any section.
 * 
 * @param {Object} user - User object { name, role, is_admin }
 * @returns {Object} - Page metadata for rendering error screen
 */
export function accessDeniedPage(user) {
  const hasRole = user && user.role
  
  if (!hasRole) {
    return {
      title: 'No Access Assigned',
      message: 'Your account does not have a role assigned yet.',
      description: 'Please contact an administrator to set up your access.',
      status: 403,
    }
  }
  
  // User has a role but no sections
  const sections = getUserAccessibleSections(user)
  const hasSections = sections.length > 1 || sections[0] !== SECTIONS.DASHBOARD
  
  if (!hasSections) {
    return {
      title: 'No Sections Available',
      message: `Your role (${user.role}) does not have access to any sections yet.`,
      description: 'Please contact an administrator to request access.',
      status: 403,
    }
  }
  
  // Should not reach here if getUserAccessibleSections is working
  return {
    title: 'Access Denied',
    message: 'You do not have access to this section.',
    status: 403,
  }
}

/**
 * Map a user's current role to available sections for rendering or redirect logic.
 * Useful for progressive disclosure or role onboarding flows.
 * 
 * @param {Object} user - User object
 * @returns {Object} - { role, isAdmin, sections: [...], primarySection, ... }
 */
export function getUserAccessProfile(user) {
  if (!user) {
    return {
      role: null,
      isAdmin: false,
      sections: [SECTIONS.DASHBOARD],
      primarySection: SECTIONS.DASHBOARD,
      canAccessMultiple: false,
    }
  }
  
  const isAdmin = Boolean(user.is_admin)
  const sections = getUserAccessibleSections(user)
  const primarySection = sections.length > 1
    ? sections.find(s => s !== SECTIONS.DASHBOARD) || SECTIONS.DASHBOARD
    : SECTIONS.DASHBOARD
  
  return {
    role: user.role,
    isAdmin,
    sections,
    primarySection,
    canAccessMultiple: sections.length > 2,  // dashboard + multiple actual sections
  }
}
