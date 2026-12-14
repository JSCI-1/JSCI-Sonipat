/**
 * draftUtils.js — Shared draft system utilities
 * 
 * Reusable functions for per-row draft management across all operator sections.
 * Handles timestamps, operator tracking, edit history, and display formatting.
 */

/**
 * Create an empty draft row with standard structure.
 * Each section extends this with its own fields.
 * 
 * @param {Object} fields - Section-specific fields (e.g., { temp_inlet: '', batch_no: '' })
 * @returns {Object} Row with draft metadata
 */
export function emptyDraftRow(fields = {}) {
  return {
    ...fields,
    
    // Standard draft metadata (all sections)
    operator_name: '',           // who saved this row
    timestamp: '',               // display-only: "Original: HH:MM:SS am/pm"
    saved: false,                // has this row been saved to DB?
    
    // Timestamps per field: { fieldKey: ISO }
    __ts: {},
    
    // Edit history structures
    __hist: {},                  // per-field history object
    __events: [],                // array of change events { type, ts, field?, oldVal?, newVal? }
    
    // Cautions (range warnings) captured at save time
    __cautions: {},              // { fieldKey: 'high'|'low' }
    
    // Server state
    __last_saved_at: '',         // ISO timestamp of last DB save (for conflict detection)
  }
}

/**
 * Update a per-field timestamp map immutably.
 * 
 * Rules:
 *   - value changed to non-empty  → set this field's time to NOW (entry/update)
 *   - value unchanged             → keep the existing time (preserve original)
 *   - value cleared to empty       → remove this field's time
 * 
 * Returns the same object reference when nothing changes (cheap no-op).
 * 
 * @param {Object} tsMap - Current timestamp map (or undefined)
 * @param {string} key - Field key
 * @param {*} oldVal - Previous value
 * @param {*} newVal - New value
 * @returns {Object} Updated timestamp map (or same if no change)
 */
export function stampFieldTs(tsMap, key, oldVal, newVal) {
  const prev = tsMap || {}
  const oldStr = oldVal === undefined || oldVal === null ? '' : String(oldVal)
  const newStr = newVal === undefined || newVal === null ? '' : String(newVal)
  
  if (oldStr === newStr) return prev   // no value change → keep original time
  
  const next = { ...prev }
  if (newStr.trim() === '') {
    delete next[key]                   // emptied → no timestamp
  } else {
    next[key] = new Date().toISOString()
  }
  return next
}

/**
 * Format a timestamp string to IST 12-hour format.
 * Includes seconds for distinct rows saved in quick succession.
 * 
 * @param {string} isoString - ISO timestamp (e.g., "2025-01-15T14:30:45.123Z")
 * @returns {string} - "02:30:45 pm" format
 */
export function formatTimestamp(isoString) {
  if (!isoString) return ''
  try {
    return new Date(isoString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    })
  } catch {
    return ''
  }
}

/**
 * Stamp a timestamp for display: "Original: HH:MM:SS am/pm"
 * or "Original: ... / Edited: HH:MM:SS am/pm" if edited.
 * 
 * @param {string} originalTs - ISO timestamp of original save
 * @param {string} editedTs - ISO timestamp of latest edit (optional)
 * @returns {string} - Display string
 */
export function formatDisplayTimestamp(originalTs, editedTs) {
  const orig = formatTimestamp(originalTs)
  if (!orig) return ''
  if (!editedTs || editedTs === originalTs) {
    return `Original: ${orig}`
  }
  const edited = formatTimestamp(editedTs)
  return `Original: ${orig} / Edited: ${edited}`
}

/**
 * Check if a row has been modified since save.
 * Compares current values against stored __hist entries.
 * 
 * @param {Object} row - Current row state
 * @param {Set<string>} fieldKeys - Keys to check (e.g., ['temp_inlet', 'batch_no'])
 * @returns {boolean} - true if any field differs from its saved history
 */
export function rowHasChanges(row, fieldKeys) {
  if (!row || !row.__hist || typeof row.__hist !== 'object') return false
  
  for (const key of fieldKeys) {
    if (!key) continue
    const hist = row.__hist[key]
    if (!hist) continue
    
    // hist structure: { original: value, edits: [...] }
    // If edits exist, row has been changed
    if (Array.isArray(hist.edits) && hist.edits.length > 0) {
      return true
    }
  }
  return false
}

/**
 * Compute rolling average for range validation.
 * Finds the 4 most recent non-empty values before this row's position.
 * 
 * @param {Array<Object>} allRows - All rows from today + yesterday (combined timeline)
 * @param {number} currentRowIndex - Position of current row in the combined timeline
 * @param {string} fieldKey - Which field to compute average for
 * @returns {Object|null} - { avg, min, max } or null if < 4 prior values
 */
export function getRollingAverage(allRows, currentRowIndex, fieldKey) {
  if (!Array.isArray(allRows) || currentRowIndex < 0) return null
  
  // Collect up to 4 numeric values from rows immediately before current position
  const vals = []
  for (let i = currentRowIndex - 1; i >= 0 && vals.length < 4; i--) {
    const row = allRows[i]
    if (!row) continue
    const val = parseFloat(row[fieldKey])
    if (!isNaN(val)) vals.push(val)
  }
  
  if (vals.length < 4) return null
  
  const avg = vals.reduce((s, v) => s + v, 0) / vals.length
  return { avg, min: avg - 5, max: avg + 5 }
}

/**
 * Build a range warning cautions object from field checks.
 * 
 * @param {Object} rowWarnings - { fieldKey: 'high'|'low'|null } map
 * @returns {Object} - Cautions to store in __cautions
 */
export function buildCautions(rowWarnings) {
  const cautions = {}
  if (!rowWarnings || typeof rowWarnings !== 'object') return cautions
  
  Object.entries(rowWarnings).forEach(([key, warn]) => {
    if (warn) cautions[key] = warn
  })
  return cautions
}

/**
 * Merge edit history from a newer remote row into local values.
 * Preserves per-field timestamps and edit events, keeping most recent data.
 * 
 * @param {Object} remoteValues - Values from server (newer)
 * @param {Object} localValues - Local in-memory values
 * @returns {Object} - Merged values with preserved timestamps + history
 */
export function mergeEditHistory(remoteValues, localValues) {
  if (!remoteValues || typeof remoteValues !== 'object') return localValues
  if (!localValues || typeof localValues !== 'object') return remoteValues
  
  // Start with remote (newer) as base
  const merged = { ...remoteValues }
  
  // Preserve local __ts (per-field timestamps) if remote doesn't have them
  if (localValues.__ts && typeof localValues.__ts === 'object') {
    merged.__ts = { ...remoteValues.__ts, ...localValues.__ts }
  }
  
  // Merge history events: combine both arrays, sort by timestamp
  const remoteEvents = Array.isArray(remoteValues.__events) ? remoteValues.__events : []
  const localEvents = Array.isArray(localValues.__events) ? localValues.__events : []
  merged.__events = [...remoteEvents, ...localEvents].sort((a, b) => {
    const aTs = a.ts || ''
    const bTs = b.ts || ''
    return aTs.localeCompare(bTs)
  })
  
  return merged
}

/**
 * Check if a row is empty enough to be populated from another operator's saved data.
 * 
 * @param {Object} row - Row to check
 * @param {Set<string>} skipKeys - Metadata keys to ignore (e.g., 'timestamp', 'saved')
 * @returns {boolean} - true if all data fields are empty
 */
export function rowIsEmpty(row, skipKeys = new Set()) {
  if (!row || typeof row !== 'object') return true
  
  const defaultSkip = new Set([
    'timestamp', 'saved', '__ts', '__hist', '__events', '__cautions',
    'operator_name', '__last_saved_at',
  ])
  const keysToSkip = new Set([...defaultSkip, ...skipKeys])
  
  return Object.keys(row).every(key => {
    if (keysToSkip.has(key)) return true
    const val = row[key]
    return val === '' || val === null || val === undefined
  })
}

/**
 * Convert a numeric value to null for Postgres numeric columns.
 * Empty strings cannot be inserted into numeric columns; must be null.
 * 
 * @param {*} val - Value to convert
 * @returns {number|null} - Parsed number or null
 */
export function numOrNull(val) {
  if (val === null || val === undefined) return null
  const s = String(val).trim()
  if (s === '') return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/**
 * Compose a payload for Supabase upsert (save to draft table).
 * Handles row keying, metadata, and history structures.
 * 
 * @param {Object} options
 *   - section: 'dryer'|'thermopack'|'batch'|'slurry'
 *   - date: 'YYYY-MM-DD'
 *   - rowKey: hour|batch_no|etc (depends on section)
 *   - row: row object to save
 *   - operator: operator name
 *   - nowIso: current ISO timestamp (for consistency)
 * @returns {Object} - Payload ready for upsert
 */
export function buildDraftPayload({
  section = '',
  date = '',
  rowKey = '',
  row = {},
  operator = '',
  nowIso = new Date().toISOString(),
}) {
  const { timestamp: _ts, saved: _sv, ...fields } = row
  
  // Build cautions if warnings were captured at save time
  const cautions = buildCautions(row.__cautions)
  
  // Preserve history structures
  const values = {
    ...fields,
    operator_name: row.operator_name || operator,
    timestamp: row.timestamp || formatDisplayTimestamp(nowIso),
    __ts: row.__ts || {},
    __hist: row.__hist || {},
    __events: row.__events && Array.isArray(row.__events) ? row.__events : [],
    ...(Object.keys(cautions).length ? { __cautions: cautions } : {}),
  }
  
  return {
    section,
    log_date: date,
    row_key: String(rowKey),
    values,
    operator,
    last_saved_at: nowIso,
    created_at: row.__created_at || nowIso,
  }
}

/**
 * Extract only the data fields from a row (remove metadata).
 * Useful for display or external export.
 * 
 * @param {Object} row - Row with metadata
 * @returns {Object} - Row without __ts, __hist, __events, etc.
 */
export function getRowDataFields(row) {
  if (!row || typeof row !== 'object') return {}
  
  const metaKeys = new Set([
    '__ts', '__hist', '__events', '__cautions', '__last_saved_at',
    'timestamp', 'saved', 'operator_name',
  ])
  
  return Object.entries(row).reduce((acc, [key, val]) => {
    if (!metaKeys.has(key)) acc[key] = val
    return acc
  }, {})
}
