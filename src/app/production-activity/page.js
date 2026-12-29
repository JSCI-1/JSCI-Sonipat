'use client'

import { useEffect, useState, useCallback } from 'react'
import Header from '@/components/Header'
import BackToAdminWrapper from '@/components/BackToAdminWrapper'
import { supabase, supabaseReady } from '@/lib/supabaseClient'
import { useAuth } from '@/utils/useAuth'
import './page.css'

// ─── Constants ────────────────────────────────────────────────────────────────

const WINDOW_MS = 36 * 60 * 60 * 1000 // 36 hours in ms

const SECTION_COLORS = {
  'Dryer Operator':      '#2563eb',
  'Quality Control':     '#7c3aed',
  'Batch Operator':      '#059669',
  'Slurry Operator':     '#d97706',
  'Thermopack Operator': '#dc2626',
  'Store':               '#6b7280',
}

// Keys to skip when extracting fields from JSONB objects
const SKIP_KEYS = new Set([
  '__ts', 'id', 'expanded', 'tsMap', 'savedValues', 'formulaInputs',
  'formulaInputsByMaterial', 'valuesByDryer', 'uplValuesByGrade',
  'sieveLogByGrade', 'moistureLogByGrade',
])

// ─── Helpers ──────────────────────────────────────────────────────────────────

function humanizeKey(key) {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim()
}

function isEmpty(v) {
  if (v === null || v === undefined || v === false || v === '') return true
  if (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0) return true
  return false
}

/**
 * Flatten any JSONB object into [{key, label, value}], max depth 3.
 */
function extractFields(obj, prefix = '', depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 3) return []
  const results = []
  for (const [k, v] of Object.entries(obj)) {
    if (SKIP_KEYS.has(k)) continue
    const fullKey = prefix ? `${prefix}.${k}` : k
    if (isEmpty(v)) continue
    if (Array.isArray(v)) {
      results.push({ key: fullKey, label: humanizeKey(k), value: `${v.length} entries` })
    } else if (typeof v === 'object' && depth < 3) {
      results.push(...extractFields(v, fullKey, depth + 1))
    } else {
      results.push({ key: fullKey, label: humanizeKey(k), value: String(v) })
    }
  }
  return results
}

function formatIST(dateInput) {
  if (!dateInput) return ''
  try {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
    if (isNaN(d.getTime())) return ''
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d)
  } catch {
    return ''
  }
}

function timeAgo(dateInput) {
  if (!dateInput) return ''
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
  if (isNaN(d.getTime())) return ''
  const diff = Date.now() - d.getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  return `${Math.floor(hrs / 24)} day ago`
}

function isWithin36h(dateInput) {
  if (!dateInput) return false
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
  if (isNaN(d.getTime())) return false
  return Date.now() - d.getTime() < WINDOW_MS
}

// ─── Normalize functions per table ────────────────────────────────────────────

function normalizeDryerHourlyDraft(row) {
  const updatedAt = new Date(row.updated_at || row.created_at)
  return {
    id: `dryer_hourly_draft_${row.id}`,
    section: 'Dryer Operator',
    subsection: row.dryer_type === 'new' ? 'New Dryer' : 'Old Dryer',
    operator: row.operator || '',
    date: row.log_date || '',
    time: formatIST(updatedAt),
    batchNo: '',
    product: '',
    status: 'in-progress',
    fields: extractFields(row.values || {}),
    updatedAt,
    rawUpdatedAt: row.updated_at || row.created_at || '',
    // dedup key
    _dryerType: row.dryer_type,
    _logDate: row.log_date,
  }
}

function normalizeDryerLogs(row) {
  const updatedAt = new Date(row.updated_at || row.created_at)
  const fields = []
  if (row.fine_powder_bags != null)
    fields.push({ key: 'fine_powder_bags', label: 'Fine Powder Bags', value: String(row.fine_powder_bags) })
  if (row.packed_production_bags != null)
    fields.push({ key: 'packed_production_bags', label: 'Packed Production Bags', value: String(row.packed_production_bags) })
  if (row.bags_per_hr_total != null)
    fields.push({ key: 'bags_per_hr_total', label: 'Bags / Hr Total', value: String(row.bags_per_hr_total) })
  if (row.kg_per_hr_total != null)
    fields.push({ key: 'kg_per_hr_total', label: 'Kg / Hr Total', value: String(row.kg_per_hr_total) })
  if (Array.isArray(row.log_rows))
    fields.push({ key: 'log_rows_count', label: 'Log Rows', value: String(row.log_rows.length) })
  if (row.incharge)
    fields.push({ key: 'incharge', label: 'Incharge', value: row.incharge })
  if (row.shift)
    fields.push({ key: 'shift', label: 'Shift', value: row.shift })
  return {
    id: `dryer_logs_${row.id}`,
    section: 'Dryer Operator',
    subsection: row.dryer_type === 'new' ? 'New Dryer' : 'Old Dryer',
    operator: row.operator || '',
    date: row.log_date || '',
    time: formatIST(updatedAt),
    batchNo: '',
    product: '',
    status: 'saved',
    fields,
    updatedAt,
    rawUpdatedAt: row.updated_at || row.created_at || '',
    _dryerType: row.dryer_type,
    _logDate: row.log_date,
  }
}

function normalizeRmIpSharedDraft(row) {
  const updatedAt = new Date(row.updated_at || row.created_at)
  const payload = row.payload || {}
  const isRm = row.tab === 'rm'

  let fields = []
  // Identity fields from payload
  const identityKeys = ['date', 'batchNo', 'testedBy', 'supplierName', 'invoiceNo', 'time', 'brand']
  for (const k of identityKeys) {
    if (!isEmpty(payload[k])) {
      fields.push({ key: k, label: humanizeKey(k), value: String(payload[k]) })
    }
  }

  if (isRm) {
    const selected = payload.selected
    const valuesByMaterial = payload.valuesByMaterial || {}
    const materialValues = selected ? (valuesByMaterial[selected] || {}) : {}
    fields.push(...extractFields(materialValues))
  } else {
    fields.push(...extractFields(payload.values || {}))
  }

  const subsection = isRm ? 'Raw Material' : 'In-Process'
  const materialId = isRm ? (payload.selected || payload.material || '') : ''
  return {
    id: `rm_ip_shared_draft_${row.id}`,
    section: 'Quality Control',
    subsection,
    operator: row.updated_by || '',
    date: row.log_date || payload.date || '',
    time: formatIST(updatedAt),
    batchNo: row.batch_no || payload.batchNo || '',
    product: materialId,
    status: row.finalized ? 'saved' : 'in-progress',
    fields,
    updatedAt,
    rawUpdatedAt: row.updated_at || row.created_at || '',
    _tab: row.tab,
    // Key must exactly match normalizeQcRecord's _dedupKey
    _dedupKey: `${row.tab}_${row.log_date || payload.date || ''}_${row.batch_no || payload.batchNo || ''}_${materialId}`,
  }
}

function normalizeFgSharedDraft(row) {
  const updatedAt = new Date(row.updated_at || row.created_at)
  const payload = row.payload || {}

  const fields = []
  const topKeys = ['testedBy', 'batchNo', 'date', 'dryer', 'grade', 'product']
  for (const k of topKeys) {
    const v = payload[k] ?? row[k]
    if (!isEmpty(v)) fields.push({ key: k, label: humanizeKey(k), value: String(v) })
  }
  // Remaining payload fields
  for (const [k, v] of Object.entries(payload)) {
    if (topKeys.includes(k) || SKIP_KEYS.has(k) || isEmpty(v)) continue
    if (typeof v === 'object' && !Array.isArray(v)) {
      fields.push(...extractFields(v, k, 1))
    } else {
      fields.push({ key: k, label: humanizeKey(k), value: String(v) })
    }
  }

  return {
    id: `fg_shared_draft_${row.id}`,
    section: 'Quality Control',
    subsection: 'Finished Goods',
    operator: row.updated_by || '',
    date: row.log_date || payload.date || '',
    time: formatIST(updatedAt),
    batchNo: row.batch_no || payload.batchNo || '',
    product: row.product || payload.product || '',
    status: row.finalized ? 'saved' : 'in-progress',
    fields,
    updatedAt,
    rawUpdatedAt: row.updated_at || row.created_at || '',
    _tab: 'fg',
    _dedupKey: `fg_${row.log_date || ''}_${row.batch_no || payload.batchNo || ''}_${row.product || payload.product || ''}`,
  }
}

function normalizeQcRecord(row) {
  const updatedAt = new Date(row.updated_at || row.created_at)
  const subsectionMap = { rm: 'Raw Material', ip: 'In-Process', fg: 'Finished Goods' }
  const vals = row.values || {}
  // material field may be stored under different keys depending on when saved
  const material = vals.material || vals.selected || vals.product || ''
  const batchNo  = vals.batchNo || vals.batch_no || ''
  const date     = vals.date || vals.log_date || ''
  return {
    id: `quality_control_records_${row.id}`,
    section: 'Quality Control',
    subsection: subsectionMap[row.tab] || row.tab || '',
    operator: vals.testedBy || vals.tested_by || vals.operatorName || '',
    date,
    time: formatIST(updatedAt),
    batchNo,
    product: material,
    status: 'saved',
    fields: extractFields(vals),
    updatedAt,
    rawUpdatedAt: row.updated_at || row.created_at || '',
    _tab: row.tab,
    _dedupKey: `${row.tab}_${date}_${batchNo}_${material}`,
  }
}

function normalizeQcLiveDraft(row) {
  const updatedAt = new Date(row.updated_at || row.saved_at || row.created_at)
  const subsectionMap = { rm: 'Raw Material', ip: 'In-Process', fg: 'Finished Goods' }
  return {
    id: `qc_live_draft_${row.id}`,
    section: 'Quality Control',
    subsection: subsectionMap[row.tab] || row.tab || '',
    operator: '',
    date: row.date || '',
    time: formatIST(updatedAt),
    batchNo: row.batch_no || '',
    product: row.material || row.product || '',
    status: 'in-progress',
    fields: extractFields(row.values || {}),
    updatedAt,
    rawUpdatedAt: row.updated_at || row.saved_at || '',
  }
}

function normalizeQcDraft(row) {
  const updatedAt = new Date(row.updated_at || row.created_at)
  const vals = row.values || {}
  return {
    id: `quality_control_draft_${row.id}`,
    section: 'Quality Control',
    subsection: vals.section || row.section || '',
    operator: row.operator_name || row.operator_id || '',
    date: row.log_date || '',
    time: formatIST(updatedAt),
    batchNo: vals.batchNo || vals.batch_no || '',
    product: vals.material || vals.product || '',
    status: 'in-progress',
    fields: extractFields(vals),
    updatedAt,
    rawUpdatedAt: row.updated_at || row.created_at || '',
  }
}

function normalizeOperatorDraft(row, section) {
  const updatedAt = new Date(row.updated_at || row.created_at)
  const vals = row.values || {}
  return {
    id: `${section.toLowerCase().replace(/ /g, '_')}_draft_${row.id}`,
    section,
    subsection: row.section || '',
    operator: row.operator_name || row.operator_id || '',
    date: row.log_date || '',
    time: formatIST(updatedAt),
    batchNo: row.batch_id || vals.batchNo || '',
    product: vals.product || vals.material || '',
    status: 'in-progress',
    fields: extractFields(vals),
    updatedAt,
    rawUpdatedAt: row.updated_at || row.created_at || '',
  }
}

function normalizeOperatorRecord(row, section) {
  const updatedAt = new Date(row.created_at)
  const vals = row.values || {}
  return {
    id: `${section.toLowerCase().replace(/ /g, '_')}_record_${row.id}`,
    section,
    subsection: vals.section || '',
    operator: row.created_by || vals.operatorName || '',
    date: row.record_date || '',
    time: formatIST(updatedAt),
    batchNo: vals.batchNo || vals.batch_id || '',
    product: vals.product || vals.material || '',
    status: 'saved',
    fields: extractFields(vals),
    updatedAt,
    rawUpdatedAt: row.created_at || '',
  }
}

function normalizeStoresDraft(row) {
  const updatedAt = new Date(row.updated_at || row.created_at)
  const vals = row.values || {}
  return {
    id: `stores_draft_${row.id}`,
    section: 'Store',
    subsection: row.section || '',
    operator: row.operator_name || row.operator_id || '',
    date: row.log_date || '',
    time: formatIST(updatedAt),
    batchNo: vals.batchNo || '',
    product: vals.material || vals.product || '',
    status: 'in-progress',
    fields: extractFields(vals),
    updatedAt,
    rawUpdatedAt: row.updated_at || row.created_at || '',
  }
}

// ─── Deduplication ────────────────────────────────────────────────────────────
// Rule: for any (tab, date, batchNo, material) identity, keep only ONE entry.
// Priority (highest wins): quality_control_records > shared_draft > live_draft
// For dryer: dryer_logs wins over dryer_hourly_draft for the same (type, date).

function deduplicate(activities) {
  // 1. Group by dedup key
  const byKey = new Map() // dedupKey → best activity

  // Priority score: lower = preferred (kept over higher score)
  function priority(a) {
    if (a.id.startsWith('quality_control_records_')) return 0  // authoritative saved
    if (a.id.startsWith('dryer_logs_'))               return 0  // authoritative dryer saved
    if (a.id.startsWith('rm_ip_shared_draft_'))       return 1
    if (a.id.startsWith('fg_shared_draft_'))           return 1
    if (a.id.startsWith('qc_live_draft_'))             return 2
    if (a.id.startsWith('quality_control_draft_'))     return 2
    return 3
  }

  for (const a of activities) {
    const key = a._dedupKey
    if (!key) continue  // no dedup key — keep as-is (handled below)
    const existing = byKey.get(key)
    if (!existing || priority(a) < priority(existing)) {
      byKey.set(key, a)
    }
  }

  // 2. For dryer, keep the best per (type, date)
  const dryerKeys = new Map()
  for (const a of activities) {
    if (!a._dryerType || !a._logDate) continue
    const dk = `${a._dryerType}_${a._logDate}`
    const existing = dryerKeys.get(dk)
    if (!existing || priority(a) < priority(existing)) {
      dryerKeys.set(dk, a)
    }
  }

  // 3. Build final list: take best-per-dedupKey + non-QC activities without dedupKey
  const result = []
  const seen = new Set()

  // Add deduplicated QC entries
  for (const a of byKey.values()) {
    seen.add(a.id)
    result.push(a)
  }

  // Add deduplicated dryer entries
  for (const a of dryerKeys.values()) {
    if (!seen.has(a.id)) {
      seen.add(a.id)
      result.push(a)
    }
  }

  // Add everything else (operator drafts/records with no dedupKey and no dryer key)
  for (const a of activities) {
    if (!seen.has(a.id) && !a._dedupKey && !a._dryerType) {
      seen.add(a.id)
      result.push(a)
    }
  }

  return result
}

// ─── Fetch all tables ─────────────────────────────────────────────────────────

async function fetchAllActivities() {
  if (!supabase) return []

  const cutoff = new Date(Date.now() - WINDOW_MS).toISOString()

  const fetches = [
    // dryer_hourly_draft
    supabase.from('dryer_hourly_draft').select('*').gte('updated_at', cutoff),
    // dryer_logs
    supabase.from('dryer_logs').select('*').gte('updated_at', cutoff),
    // rm_ip_shared_draft
    supabase.from('rm_ip_shared_draft').select('*').gte('updated_at', cutoff),
    // fg_shared_draft
    supabase.from('fg_shared_draft').select('*').gte('updated_at', cutoff),
    // quality_control_records
    supabase.from('quality_control_records').select('*').gte('updated_at', cutoff),
    // qc_live_draft
    supabase.from('qc_live_draft').select('*').gte('updated_at', cutoff),
    // quality_control_draft
    supabase.from('quality_control_draft').select('*').gte('updated_at', cutoff),
    // batch_operator_draft
    supabase.from('batch_operator_draft').select('*').gte('updated_at', cutoff),
    // batch_records
    supabase.from('batch_records').select('*').gte('created_at', cutoff),
    // slurry_operator_draft
    supabase.from('slurry_operator_draft').select('*').gte('updated_at', cutoff),
    // slurry_records
    supabase.from('slurry_records').select('*').gte('created_at', cutoff),
    // thermopack_operator_draft
    supabase.from('thermopack_operator_draft').select('*').gte('updated_at', cutoff),
    // thermopack_records
    supabase.from('thermopack_records').select('*').gte('created_at', cutoff),
    // stores_draft
    supabase.from('stores_draft').select('*').gte('updated_at', cutoff),
  ]

  const results = await Promise.allSettled(fetches)

  const [
    r_dryerDraft,
    r_dryerLogs,
    r_rmIpDraft,
    r_fgDraft,
    r_qcRecords,
    r_qcLive,
    r_qcDraft,
    r_batchDraft,
    r_batchRecords,
    r_slurryDraft,
    r_slurryRecords,
    r_thermopackDraft,
    r_thermopackRecords,
    r_storesDraft,
  ] = results

  const all = []

  const rows = (r) => (r.status === 'fulfilled' && r.value?.data) ? r.value.data : []

  for (const row of rows(r_dryerDraft))      all.push(normalizeDryerHourlyDraft(row))
  for (const row of rows(r_dryerLogs))       all.push(normalizeDryerLogs(row))
  for (const row of rows(r_rmIpDraft))       all.push(normalizeRmIpSharedDraft(row))
  for (const row of rows(r_fgDraft))         all.push(normalizeFgSharedDraft(row))
  for (const row of rows(r_qcRecords))       all.push(normalizeQcRecord(row))
  for (const row of rows(r_qcLive))          all.push(normalizeQcLiveDraft(row))
  for (const row of rows(r_qcDraft))         all.push(normalizeQcDraft(row))
  for (const row of rows(r_batchDraft))      all.push(normalizeOperatorDraft(row, 'Batch Operator'))
  for (const row of rows(r_batchRecords))    all.push(normalizeOperatorRecord(row, 'Batch Operator'))
  for (const row of rows(r_slurryDraft))     all.push(normalizeOperatorDraft(row, 'Slurry Operator'))
  for (const row of rows(r_slurryRecords))   all.push(normalizeOperatorRecord(row, 'Slurry Operator'))
  for (const row of rows(r_thermopackDraft)) all.push(normalizeOperatorDraft(row, 'Thermopack Operator'))
  for (const row of rows(r_thermopackRecords)) all.push(normalizeOperatorRecord(row, 'Thermopack Operator'))
  for (const row of rows(r_storesDraft))     all.push(normalizeStoresDraft(row))

  // Filter to 36h window (client-side check as a safety net)
  const filtered = all.filter(a => isWithin36h(a.updatedAt))

  return deduplicate(filtered)
}

// ─── Merge realtime row into activities ────────────────────────────────────────

function mergeRealtimeRow(activities, table, row) {
  let normalized = null
  try {
    if (table === 'dryer_hourly_draft')       normalized = normalizeDryerHourlyDraft(row)
    else if (table === 'dryer_logs')          normalized = normalizeDryerLogs(row)
    else if (table === 'rm_ip_shared_draft')  normalized = normalizeRmIpSharedDraft(row)
    else if (table === 'fg_shared_draft')     normalized = normalizeFgSharedDraft(row)
    else if (table === 'quality_control_records') normalized = normalizeQcRecord(row)
    else if (table === 'qc_live_draft')       normalized = normalizeQcLiveDraft(row)
    else if (table === 'quality_control_draft')   normalized = normalizeQcDraft(row)
    else if (table === 'batch_operator_draft')    normalized = normalizeOperatorDraft(row, 'Batch Operator')
    else if (table === 'batch_records')           normalized = normalizeOperatorRecord(row, 'Batch Operator')
    else if (table === 'slurry_operator_draft')   normalized = normalizeOperatorDraft(row, 'Slurry Operator')
    else if (table === 'slurry_records')          normalized = normalizeOperatorRecord(row, 'Slurry Operator')
    else if (table === 'thermopack_operator_draft') normalized = normalizeOperatorDraft(row, 'Thermopack Operator')
    else if (table === 'thermopack_records')       normalized = normalizeOperatorRecord(row, 'Thermopack Operator')
    else if (table === 'stores_draft')            normalized = normalizeStoresDraft(row)
  } catch (err) {
    console.error('mergeRealtimeRow error:', err)
    return activities
  }

  if (!normalized || !isWithin36h(normalized.updatedAt)) return activities

  const existing = activities.findIndex(a => a.id === normalized.id)
  let updated
  if (existing >= 0) {
    updated = [...activities]
    updated[existing] = normalized
  } else {
    updated = [normalized, ...activities]
  }

  return deduplicate(updated)
}

// ─── Main Page Component ───────────────────────────────────────────────────────

const REALTIME_TABLES = [
  'dryer_hourly_draft',
  'dryer_logs',
  'rm_ip_shared_draft',
  'fg_shared_draft',
  'quality_control_records',
  'batch_operator_draft',
  'slurry_operator_draft',
  'thermopack_operator_draft',
  'quality_control_draft',
  'stores_draft',
]

export default function ProductionActivityPage() {
  useAuth() // redirect to /login if unauthenticated

  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filterSection, setFilterSection] = useState('All Sections')
  const [filterStatus, setFilterStatus] = useState('All Status')
  const [tick, setTick] = useState(0) // for "X minutes ago" refresh

  // Initial fetch
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchAllActivities()
      .then(data => {
        if (!cancelled) {
          setActivities(data.sort((a, b) => b.updatedAt - a.updatedAt))
          setLoading(false)
        }
      })
      .catch(err => {
        if (!cancelled) {
          console.error('fetchAllActivities error:', err)
          setError('Failed to load activity data.')
          setLoading(false)
        }
      })
    return () => { cancelled = true }
  }, [])

  // Realtime subscriptions
  useEffect(() => {
    if (!supabase) return

    const channels = REALTIME_TABLES.map(table => {
      try {
        const channel = supabase
          .channel(`pa_${table}_${Date.now()}`)
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table },
            payload => {
              setActivities(prev =>
                mergeRealtimeRow(prev, table, payload.new).sort((a, b) => b.updatedAt - a.updatedAt)
              )
            }
          )
          .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table },
            payload => {
              setActivities(prev =>
                mergeRealtimeRow(prev, table, payload.new).sort((a, b) => b.updatedAt - a.updatedAt)
              )
            }
          )
          .subscribe()
        return channel
      } catch (err) {
        console.error(`Realtime subscribe error (${table}):`, err)
        return null
      }
    })

    return () => {
      channels.forEach(ch => {
        if (ch) {
          try { supabase.removeChannel(ch) } catch {}
        }
      })
    }
  }, [])

  // 36-hour cleanup every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setActivities(prev => prev.filter(a => isWithin36h(a.updatedAt)))
      setTick(t => t + 1)
    }, 60000)
    return () => clearInterval(timer)
  }, [])

  // "X minutes ago" refresh tick
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 60000)
    return () => clearInterval(timer)
  }, [])

  // ── Derived state ────────────────────────────────────────────────────────────

  const sections = ['All Sections', ...Array.from(new Set(activities.map(a => a.section))).sort()]

  const filtered = activities.filter(a => {
    if (filterSection !== 'All Sections' && a.section !== filterSection) return false
    if (filterStatus !== 'All Status' && a.status !== filterStatus.toLowerCase().replace(' ', '-')) return false
    return true
  })

  const countInProgress = activities.filter(a => a.status === 'in-progress').length
  const countSaved      = activities.filter(a => a.status === 'saved').length

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div className="pa-page">
      <Header />
      <BackToAdminWrapper sectionTitle="Production Activity" />

      <main className="pa-main">
        {/* ── Page header ── */}
        <div className="pa-header">
          <div className="pa-title-row">
            <span className="pa-live-dot" aria-label="Live" />
            <h1 className="pa-title">
              Production Activity
              <span className="pa-title-hi"> / उत्पादन गतिविधि</span>
            </h1>
          </div>

          {/* Stats */}
          <div className="pa-stats">
            <div className="pa-stat">
              <span className="pa-stat-value">{activities.length}</span>
              <span className="pa-stat-label">Total (36h)</span>
            </div>
            <div className="pa-stat-divider" />
            <div className="pa-stat">
              <span className="pa-stat-value pa-stat-orange">{countInProgress}</span>
              <span className="pa-stat-label">In Progress</span>
            </div>
            <div className="pa-stat-divider" />
            <div className="pa-stat">
              <span className="pa-stat-value pa-stat-green">{countSaved}</span>
              <span className="pa-stat-label">Saved</span>
            </div>
          </div>

          {/* Filters */}
          <div className="pa-filters">
            <select
              className="pa-filter-select"
              value={filterSection}
              onChange={e => setFilterSection(e.target.value)}
            >
              {sections.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              className="pa-filter-select"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
            >
              <option value="All Status">All Status</option>
              <option value="in-progress">In Progress</option>
              <option value="saved">Saved</option>
            </select>
          </div>
        </div>

        {/* ── Content ── */}
        {!supabaseReady ? (
          <div className="pa-empty">
            <span className="pa-empty-icon">⚠️</span>
            <p>Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.</p>
          </div>
        ) : error ? (
          <div className="pa-empty">
            <span className="pa-empty-icon">⚠️</span>
            <p>{error}</p>
          </div>
        ) : loading ? (
          <div className="pa-cards">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="pa-card pa-skeleton">
                <div className="pa-skel-line pa-skel-short" />
                <div className="pa-skel-line pa-skel-long" />
                <div className="pa-skel-line pa-skel-medium" />
                <div className="pa-skel-line pa-skel-long" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="pa-empty">
            <span className="pa-empty-icon">📋</span>
            <p>No production activity in the last 36 hours</p>
          </div>
        ) : (
          <div className="pa-cards">
            {filtered.map(activity => (
              <ActivityCard key={activity.id} activity={activity} tick={tick} />
            ))}
          </div>
        )}
      </main>

      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}

// ─── Activity Card ─────────────────────────────────────────────────────────────

function ActivityCard({ activity, tick }) {
  const color = SECTION_COLORS[activity.section] || '#6b7280'
  const isSaved = activity.status === 'saved'

  return (
    <div className="pa-card" style={{ '--section-color': color }}>
      {/* Card top */}
      <div className="pa-card-top">
        <div className="pa-card-left">
          <span className="pa-section-badge" style={{ background: color }}>
            {activity.section}
          </span>
          {activity.subsection && (
            <span className="pa-subsection">{activity.subsection}</span>
          )}
        </div>
        <span className={`pa-status-pill ${isSaved ? 'pa-status-saved' : 'pa-status-inprogress'}`}>
          {isSaved ? '✓ Saved' : '● In Progress'}
        </span>
      </div>

      {/* Meta row */}
      <div className="pa-card-meta">
        {activity.operator && (
          <span className="pa-meta-item">
            <span className="pa-meta-icon">👤</span>
            {activity.operator}
          </span>
        )}
        {activity.date && (
          <span className="pa-meta-item">
            <span className="pa-meta-icon">📅</span>
            {activity.date}
          </span>
        )}
        {activity.time && (
          <span className="pa-meta-item">
            <span className="pa-meta-icon">🕐</span>
            {activity.time}
          </span>
        )}
      </div>

      {/* Batch / Product */}
      {(activity.batchNo || activity.product) && (
        <div className="pa-card-batch">
          {activity.batchNo && (
            <span className="pa-batch-chip">Batch: {activity.batchNo}</span>
          )}
          {activity.product && (
            <span className="pa-product-chip">{activity.product}</span>
          )}
        </div>
      )}

      {/* Fields grid */}
      {activity.fields.length > 0 && (
        <div className="pa-fields-grid">
          {activity.fields.map(f => (
            <div key={f.key} className="pa-field-item">
              <span className="pa-field-label">{f.label}</span>
              <span className="pa-field-value">{f.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="pa-card-footer">
        <span className="pa-last-updated">
          Last updated: {timeAgo(activity.updatedAt)}
        </span>
      </div>
    </div>
  )
}
