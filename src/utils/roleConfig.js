/**
 * roleConfig.js — Centralized role and access control configuration
 * 
 * Single source of truth for:
 * - Role definitions and display names
 * - Section access rules
 * - Display metadata (labels, icons, descriptions)
 * 
 * Changing role names or access rules requires ONLY modifications to this file.
 */

// ============================================================
// ROLE DEFINITIONS
// ============================================================

export const ROLES = {
  // Chemists / QC
  CHEMIST: 'chemist',
  
  // Operators
  DRYER_OPERATOR: 'dryer_operator',
  SLURRY_OPERATOR: 'slurry_operator',      // Maps to "Beed Mill Operator" on roles sheet
  BATCH_OPERATOR: 'batch_operator',
  THERMOPACK_OPERATOR: 'thermopack_operator',
  
  // Supervisors / Management
  PRODUCTION_MANAGER: 'production_manager',
  SHIFT_INCHARGE: 'shift_incharge',
  PACKING_INCHARGE: 'packing_incharge',
  
  // Maintenance (currently no dedicated pages)
  MECHANICAL: 'mechanical',
  ELECTRICAL: 'electrical',
  
  // Admin (super-user)
  ADMIN: 'admin',
}

// ============================================================
// SECTION / PAGE DEFINITIONS
// ============================================================

export const SECTIONS = {
  DASHBOARD: 'dashboard',
  DRYER_OPERATOR: 'dryer-operator',
  QUALITY_CONTROL: 'quality-control',
  BATCH_OPERATOR: 'batch-operator',
  SLURRY_OPERATOR: 'slurry-operator',
  THERMOPACK_OPERATOR: 'thermopack-operator',
  STORE: 'store',
}

// ============================================================
// ROLE → SECTIONS ACCESS MATRIX
// ============================================================

/**
 * Defines which sections each role can access and in what mode.
 * 
 * accessType:
 *   'full'     → read + write to that section
 *   'readonly' → read-only (no save buttons)
 *   'admin'    → full access (admin override)
 */
export const ROLE_ACCESS_MATRIX = {
  [ROLES.CHEMIST]: {
    [SECTIONS.DASHBOARD]: 'full',
    [SECTIONS.QUALITY_CONTROL]: 'full',
  },
  
  [ROLES.DRYER_OPERATOR]: {
    [SECTIONS.DASHBOARD]: 'full',
    [SECTIONS.DRYER_OPERATOR]: 'full',
  },
  
  [ROLES.SLURRY_OPERATOR]: {
    [SECTIONS.DASHBOARD]: 'full',
    [SECTIONS.SLURRY_OPERATOR]: 'full',
  },
  
  [ROLES.BATCH_OPERATOR]: {
    [SECTIONS.DASHBOARD]: 'full',
    [SECTIONS.BATCH_OPERATOR]: 'full',
  },
  
  [ROLES.THERMOPACK_OPERATOR]: {
    [SECTIONS.DASHBOARD]: 'full',
    [SECTIONS.THERMOPACK_OPERATOR]: 'full',
  },
  
  [ROLES.SHIFT_INCHARGE]: {
    [SECTIONS.DASHBOARD]: 'full',
    [SECTIONS.BATCH_OPERATOR]: 'full',           // own section: full write
    [SECTIONS.SLURRY_OPERATOR]: 'readonly',      // other production: readonly
    [SECTIONS.THERMOPACK_OPERATOR]: 'readonly',
  },
  
  [ROLES.PACKING_INCHARGE]: {
    [SECTIONS.DASHBOARD]: 'full',
    [SECTIONS.BATCH_OPERATOR]: 'full',           // own section: full write
    [SECTIONS.SLURRY_OPERATOR]: 'readonly',      // other production: readonly
    [SECTIONS.THERMOPACK_OPERATOR]: 'readonly',
  },
  
  [ROLES.PRODUCTION_MANAGER]: {
    [SECTIONS.DASHBOARD]: 'full',
    [SECTIONS.BATCH_OPERATOR]: 'readonly',       // production oversight: all readonly
    [SECTIONS.SLURRY_OPERATOR]: 'readonly',
    [SECTIONS.THERMOPACK_OPERATOR]: 'readonly',
  },
  
  [ROLES.MECHANICAL]: {
    [SECTIONS.DASHBOARD]: 'full',
    // No dedicated pages yet; see "No access assigned" screen
  },
  
  [ROLES.ELECTRICAL]: {
    [SECTIONS.DASHBOARD]: 'full',
    // No dedicated pages yet; see "No access assigned" screen
  },
  
  [ROLES.ADMIN]: {
    // Admin sees everything with full write access
    [SECTIONS.DASHBOARD]: 'full',
    [SECTIONS.QUALITY_CONTROL]: 'full',
    [SECTIONS.DRYER_OPERATOR]: 'full',
    [SECTIONS.BATCH_OPERATOR]: 'full',
    [SECTIONS.SLURRY_OPERATOR]: 'full',
    [SECTIONS.THERMOPACK_OPERATOR]: 'full',
    [SECTIONS.STORE]: 'full',
  },
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * Check if a user has access to a section.
 * 
 * @param {string} userRole - User's role (e.g., 'dryer_operator')
 * @param {boolean} isAdmin - Is this user an admin?
 * @param {string} section - Section to check (e.g., 'dryer-operator')
 * @returns {string|null} - 'full', 'readonly', 'admin', or null (no access)
 */
export function getAccessType(userRole, isAdmin, section) {
  if (isAdmin) return 'admin'
  
  const roleAccess = ROLE_ACCESS_MATRIX[userRole]
  if (!roleAccess) return null
  
  return roleAccess[section] || null
}

/**
 * Check if user can WRITE to a section (not just read).
 * 
 * @param {string} userRole - User's role
 * @param {boolean} isAdmin - Is this user an admin?
 * @param {string} section - Section to check
 * @returns {boolean} - true if 'full' or 'admin' access
 */
export function canWrite(userRole, isAdmin, section) {
  const access = getAccessType(userRole, isAdmin, section)
  return access === 'full' || access === 'admin'
}

/**
 * Check if user can READ a section.
 * 
 * @param {string} userRole - User's role
 * @param {boolean} isAdmin - Is this user an admin?
 * @param {string} section - Section to check
 * @returns {boolean} - true if any access level
 */
export function canRead(userRole, isAdmin, section) {
  const access = getAccessType(userRole, isAdmin, section)
  return access !== null
}

/**
 * Get all sections a user can access (for rendering top nav tabs).
 * 
 * @param {string} userRole - User's role
 * @param {boolean} isAdmin - Is this user an admin?
 * @returns {Array<string>} - List of accessible section keys
 */
export function getAccessibleSections(userRole, isAdmin) {
  if (isAdmin) {
    return Object.values(SECTIONS)
  }
  
  const roleAccess = ROLE_ACCESS_MATRIX[userRole]
  if (!roleAccess) return [SECTIONS.DASHBOARD]
  
  return Object.keys(roleAccess)
}

/**
 * Convenience wrapper: get all sections a user can access, taking user object.
 * 
 * @param {Object} user - User object { role, is_admin }
 * @returns {Array<string>} - List of accessible section keys
 */
export function getUserAccessibleSections(user) {
  if (!user || !user.role) return [SECTIONS.DASHBOARD]
  return getAccessibleSections(user.role, Boolean(user.is_admin))
}

/**
 * Get display label for a role.
 * 
 * @param {string} role - Role key (e.g., 'dryer_operator')
 * @returns {string} - Human-readable label
 */
export function getRoleLabel(role) {
  const labels = {
    [ROLES.CHEMIST]: 'Chemist',
    [ROLES.DRYER_OPERATOR]: 'Dryer Operator',
    [ROLES.SLURRY_OPERATOR]: 'Slurry Operator (Beed Mill)',
    [ROLES.BATCH_OPERATOR]: 'Batch Operator',
    [ROLES.THERMOPACK_OPERATOR]: 'Thermopack Operator',
    [ROLES.SHIFT_INCHARGE]: 'Shift Incharge',
    [ROLES.PACKING_INCHARGE]: 'Packing Incharge',
    [ROLES.PRODUCTION_MANAGER]: 'Production Manager',
    [ROLES.MECHANICAL]: 'Mechanical',
    [ROLES.ELECTRICAL]: 'Electrical',
    [ROLES.ADMIN]: 'Admin',
  }
  return labels[role] || role.replace(/_/g, ' ').toUpperCase()
}

/**
 * Get display label for a section.
 * 
 * @param {string} section - Section key (e.g., 'dryer-operator')
 * @returns {string} - Human-readable label
 */
export function getSectionLabel(section) {
  const labels = {
    [SECTIONS.DASHBOARD]: 'Dashboard',
    [SECTIONS.DRYER_OPERATOR]: 'Dryer Operator',
    [SECTIONS.QUALITY_CONTROL]: 'Quality Control',
    [SECTIONS.BATCH_OPERATOR]: 'Batch Operator',
    [SECTIONS.SLURRY_OPERATOR]: 'Slurry Operator',
    [SECTIONS.THERMOPACK_OPERATOR]: 'Thermopack Operator',
    [SECTIONS.STORE]: 'Store',
  }
  return labels[section] || section.replace(/-/g, ' ').toUpperCase()
}

/**
 * Map designation text from the roles sheet to app roles.
 * Used during user registration/import to auto-assign roles.
 * 
 * @param {string} designation - Designation from roles sheet
 * @param {string} department - Department from roles sheet
 * @returns {string} - Corresponding app role
 */
export function mapDesignationToRole(designation, department) {
  const desig = (designation || '').toUpperCase().trim()
  const dept = (department || '').toUpperCase().trim()
  
  // Chemists
  if (desig.includes('CHEMIST') || desig.includes('QC')) {
    return ROLES.CHEMIST
  }
  
  // Dryer operators
  if (dept === 'DRYER' && desig === 'OPERATOR') {
    return ROLES.DRYER_OPERATOR
  }
  
  // Thermopack operators
  if (dept === 'THERMOPACK' && desig === 'OPERATOR') {
    return ROLES.THERMOPACK_OPERATOR
  }
  
  // Slurry / Beed Mill
  if (desig.includes('BEED MILL OPERATOR')) {
    return ROLES.SLURRY_OPERATOR
  }
  
  // Production management
  if (desig.includes('PRODUCTION MANAGER')) {
    return ROLES.PRODUCTION_MANAGER
  }
  
  if (desig.includes('SHIFT INCHARGE')) {
    return ROLES.SHIFT_INCHARGE
  }
  
  if (desig.includes('PACKING INCHARGE')) {
    return ROLES.PACKING_INCHARGE
  }
  
  // Mechanical
  if (dept === 'MECHANICAL') {
    return ROLES.MECHANICAL
  }
  
  // Electrical
  if (dept === 'ELECTRICAL') {
    return ROLES.ELECTRICAL
  }
  
  // Production-related (Grinding Mill, Batch, Packing roles)
  if (dept === 'PRODUCTION' || desig.includes('OPERATOR') || desig.includes('INCHARGE')) {
    return ROLES.BATCH_OPERATOR
  }
  
  // Default fallback
  return ROLES.BATCH_OPERATOR
}
