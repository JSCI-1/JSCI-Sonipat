/**
 * useDraftRowSave.js — Reusable hook for per-row draft saves
 * 
 * Encapsulates the logic for:
 * - Saving a single row to a draft table
 * - Handling timestamps and edit history
 * - Managing operator tracking
 * - Cross-operator sync and merge
 * 
 * Usage:
 *   const { saveRow, saving, error } = useDraftRowSave({
 *     tableName: 'dryer_hourly_draft',
 *     dryerType: 'Dryer-1',
 *     logDate: '2025-01-15',
 *     userName: 'Sunil Rajak',
 *   })
 *   
 *   await saveRow(rowIndex, row)
 */

import { useState, useCallback } from 'react'
import { supabase, supabaseReady } from '@/supabaseClient'
import {
  formatDisplayTimestamp,
  mergeEditHistory,
  buildDraftPayload,
} from '@/utils/draftUtils'

/**
 * Hook for per-row draft saves with edit history tracking.
 * 
 * @param {Object} options
 *   - tableName: Supabase table (e.g., 'dryer_hourly_draft')
 *   - section: Section identifier for the payload (e.g., 'dryer')
 *   - dryerType: (optional) Dryer unit identifier if Dryer section
 *   - logDate: Date in YYYY-MM-DD format
 *   - userName: Current operator's name
 *   - matchFields: Object specifying the unique key fields for upsert
 *                  (e.g., { dryer_type, log_date, hour, shift })
 * 
 * @returns {Object}
 *   - saveRow(rowIndex, row, rowKey): async function to save a row
 *   - saving: { [rowIndex]: true|false } map of which rows are saving
 *   - errors: { [rowIndex]: errorMessage } map of errors per row
 *   - clearError(rowIndex): function to dismiss an error
 */
export function useDraftRowSave({
  tableName = '',
  section = '',
  logDate = '',
  userName = '',
  matchFields = {},
} = {}) {
  const [saving, setSaving] = useState({})
  const [errors, setErrors] = useState({})

  const clearError = useCallback((rowIndex) => {
    setErrors((prev) => {
      const next = { ...prev }
      delete next[rowIndex]
      return next
    })
  }, [])

  const saveRow = useCallback(
    async (rowIndex, row, rowKey) => {
      // Validation
      if (!supabaseReady || !supabase) {
        const msg = 'Supabase not configured.'
        setErrors((prev) => ({ ...prev, [rowIndex]: msg }))
        return false
      }

      if (!tableName || !logDate) {
        const msg = 'Missing table name or date.'
        setErrors((prev) => ({ ...prev, [rowIndex]: msg }))
        return false
      }

      if (!row || typeof row !== 'object') {
        const msg = 'Invalid row data.'
        setErrors((prev) => ({ ...prev, [rowIndex]: msg }))
        return false
      }

      setSaving((prev) => ({ ...prev, [rowIndex]: true }))
      clearError(rowIndex)

      try {
        // Read current row to merge history (conflict detection)
        let mergedValues = row.__ts ? { ...row } : row
        try {
          const readRes = await supabase
            .from(tableName)
            .select('values')
            .match(matchFields)
            .maybeSingle()

          if (readRes && !readRes.error && readRes.data && readRes.data.values) {
            mergedValues = mergeEditHistory(readRes.data.values, row)
          }
        } catch {
          // Transient read failure — proceed with local values
        }

        // Build the payload
        const nowIso = new Date().toISOString()
        const payload = {
          ...matchFields,
          values: mergedValues,
          operator: userName,
          operator_name: row.operator_name || userName,
          last_saved_at: nowIso,
        }

        // Upsert to Supabase
        const { error: err } = await supabase
          .from(tableName)
          .upsert([payload], { onConflict: Object.keys(matchFields).join(',') })

        if (err) {
          throw err
        }

        // Success
        setSaving((prev) => {
          const next = { ...prev }
          delete next[rowIndex]
          return next
        })

        return true
      } catch (err) {
        const msg =
          (err && err.message) ||
          (typeof err === 'string' ? err : 'Save failed. Please check your connection and try again.')

        setErrors((prev) => ({ ...prev, [rowIndex]: msg }))

        setSaving((prev) => {
          const next = { ...prev }
          delete next[rowIndex]
          return next
        })

        return false
      }
    },
    [tableName, logDate, userName, matchFields, clearError]
  )

  return {
    saveRow,
    saving,
    errors,
    clearError,
  }
}

/**
 * Hook for loading and syncing draft rows across operators.
 * 
 * @param {Object} options
 *   - tableName: Supabase table
 *   - filterFields: Object with filter conditions (e.g., { dryer_type: 'Dryer-1', log_date: '2025-01-15' })
 *   - rowKey: The field name used as the row key (e.g., 'hour')
 * 
 * @returns {Object}
 *   - rows: { [rowKey]: { values, operator, saved_at } } map of saved rows
 *   - loading: boolean
 *   - error: error message if any
 *   - refresh(): async function to reload rows
 */
export function useDraftRowsLoad({
  tableName = '',
  filterFields = {},
  rowKey = 'hour',
  expiryHours = 36,
} = {}) {
  const [rows, setRows] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!supabaseReady || !supabase) return

    setLoading(true)
    setError('')

    try {
      const cutoff = new Date(Date.now() - expiryHours * 60 * 60 * 1000).toISOString()

      const query = supabase
        .from(tableName)
        .select(`${rowKey}, values, operator, operator_name, last_saved_at`)
        .gt('last_saved_at', cutoff)
        .order('last_saved_at', { ascending: true })

      // Apply filters
      Object.entries(filterFields).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          query.eq(key, val)
        }
      })

      const { data, error: err } = await query

      if (err) throw err

      // Index by row key
      const byKey = {}
      ;(data || []).forEach((r) => {
        if (r && r[rowKey]) {
          byKey[r[rowKey]] = r
        }
      })

      setRows(byKey)
    } catch (err) {
      const msg = (err && err.message) || 'Failed to load rows.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }, [tableName, filterFields, rowKey, expiryHours])

  return {
    rows,
    loading,
    error,
    refresh,
  }
}
