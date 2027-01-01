import React, { useState, useMemo } from 'react'

// Real Supabase imports
import { supabase, supabaseReady } from '../supabaseClient.js'
import { getUserId } from '../lib/supabaseClient.js'
const useUserId = () => getUserId() || 'operator'
import { useDraft } from '../hooks/useDraft.js'

import './ThermpackJobCard.css'

function Label({ en, hi, required }) {
  return (
    <label className="bi-label">
      <span className="bi-en">
        {en}
        {required && <span className="req"> *</span>}
      </span>
      <span className="bi-hi">
        {hi}
        {required && <span className="req"> *</span>}
      </span>
    </label>
  )
}

const TIME_SLOTS = [
  '7:30', '8:30', '9:30', '10:30', '11:30', '12:30',
  '13:30', '14:30', '15:30', '16:30', '17:30', '18:30',
  '19:30', '20:30', '21:30', '22:30', '23:30', '0:30',
  '1:30', '2:30', '3:30', '4:30', '5:30', '6:30',
]

// Convert a TIME_SLOT value ('H:30') to a 12-hour AM/PM display label.
// Each slot at H:30 represents the hour ending at H+1:00, so it is labelled
// with the next whole hour (e.g. 7:30 → 8 AM, 12:30 → 1 PM, 23:30 → 12 AM).
// The slot value itself never changes — only the label shown to the operator.
function formatSlot(slot) {
  const h24Raw = parseInt(slot.split(':')[0], 10)
  if (isNaN(h24Raw)) return slot
  const h24 = (h24Raw + 1) % 24          // next whole hour
  const suffix = h24 < 12 ? 'AM' : 'PM'
  const h12 = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24
  return `${h12} ${suffix}`
}

const LOG_FIELDS_15L = [
  'temp_in',
  'temp_out',
  'oil_press_in',
  'oil_press_out',
  'oil_press_level',
  'temp_exhaust',
  'feed_freq',
  'bed_clean_start',
  'bed_clean_stop',
  'ash_clinker_wt',
  'coil_clean_time',
]

const LOG_FIELDS_10L = [
  'temp_in',
  'temp_out',
  'oil_press_in',
  'oil_press_out',
  'oil_press_level',
  'temp_exhaust',
  'feed_freq',
  'bed_clean_start',
  'bed_clean_stop',
  'ash_clinker_wt',
  'coil_clean_time',
]

// Both variants share the same fields — just labelled differently
const LOG_FIELDS = LOG_FIELDS_15L

const MOTORS = [
  { id: 1, name: 'ID Blower', hp: 15 },
  { id: 2, name: 'FD Blower', hp: 10 },
  { id: 3, name: 'Circulation Pump (Old)', hp: 15 },
  { id: 4, name: 'Compressor', hp: 20 },
  { id: 5, name: 'Jockey Pump', hp: 10 },
  { id: 6, name: 'Circulation Pump (New)', hp: 7.5 },
]

function emptyRow() {
  return {
    ...Object.fromEntries(LOG_FIELDS_15L.map(f => [f, ''])),
    // Per-field entry/update timestamps for THIS hourly row (ISO), keyed by
    // field name. Populated as the operator types each cell.
    field_ts: {},
    timestamp: '',
    operator: '',
    saved: false,
    
    // Edit history tracking
    __ts: {},        // Current field entry times {fieldName: ISO}
    __hist: {},      // Edit history {fieldName: [{v, ts}, ...]}
    __events: [],    // Save/edit events [{type, ts}, ...]
    __baselineValues: {},  // Snapshot of field values when edit started
    editing: false,  // Track if row is in edit mode
  }
}

// ── History helper functions ────────────────────────────────────────────────────────

function coerceHistory(values) {
  const v = (values && typeof values === 'object') ? { ...values } : {}
  v.__ts = (v.__ts && typeof v.__ts === 'object') ? v.__ts : {}
  v.__hist = (v.__hist && typeof v.__hist === 'object') ? v.__hist : {}
  v.__events = Array.isArray(v.__events) ? v.__events : []
  v.editing = v.editing === true
  return v
}

function trimStr(x) {
  return (x === null || x === undefined ? '' : String(x)).trim()
}

function computeRowDiff(baseValues, nextRow) {
  const base = (baseValues && typeof baseValues === 'object') ? baseValues : {}
  const next = (nextRow && typeof nextRow === 'object') ? nextRow : {}
  const changed = new Set()

  LOG_FIELDS_15L.forEach(f => {
    if (trimStr(base[f]) !== trimStr(next[f])) changed.add(f)
  })

  return changed
}

function rowSeedIsoFor(values, commitIso) {
  if (values.__ts && typeof values.__ts === 'object') {
    const isos = Object.values(values.__ts).filter(s => typeof s === 'string' && s)
    if (isos.length) {
      return isos.slice().sort()[0]
    }
  }
  return commitIso
}

function seedLegacyHistory(values, commitIso, changedFields) {
  const v = coerceHistory(values)
  const seedIso = rowSeedIsoFor(v, commitIso)

  if (!v.__events.length) {
    v.__events = [{ type: 'save', ts: seedIso }]
  }

  const tsMap = v.__ts || {}
  const fields = changedFields ? Array.from(changedFields) : []
  if (fields.length) {
    const hist = { ...v.__hist }
    fields.forEach(f => {
      const existing = hist[f]
      if (Array.isArray(existing) && existing.length) return
      const oldVal = v[f] === undefined ? '' : v[f]
      hist[f] = [{ v: oldVal, ts: (typeof tsMap[f] === 'string' && tsMap[f]) ? tsMap[f] : seedIso }]
    })
    v.__hist = hist
  }

  return v
}

function applyEdit(values, changedFields, commitIso) {
  const v = coerceHistory(values)
  const fields = Array.from(changedFields || [])

  const ts = { ...(v.__ts || {}) }
  const hist = { ...(v.__hist || {}) }

  fields.forEach(f => {
    // Set current field timestamp to commit time (when user saved)
    ts[f] = commitIso
    
    // Get the CURRENT value from the row
    const currentVal = v[f] === undefined ? '' : v[f]
    
    // Create history entry with current value and commit time
    const arr = Array.isArray(hist[f]) ? hist[f].slice() : []
    arr.push({ v: currentVal, ts: commitIso })
    hist[f] = arr
  })

  v.__ts = ts
  v.__hist = hist
  
  // Add edit event
  if (v.__events && Array.isArray(v.__events)) {
    v.__events = v.__events.concat([{ type: 'edit', ts: commitIso }])
  }

  return v
}

function fmtIstTs(iso) {
  if (typeof iso !== 'string' || !iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  })
}

function buildEventsTrail(events) {
  const arr = Array.isArray(events) ? events : []
  if (!arr.length) return ''
  
  const sortByTs = arr.slice().sort((a, b) => {
    const ta = a && a.ts ? String(a.ts) : ''
    const tb = b && b.ts ? String(b.ts) : ''
    if (ta < tb) return -1
    if (ta > tb) return 1
    return 0
  })
  
  const parts = sortByTs.map(e => {
    const label = e && e.type === 'edit' ? 'Edited' : 'Original'
    return label + ': ' + fmtIstTs(e && e.ts)
  })
  return parts.join(' / ')
}

function hasFieldHistory(row, field) {
  const h = row && row.__hist
  if (!h || typeof h !== 'object') return false
  const arr = h[field]
  // Show history ONLY if there are 2+ entries (original + at least 1 edit)
  // Don't show for newly saved rows with just 1 entry
  return Array.isArray(arr) && arr.length >= 2
}

function latestFieldEditIso(hist, field) {
  const arr = hist && hist[field]
  // Return timestamp only if there are 2+ entries (meaning it was edited)
  if (!Array.isArray(arr) || arr.length < 2) return null
  const last = arr[arr.length - 1]
  return (last && last.ts) || null
}

function emptyMotorEntry() {
  return {
    val: '',
    stop: '',
    timestamp: '',
    saved: false,
  }
}

// hh:mm:ss AM/PM in IST (display only — the authoritative save moment is the
// server-side saved_at / created_at captured by Supabase on the actual save).
function stamp12hr() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
    timeZone: 'Asia/Kolkata',
  })
}

// Name of the currently logged-in user (set at login in LoginPage.jsx as
// localStorage 'jsci_user' = { id, name, role, ... }). Used to auto-fill the
// Operator column of each saved hourly log row.
function loggedInUserName() {
  try {
    const raw = localStorage.getItem('jsci_user')
    if (!raw) return ''
    const u = JSON.parse(raw)
    return (u && u.name) ? String(u.name) : ''
  } catch {
    return ''
  }
}

// Update a per-field timestamp map immutably:
//   • value changed to non-empty  → set this field's time to NOW (entry/update)
//   • value unchanged             → keep the existing time (preserve original)
//   • value cleared to empty       → remove this field's time
// Returns the same object reference when nothing changes (cheap no-op).
function stampFieldTs(tsMap, key, oldVal, newVal) {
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

// Header fields that are shared across operators for shift handover (the whole
// job card header except the hourly tables and the draft bookkeeping keys).
const HEADER_SHARE_KEYS = [
  'shift', 'operator', 'helper1', 'helper2', 'helper3', 'time_in', 'time_out',
  'coal_date', 'coal_qty', 'bugass_date', 'bugass_qty',
  'coal_charged', 'bugass_charged', 'diesel_charged', 'remarks',
]

// Build the shared-header blob from the current form state.
function buildHeaderBlob(form) {
  const blob = {}
  HEADER_SHARE_KEYS.forEach(k => { blob[k] = form[k] ?? '' })
  blob.summary_15l = form.summary_15l || {}
  blob.summary_10l = form.summary_10l || {}
  blob.field_ts = form.field_ts || {}
  return blob
}

// Does the header have ANY non-empty field worth sharing?
function headerHasData(form) {
  if (HEADER_SHARE_KEYS.some(k => String(form[k] ?? '').trim() !== '')) return true
  const anySummary = (s) => s && Object.values(s).some(v => String(v ?? '').trim() !== '')
  return anySummary(form.summary_10l) || anySummary(form.summary_6l)
}

// Build the shared motor-form blob (what gets handed over between operators).
function buildMotorBlob(mf) {
  return {
    checked_by: mf.checked_by ?? '',
    remark: mf.remark ?? '',
    motors_10l: mf.motors_10l || [],
    motors_6l: mf.motors_6l || [],
  }
}

// Does the motor form have ANY entered value worth sharing?
function motorHasData(mf) {
  if (String(mf.checked_by ?? '').trim() !== '' || String(mf.remark ?? '').trim() !== '') return true
  const anyRow = (arr) => (arr || []).some(m =>
    m && (String(m.val ?? '').trim() !== '' || String(m.stop ?? '').trim() !== ''))
  return anyRow(mf.motors_10l) || anyRow(mf.motors_6l)
}

// Stable per-fill draft key so each per-row hourly Save for THIS job card
// groups together and can be associated with the job card id at submit time.
function newDraftKey() {
  return `tjc-${Math.random().toString(36).slice(2)}`
}

function emptyForm() {
  return {
    // Stable grouping key for per-row hourly saves of THIS job card fill.
    // Will be generated in useEffect to avoid prerender issues
    draft_key: '',

    // Per-field entry/update timestamps (ISO). Keyed by the same field keys the
    // sheet uses: top-level keys, plus flattened summary keys '15l.<sub>' /
    // '10l.<sub>'. A field's time is set the first time it gets a non-empty
    // value and refreshed whenever its value changes; cleared if emptied.
    field_ts: {},

    date: '',
    shift: '',
    operator: '',
    helper1: '',
    helper2: '',
    helper3: '',
    time_in: '',
    time_out: '',

    coal_date: '',
    coal_qty: '',

    bugass_date: '',
    bugass_qty: '',

    coal_charged: '',
    bugass_charged: '',
    diesel_charged: '',

    log_variant: '15L',

    // Summary fields — separate per variant
    summary_15l: {
      outlet_set_temp: '',
      expansion_tank_level: '',
      type_of_fuel: '',
      qty_fuel_used: '',
      date_of_last_boiler_cleaning: '',
      total_running_hrs: '',
      consumption_per_hr: '',
      total_consumption: '',
      total_clinker_wt: '',
      dryer_in_use: '',
    },
    summary_10l: {
      outlet_set_temp: '',
      expansion_tank_level: '',
      type_of_fuel: '',
      qty_fuel_used: '',
      date_of_last_boiler_cleaning: '',
      total_running_hrs: '',
      consumption_per_hr: '',
      total_consumption: '',
      total_clinker_wt: '',
      dryer_in_use: '',
    },

    rows_15l: TIME_SLOTS.map(() => emptyRow()),
    rows_10l:  TIME_SLOTS.map(() => emptyRow()),

    remarks: '',
  }
}

function emptyMotorForm() {
  return {
    running_date: '',
    checked_by: '',
    remark: '',
    motor_variant: '15L',
    motors_15l: MOTORS.map(() => emptyMotorEntry()),
    motors_10l:  MOTORS.map(() => emptyMotorEntry()),
  }
}

export default function ThermpackJobCard() {
  const uid = useUserId()
  const [form,      setForm,      clearFormDraft]  = useDraft(`draft:${uid}:thermopack:form`,  emptyForm())
  const [motorForm, setMotorForm, clearMotorDraft] = useDraft(`draft:${uid}:thermopack:motor`, emptyMotorForm())
  const [motorOpen, setMotorOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savingRow, setSavingRow] = useState('')   // "<variant>:<rowIndex>" while a row saves
  const [submittedJobCardId, setSubmittedJobCardId] = useState(null)   // set after first save
  const [savedMain, setSavedMain] = useState(false)
  const [savedMotor, setSavedMotor] = useState(false)
  const [error, setError] = useState('')
  const [isHydrated, setIsHydrated] = useState(false)
  
  // Date lock states for Job Card
  const [existingSaveForJobCard, setExistingSaveForJobCard] = useState(false)
  const [savedJobCardInfo, setSavedJobCardInfo] = useState(null) // { date, timestamp }
  
  // Date lock states for Motor Status
  const [existingSaveForMotor, setExistingSaveForMotor] = useState(false)
  const [savedMotorInfo, setSavedMotorInfo] = useState(null) // { date, timestamp }
  
  // Time picker state
  const [timePickerOpen, setTimePickerOpen] = useState(false)
  const [timePickerTarget, setTimePickerTarget] = useState(null) // {rowIdx, field}
  const [tempHour, setTempHour] = useState('12')
  const [tempMinute, setTempMinute] = useState('00')
  const [tempAmPm, setTempAmPm] = useState('AM')
  
  // Confirmation modal state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState(null) // 'save_job', 'save_motor', 'reset_job'
  const [confirmTitle, setConfirmTitle] = useState('')
  const [confirmMessage, setConfirmMessage] = useState('')

  // A restored older draft may lack draft_key — ensure one exists so per-row
  // hourly saves can group and later associate with the job card.
  React.useEffect(() => {
    setIsHydrated(true)
    
    // Generate draft_key on client only (avoid prerender issues)
    if (!form.draft_key) {
      setForm(prev => ({ ...prev, draft_key: newDraftKey() }))
    }
    
    // Default the job card Operator field to the logged-in user's name.
    const name = loggedInUserName()
    if (name) {
      setForm(prev => (prev.operator ? prev : { ...prev, operator: name }))
    }

    // Set running_date to today for motor form (avoid prerender blocking)
    if (!motorForm.running_date) {
      const today = new Date().toISOString().slice(0, 10)
      setMotorForm(prev => ({ ...prev, running_date: today }))
    }

    // Ensure motor form always has properly initialized motor arrays
    if (!motorForm.motors_15l || !Array.isArray(motorForm.motors_15l) || motorForm.motors_15l.length === 0) {
      setMotorForm(prev => ({
        ...prev,
        motors_15l: MOTORS.map(() => emptyMotorEntry())
      }))
    }
    if (!motorForm.motors_10l || !Array.isArray(motorForm.motors_10l) || motorForm.motors_10l.length === 0) {
      setMotorForm(prev => ({
        ...prev,
        motors_10l: MOTORS.map(() => emptyMotorEntry())
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Track previous date to detect actual date changes (not just typing in other fields)
  const prevDateRef = React.useRef(null)
  
  // ── Handle date changes: clear local form and load draft for new date ──
  // ONLY triggers when date actually changes from one value to another.
  // Prevents repeatedly calling prefill while user is typing in the same date.
  React.useEffect(() => {
    if (!supabaseReady || !supabase || !form.date) return
    if (Date.now() < suppressJobcardUntil.current) return

    // Only run if date actually changed from previous value
    if (prevDateRef.current !== form.date) {
      prevDateRef.current = form.date
      prefillHeader.current()
      mergeSharedHours.current(true)  // forceReset=true to clear rows on new date
    }
  }, [form.date, form.log_variant])

  // Track previous date for existing save checks
  const prevCheckedDateRef = React.useRef(null)
  const prevCheckedMotorDateRef = React.useRef(null)

  // Check for existing Job Card saves for the selected date
  React.useEffect(() => {
    if (!supabaseReady || !supabase) {
      console.log('Supabase not ready, skipping check')
      return
    }
    
    if (!form.date) {
      // Only clear if we previously had a date (actual change to empty)
      if (prevCheckedDateRef.current !== null) {
        console.log('Date became empty, clearing banner')
        setExistingSaveForJobCard(false)
        setSavedJobCardInfo(null)
        prevCheckedDateRef.current = null
      }
      return
    }

    // Only check if date actually changed
    if (prevCheckedDateRef.current === form.date) {
      console.log('Date unchanged, skipping check for:', form.date)
      return
    }

    console.log('Date changed to:', form.date, 'Running check...')
    prevCheckedDateRef.current = form.date
    let isMounted = true
    const currentDate = form.date  // Capture current date in closure

    const checkExistingJobCard = async () => {
      try {
        const { data, error } = await supabase
          .from('thermopack_job_cards')
          .select('id, created_at')
          .eq('date', currentDate)
          .limit(1)
          .single()

        if (!isMounted) {
          console.log('Component unmounted, not updating state')
          return
        }

        if (error && error.code !== 'PGRST116') {
          // PGRST116 = no rows found (expected when no save exists)
          console.warn('Error checking existing job card:', error.message)
          setExistingSaveForJobCard(false)
          setSavedJobCardInfo(null)
          return
        }

        if (data) {
          // Record exists for this date - KEEP the banner showing indefinitely
          console.log('Found existing save for date:', currentDate, 'Setting banner to TRUE')
          setExistingSaveForJobCard(true)
          setSavedJobCardInfo({
            date: currentDate,
            timestamp: data.created_at
          })
        } else {
          // No record for this date
          console.log('No existing save for date:', currentDate, 'Setting banner to FALSE')
          setExistingSaveForJobCard(false)
          setSavedJobCardInfo(null)
        }
      } catch (err) {
        if (isMounted) {
          console.error('Unexpected error checking job card:', err)
          setExistingSaveForJobCard(false)
          setSavedJobCardInfo(null)
        }
      }
    }

    checkExistingJobCard()

    return () => {
      console.log('Cleanup for date check:', currentDate)
      isMounted = false
    }
  }, [form.date])  // ONLY depend on form.date

  // Check for existing Motor Status saves for the selected running date
  React.useEffect(() => {
    if (!supabaseReady || !supabase) {
      console.log('Supabase not ready, skipping motor check')
      return
    }
    
    if (!motorForm.running_date) {
      // Only clear if we previously had a date (actual change to empty)
      if (prevCheckedMotorDateRef.current !== null) {
        console.log('Motor date became empty, clearing banner')
        setExistingSaveForMotor(false)
        setSavedMotorInfo(null)
        prevCheckedMotorDateRef.current = null
      }
      return
    }

    // Only check if date actually changed
    if (prevCheckedMotorDateRef.current === motorForm.running_date) {
      console.log('Motor date unchanged, skipping check for:', motorForm.running_date)
      return
    }

    console.log('Motor date changed to:', motorForm.running_date, 'Running check...')
    prevCheckedMotorDateRef.current = motorForm.running_date
    let isMounted = true
    const currentDate = motorForm.running_date  // Capture current date in closure

    const checkExistingMotor = async () => {
      try {
        const { data, error } = await supabase
          .from('motor_amp_status')
          .select('id, created_at')
          .eq('running_date', currentDate)
          .limit(1)
          .single()

        if (!isMounted) {
          console.log('Component unmounted, not updating motor state')
          return
        }

        if (error && error.code !== 'PGRST116') {
          // PGRST116 = no rows found (expected when no save exists)
          console.warn('Error checking existing motor save:', error.message)
          setExistingSaveForMotor(false)
          setSavedMotorInfo(null)
          return
        }

        if (data) {
          // Record exists for this date - KEEP the banner showing indefinitely
          console.log('Found existing motor save for date:', currentDate, 'Setting banner to TRUE')
          setExistingSaveForMotor(true)
          setSavedMotorInfo({
            date: currentDate,
            timestamp: data.created_at
          })
        } else {
          // No record for this date
          console.log('No existing motor save for date:', currentDate, 'Setting banner to FALSE')
          setExistingSaveForMotor(false)
          setSavedMotorInfo(null)
        }
      } catch (err) {
        if (isMounted) {
          console.error('Unexpected error checking motor save:', err)
          setExistingSaveForMotor(false)
          setSavedMotorInfo(null)
        }
      }
    }

    checkExistingMotor()

    return () => {
      console.log('Cleanup for motor date check:', currentDate)
      isMounted = false
    }
  }, [motorForm.running_date])

  // Auto-dismiss the "Saved" confirmations after a few seconds so they don't
  // linger on screen.
  React.useEffect(() => {
    if (!savedMain) return
    const t = setTimeout(() => setSavedMain(false), 4000)
    return () => clearTimeout(t)
  }, [savedMain])

  React.useEffect(() => {
    if (!savedMotor) return
    const t = setTimeout(() => setSavedMotor(false), 4000)
    return () => clearTimeout(t)
  }, [savedMotor])

  // Running Date defaults to today (emptyMotorForm), but the operator can now
  // pick any date. A restored draft keeps whatever date was selected.

  // After a Save Job Card / Save Motor Status, a debounced auto-save timer may
  // still be pending (queued from the last keystroke). If it fires after the
  // drafts are deleted, it RE-CREATES the draft and the data reappears. These
  // guards suppress draft auto-save AND prefill for a short window after a
  // submit, so the just-saved data stays gone. Keyed nothing-fancy: a simple
  // "ignore until this time" per feature.
  const suppressJobcardUntil = React.useRef(0)
  const suppressMotorUntil = React.useRef(0)
  const SUPPRESS_MS = 8000   // > debounce (1.2s) + a poll cycle (15s) is overkill; 8s covers the debounce + delete settle

  // ── Shift handover: auto-save the header to a SHARED draft ──────────
  // So the next operator sees the header even if operator 1 never clicked Save
  // Job Card. UPSERTS the header blob keyed by (log_date, variant). Fires when
  // operator 1 saves an hourly row and (debounced) when header fields change.
  const saveHeaderDraft = React.useRef(null)
  saveHeaderDraft.current = async () => {
    if (!supabaseReady || !supabase) return
    if (Date.now() < suppressJobcardUntil.current) return   // just submitted — don't re-create
    if (!form.date) return                 // need a date to key the shared draft
    if (!headerHasData(form)) return       // nothing worth sharing yet
    try {
      await supabase
        .from('thermopack_jobcard_draft')
        .upsert(
          {
            log_date: form.date,
            variant: form.log_variant,
            header: buildHeaderBlob(form),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'log_date,variant' }
        )
    } catch {
      // Non-fatal — the local draft still holds the data.
    }
  }

  // Debounced auto-save of the shared header whenever header fields change.
  React.useEffect(() => {
    if (!supabaseReady || !supabase) return
    if (!form.date) return
    const t = setTimeout(() => saveHeaderDraft.current(), 1200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    form.date, form.log_variant, form.shift, form.operator,
    form.helper1, form.helper2, form.helper3, form.time_in, form.time_out,
    form.coal_date, form.coal_qty, form.bugass_date, form.bugass_qty,
    form.coal_charged, form.bugass_charged, form.diesel_charged, form.remarks,
    form.summary_10l, form.summary_6l,
  ])

  // ── Shift handover: prefill the job-card HEADER from a shared draft ──
  // When date/variant changes, check if a shared working draft exists for that
  // (date, variant). If it does, fill the form with it. If NOT, clear all fields
  // (don't carry over data from the previous date).
  const prefillHeader = React.useRef(null)
  prefillHeader.current = async () => {
    if (!supabaseReady || !supabase) return
    if (Date.now() < suppressJobcardUntil.current) return
    if (!form.date) return

    let card = null
    try {
      const d = await supabase
        .from('thermopack_jobcard_draft')
        .select('header')
        .eq('log_date', form.date)
        .eq('variant', form.log_variant)
        .maybeSingle()
      if (!d.error && d.data && d.data.header && typeof d.data.header === 'object') {
        card = d.data.header
      }
    } catch { return }

    // Key change: if NO draft found for this date, clear all header fields
    // (don't let data from previous date linger)
    if (!card) {
      // No shared draft for this new date — start fresh
      setForm(prev => ({
        ...prev,
        // Keep date, variant, draft_key, but clear everything else
        shift: '',
        operator: loggedInUserName() || '',
        helper1: '',
        helper2: '',
        helper3: '',
        time_in: '',
        time_out: '',
        coal_date: '',
        coal_qty: '',
        bugass_date: '',
        bugass_qty: '',
        coal_charged: '',
        bugass_charged: '',
        diesel_charged: '',
        remarks: '',
        summary_15l: {
          outlet_set_temp: '',
          expansion_tank_level: '',
          type_of_fuel: '',
          qty_fuel_used: '',
          date_of_last_boiler_cleaning: '',
          total_running_hrs: '',
          consumption_per_hr: '',
          total_consumption: '',
          dryer_in_use: '',
        },
        summary_10l: {
          outlet_set_temp: '',
          expansion_tank_level: '',
          type_of_fuel: '',
          qty_fuel_used: '',
          date_of_last_boiler_cleaning: '',
          total_running_hrs: '',
          consumption_per_hr: '',
          total_consumption: '',
          dryer_in_use: '',
        },
      }))
      return
    }

    // If draft EXISTS, fill ONLY empty fields from it
    const scalarKeys = [
      'shift', 'operator', 'helper1', 'helper2', 'helper3', 'time_in', 'time_out',
      'coal_date', 'coal_qty', 'bugass_date', 'bugass_qty',
      'coal_charged', 'bugass_charged', 'diesel_charged', 'remarks',
    ]
    setForm(prev => {
      let changed = false
      const next = { ...prev }

      scalarKeys.forEach(k => {
        const cur = String(prev[k] ?? '').trim()
        const saved = card[k]
        if (cur === '' && saved !== null && saved !== undefined && String(saved) !== '') {
          next[k] = saved
          changed = true
        }
      })

      // Summary objects: fill only empty sub-fields
      ;['summary_15l', 'summary_10l'].forEach(sk => {
        const savedSummary = card[sk]
        if (!savedSummary || typeof savedSummary !== 'object') return
        const merged = { ...prev[sk] }
        let summaryChanged = false
        Object.keys(merged).forEach(field => {
          const cur = String(merged[field] ?? '').trim()
          const sv = savedSummary[field]
          if (cur === '' && sv !== null && sv !== undefined && String(sv) !== '') {
            merged[field] = sv
            summaryChanged = true
          }
        })
        if (summaryChanged) { next[sk] = merged; changed = true }
      })

      if (card.field_ts && typeof card.field_ts === 'object') {
        next.field_ts = { ...(card.field_ts || {}), ...(prev.field_ts || {}) }
        changed = true
      }

      return changed ? next : prev
    })
  }

  React.useEffect(() => {
    if (!supabaseReady || !supabase) return
    // Poll for other operators' updates (collaborative editing)
    // But don't call on mount — only on interval
    const id = setInterval(() => prefillHeader.current(), 15000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') prefillHeader.current()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.date, form.log_variant])

  // ── Shift handover / restore: shared Running Motor Amp Status draft ──
  // Auto-save the motor form to a shared draft keyed by (running_date, variant)
  // so the next operator (or the same operator after reload / re-login on
  // another device) sees the entered values even before "Save Motor Status".
  const saveMotorDraft = React.useRef(null)
  saveMotorDraft.current = async () => {
    if (!supabaseReady || !supabase) return
    if (Date.now() < suppressMotorUntil.current) return   // just submitted — don't re-create
    if (!motorForm.running_date) return
    if (!motorHasData(motorForm)) return
    try {
      await supabase
        .from('thermopack_motor_draft')
        .upsert(
          {
            running_date: motorForm.running_date,
            variant: motorForm.motor_variant,
            form: buildMotorBlob(motorForm),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'running_date,variant' }
        )
    } catch { /* non-fatal; localStorage still holds it */ }
  }

  // Debounced auto-save whenever the motor form changes.
  React.useEffect(() => {
    if (!supabaseReady || !supabase) return
    if (!motorForm.running_date) return
    const t = setTimeout(() => saveMotorDraft.current(), 1200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    motorForm.running_date, motorForm.motor_variant, motorForm.checked_by,
    motorForm.remark, motorForm.motors_10l, motorForm.motors_6l,
  ])

  // Prefill the motor form from the shared draft on date/variant selection,
  // filling ONLY empty fields (never overwriting what the operator is typing).
  // Polls + refocus so another operator's updates appear without a refresh.
  const prefillMotorDraft = React.useRef(null)
  prefillMotorDraft.current = async () => {
    if (!supabaseReady || !supabase) return
    if (Date.now() < suppressMotorUntil.current) return   // just submitted — don't refill
    if (!motorForm.running_date) return
    let blob = null
    try {
      const res = await supabase
        .from('thermopack_motor_draft')
        .select('form')
        .eq('running_date', motorForm.running_date)
        .eq('variant', motorForm.motor_variant)
        .maybeSingle()
      if (res.error) return
      blob = res.data && res.data.form
    } catch { return }
    if (!blob || typeof blob !== 'object') return

    const varKey = motorForm.motor_variant === '10L' ? 'motors_10l' : 'motors_15l'
    const savedRows = blob[varKey] || []

    setMotorForm(prev => {
      let changed = false
      const next = { ...prev }

      if (String(prev.checked_by ?? '').trim() === '' && String(blob.checked_by ?? '').trim() !== '') {
        next.checked_by = blob.checked_by; changed = true
      }
      if (String(prev.remark ?? '').trim() === '' && String(blob.remark ?? '').trim() !== '') {
        next.remark = blob.remark; changed = true
      }

      // Fill only empty motor rows for the active variant.
      const curRows = prev[varKey] || []
      const mergedRows = curRows.map((m, idx) => {
        const localHas = m && (String(m.val ?? '').trim() !== '' || String(m.stop ?? '').trim() !== '')
        if (localHas) return m
        const rem = savedRows[idx]
        if (!rem || (String(rem.val ?? '').trim() === '' && String(rem.stop ?? '').trim() === '')) return m
        changed = true
        return { ...m, val: rem.val ?? '', stop: rem.stop ?? '', timestamp: rem.timestamp || '', isoTime: rem.isoTime || '' }
      })
      if (changed) next[varKey] = mergedRows
      return changed ? next : prev
    })
  }

  React.useEffect(() => {
    if (!supabaseReady || !supabase) return
    prefillMotorDraft.current()
    const id = setInterval(() => prefillMotorDraft.current(), 15000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') prefillMotorDraft.current()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motorForm.running_date, motorForm.motor_variant])

  // ── Shared hourly log across operators ──────────────────────
  // Load saved hourly rows from Supabase and merge with local edits.
  // ONLY clear all rows when switching to a completely NEW date with no data.
  // Don't clear rows during polling - just merge in remote updates.
  const mergeSharedHours = React.useRef(null)
  const isFirstMergeForDate = React.useRef({})  // Track if this is first load for a date
  
  mergeSharedHours.current = async (forceReset = false) => {
    if (!supabaseReady || !supabase) return
    if (Date.now() < suppressJobcardUntil.current) return
    const logDate = form.date || new Date().toISOString().slice(0, 10)
    const variant = form.log_variant
    const rowsKey = variant === '15L' ? 'rows_15l' : 'rows_10l'
    const dateKey = `${logDate}:${variant}`

    let data = null
    try {
      const res = await supabase
        .from('thermopack_hourly_draft')
        .select('hour, values, operator, saved_at')
        .eq('log_date', logDate)
        .eq('variant', variant)
        .order('saved_at', { ascending: true })
      if (res.error) return
      data = res.data
    } catch {
      return
    }

    // ONLY clear all rows on first load for this date if NO data exists
    // Don't clear on subsequent polls - just merge in remote updates
    if (forceReset && (!data || data.length === 0)) {
      setForm(prev => ({
        ...prev,
        rows_15l: TIME_SLOTS.map(() => emptyRow()),
        rows_10l: TIME_SLOTS.map(() => emptyRow()),
      }))
      isFirstMergeForDate.current[dateKey] = true
      return
    }

    // Mark this date as processed
    isFirstMergeForDate.current[dateKey] = true

    // If no remote data, just keep local rows as-is (don't wipe them)
    if (!data || data.length === 0) {
      return
    }

    const byHour = {}
    data.forEach(r => { byHour[r.hour] = r })

    const rowHasData = (r) =>
      !!r && LOG_FIELDS_15L.some(f => String(r[f] ?? '').trim() !== '')

    setForm(prev => {
      let changed = false
      const nextRows = TIME_SLOTS.map((slot, idx) => {
        const local = prev[rowsKey][idx]
        // Keep user's current edits (don't overwrite rows with data)
        if (rowHasData(local)) return local
        const remote = byHour[slot]
        // If remote has data, use it; otherwise keep local (don't clear to empty)
        if (!remote) return local
        const v = remote.values || {}
        changed = true
        return {
          ...emptyRow(),
          ...Object.fromEntries(LOG_FIELDS_15L.map(f => [f, v[f] ?? ''])),
          field_ts: (v.__ts && typeof v.__ts === 'object') ? v.__ts : {},
          operator: remote.operator || '',
          timestamp: stamp12hr(),
          saved: true,
        }
      })
      if (!changed) return prev
      return { ...prev, [rowsKey]: nextRows }
    })
  }

  React.useEffect(() => {
    if (!supabaseReady || !supabase) return
    // Poll for other operators' updates (collaborative editing)
    // But don't call on mount — only on interval
    const id = setInterval(() => mergeSharedHours.current(), 15000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') mergeSharedHours.current()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.date, form.log_variant])

  // Disable mousewheel scroll on ALL number inputs
  React.useEffect(() => {
    const handleWheel = (e) => {
      if (e.target.type === 'number') {
        e.preventDefault()
      }
    }
    
    document.addEventListener('wheel', handleWheel, { passive: false })
    return () => document.removeEventListener('wheel', handleWheel)
  }, [])

  const set = (name, value) =>
    setForm(prev => ({
      ...prev,
      [name]: value,
      field_ts: stampFieldTs(prev.field_ts, name, prev[name], value),
    }))

  // Numeric fields:
  // Allows only numbers and decimal values.
  // Empty value is also allowed.
  const setNumeric = (name, value) => {
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      set(name, value)
    }
  }

  // setRow targets the currently active variant's rows. Each field keeps its
  // OWN entry/update timestamp in __ts map (set when value changes to non-empty).
  const setRow = (i, field, value) => {
    const key = form.log_variant === '15L'
      ? 'rows_15l'
      : 'rows_10l'

    setForm(prev => ({
      ...prev,
      [key]: prev[key].map((r, idx) =>
        idx === i
          ? {
              ...r,
              [field]: value,
              field_ts: stampFieldTs(r.field_ts, field, r[field], value),
              // Track __ts (current field entry time in ISO)
              __ts: {
                ...(r.__ts || {}),
                [field]: (value && String(value).trim()) ? new Date().toISOString() : undefined
              },
            }
          : r
      ),
    }))
  }

  // Start editing a saved row - unlock it and set editing mode
  const startEditRow = (i) => {
    const key = form.log_variant === '15L' ? 'rows_15l' : 'rows_10l'
    
    // Store the saved state so we can track what changed
    const row = form[key][i]
    const commitIso = new Date().toISOString()
    
    setForm(prev => ({
      ...prev,
      [key]: prev[key].map((r, idx) =>
        idx === i
          ? {
              ...r,
              editing: true,
              // Keep saved: true so we can detect this is a re-save
              __baselineValues: { // Store the saved values to detect changes
                ...Object.fromEntries(LOG_FIELDS_15L.map(f => [f, r[f] ?? '']))
              },
              // Start tracking this edit in events
              __events: Array.isArray(r.__events) ? r.__events : [],
            }
          : r
      ),
    }))
  }

  // Cancel edit and revert to saved state
  const cancelEditRow = (i) => {
    const key = form.log_variant === '15L' ? 'rows_15l' : 'rows_10l'
    
    setForm(prev => ({
      ...prev,
      [key]: prev[key].map((r, idx) =>
        idx === i
          ? {
              ...r,
              editing: false,
              saved: true,  // Go back to saved/locked
            }
          : r
      ),
    }))
  }

  // Save a SINGLE hourly row to Supabase (thermopack_hourly_draft). 
  // On first save: seed history. On edit save: apply edit history.
  async function saveRow(i) {
    const key = form.log_variant === '15L' ? 'rows_15l' : 'rows_10l'
    const currentRow = form[key][i]
    const isResave = currentRow.saved && currentRow.editing

    if (!supabaseReady) {
      setError('Supabase not configured.')
      return
    }

    const variant = form.log_variant
    const slot = TIME_SLOTS[i]
    const draftKey = form.draft_key || newDraftKey()
    const commitIso = new Date().toISOString()

    // Build values object with all fields
    const values = Object.fromEntries(
      LOG_FIELDS_15L.map(f => [f, currentRow[f] ?? ''])
    )
    
    // Track edit history
    let enhancedValues = coerceHistory(currentRow)
    
    if (isResave) {
      // This is a re-save after edit — detect what changed from baseline
      const baseline = currentRow.__baselineValues || {}
      const hist = { ...(enhancedValues.__hist || {}) }
      
      LOG_FIELDS_15L.forEach(f => {
        const oldVal = String(baseline[f] ?? '').trim()
        const newVal = String(currentRow[f] ?? '').trim()
        
        // If value changed, add new entry to history
        if (oldVal !== newVal && newVal !== '') {
          const arr = Array.isArray(hist[f]) ? hist[f].slice() : []
          arr.push({ v: newVal, ts: commitIso })
          hist[f] = arr
        }
      })
      
      enhancedValues.__hist = hist
      
      // Add edit event
      enhancedValues.__events = Array.isArray(enhancedValues.__events) ? enhancedValues.__events : []
      enhancedValues.__events.push({ type: 'edit', ts: commitIso })
    } else {
      // First save — seed legacy history for all fields with values
      const fieldsWithValues = LOG_FIELDS_15L.filter(f => 
        String(currentRow[f] ?? '').trim() !== ''
      )
      
      // Initialize events if empty
      if (!Array.isArray(enhancedValues.__events) || enhancedValues.__events.length === 0) {
        enhancedValues.__events = [{ type: 'save', ts: commitIso }]
      }
      
      // Seed history for each field with a value
      const hist = { ...(enhancedValues.__hist || {}) }
      fieldsWithValues.forEach(f => {
        if (!Array.isArray(hist[f]) || hist[f].length === 0) {
          hist[f] = [{ v: currentRow[f] ?? '', ts: commitIso }]
        }
      })
      enhancedValues.__hist = hist
    }

    // Merge in the flat values and timestamps
    Object.assign(enhancedValues, values)
    
    // Update __ts with current timestamps from the row
    enhancedValues.__ts = { ...(currentRow.__ts || {}) }
    
    // Build the events trail for display
    const trail = buildEventsTrail(enhancedValues.__events || [])

    setSavingRow(`${variant}:${i}`)
    setError('')

    const logDate = form.date || new Date().toISOString().slice(0, 10)

    const { error: eRow } = await supabase
      .from('thermopack_hourly_draft')
      .upsert(
        {
          draft_key: draftKey,
          log_date: logDate,
          variant,
          hour: slot,
          values: enhancedValues,
          operator: loggedInUserName() || form.operator || null,
          saved_at: commitIso,
          updated_at: commitIso,
        },
        { onConflict: 'log_date,variant,hour' }
      )

    setSavingRow('')

    if (eRow) {
      setError(eRow.message)
      return
    }

    // Also push the current header to the shared draft
    if (saveHeaderDraft.current) saveHeaderDraft.current()

    const opName = loggedInUserName() || form.operator || ''
    
    setForm(prev => ({
      ...prev,
      draft_key: draftKey,
      [key]: prev[key].map((r, idx) =>
        idx === i 
          ? { 
              ...enhancedValues,
              timestamp: trail || buildEventsTrail(enhancedValues.__events || []),
              operator: opName, 
              saved: true,
              editing: false,  // Lock the row after save
              __baselineValues: undefined  // Clear baseline after save
            } 
          : r
      ),
    }))
  }

  // active rows for rendering
  const activeRows =
    form.log_variant === '15L'
      ? (form.rows_15l || [])
      : (form.rows_10l || [])


  // active summary for rendering — switches with variant
  // Memoize to prevent unnecessary re-creation on every render
  const activeSummary = useMemo(() => {
    const defaultSummary = {
      outlet_set_temp: '',
      expansion_tank_level: '',
      type_of_fuel: '',
      qty_fuel_used: '',
      date_of_last_boiler_cleaning: '',
      total_running_hrs: '',
      consumption_per_hr: '',
      total_consumption: '',
      total_clinker_wt: '',
      dryer_in_use: '',
    }
    return form.log_variant === '15L' 
      ? { ...defaultSummary, ...form.summary_15l }
      : { ...defaultSummary, ...form.summary_10l }
  }, [form.log_variant, form.summary_15l, form.summary_10l])

  const setSummary = (field, val) => {
    const key = form.log_variant === '15L' ? 'summary_15l' : 'summary_10l'
    const tsKey = (form.log_variant === '15L' ? '15l.' : '10l.') + field
    setForm(prev => ({
      ...prev,
      [key]: { ...prev[key], [field]: val },
      field_ts: stampFieldTs(prev.field_ts, tsKey, prev[key][field], val),
    }))
  }

  const setSummaryNumeric = (field, val) => {
    if (val === '' || /^\d*\.?\d*$/.test(val)) setSummary(field, val)
  }

  // Auto-sum Ash/Clinker Wt for 15L variant only
  const totalClinkerWt15l = useMemo(() => {
    return (form.rows_15l || []).reduce((s, r) => s + (parseFloat(r.ash_clinker_wt) || 0), 0)
  }, [form.rows_15l])

  // Auto-sum Ash/Clinker Wt for 10L variant only
  const totalClinkerWt10l = useMemo(() => {
    return (form.rows_10l || []).reduce((s, r) => s + (parseFloat(r.ash_clinker_wt) || 0), 0)
  }, [form.rows_10l])

  // Get the variant-specific total clinker weight
  const totalClinkerWt = useMemo(() => {
    return form.log_variant === '15L' ? totalClinkerWt15l : totalClinkerWt10l
  }, [form.log_variant, totalClinkerWt15l, totalClinkerWt10l])

  const setMotorCell = (mi, key, value) =>
    setMotorForm(prev => {
      const varKey = prev.motor_variant === '15L' ? 'motors_15l' : 'motors_10l'
      return {
        ...prev,
        [varKey]: (prev[varKey] || []).map((m, idx) => {
          if (idx !== mi) return m
          const next = { ...m, [key]: value }
          // Show a live timestamp as soon as BOTH Amp Reading and Status are
          // filled (the authoritative save moment is re-stamped server-side on
          // Save Motor Status). If a row is already saved, keep its timestamp.
          const hasAmp = next.val !== undefined && next.val !== null && String(next.val).trim() !== ''
          const hasStatus = next.stop !== undefined && next.stop !== null && String(next.stop).trim() !== ''
          if (!next.saved) {
            if (hasAmp && hasStatus) {
              // Capture the FILL moment (display + ISO) once both fields are in.
              if (!next.timestamp) {
                next.timestamp = stamp12hr()
                next.isoTime = new Date().toISOString()
              }
            } else {
              next.timestamp = ''
              next.isoTime = ''
            }
          }
          return next
        }),
      }
    })

  const activeMotors = motorForm.motor_variant === '15L'
    ? motorForm.motors_15l || []
    : motorForm.motors_10l || []

  async function handleSubmit(e) {
    e.preventDefault()

    if (!supabaseReady) {
      setError('Supabase not configured.')
      return
    }

    // Check if data for this date has already been saved
    if (existingSaveForJobCard) {
      setError(`Data for this date has already been saved. No further saves allowed.`)
      return
    }

    setSaving(true)
    setError('')
    setSavedMain(false)

    // Operator is the authenticated user's name (never manually typed). If the
    // profile has no name, fall back to whatever is in the field; if that is
    // also empty it stays null (no invented name).
    const operatorName = loggedInUserName() || form.operator || ''

    // Build the per-field timestamp map to persist. Start from what the form
    // captured as the operator typed, then ensure operator + total fuel
    // consumption have a time when they carry a value (preserving any existing
    // time). This is what makes each field show its OWN entry/update time.
    const nowIso = new Date().toISOString()
    const fieldTs = { ...(form.field_ts || {}) }
    if (operatorName && !fieldTs.operator) fieldTs.operator = nowIso

    const payload = {
      date: form.date || null,

      shift: form.shift,
      operator: operatorName || null,

      helper1: form.helper1,
      helper2: form.helper2,
      helper3: form.helper3,

      time_in: form.time_in,
      time_out: form.time_out,

      coal_date: form.coal_date || null,
      bugass_date: form.bugass_date || null,

      coal_qty: form.coal_qty
        ? parseFloat(form.coal_qty)
        : null,

      bugass_qty: form.bugass_qty
        ? parseFloat(form.bugass_qty)
        : null,

      coal_charged: form.coal_charged
        ? parseFloat(form.coal_charged)
        : null,

      bugass_charged: form.bugass_charged
        ? parseFloat(form.bugass_charged)
        : null,

      diesel_charged: form.diesel_charged
        ? parseFloat(form.diesel_charged)
        : null,

      // Summary fields
      outlet_set_temp: form.summary_15l.outlet_set_temp
        ? parseFloat(form.summary_15l.outlet_set_temp)
        : null,
      expansion_tank_level:         form.log_variant === '15L' ? form.summary_15l.expansion_tank_level : form.summary_10l.expansion_tank_level,
      type_of_fuel:                 form.log_variant === '15L' ? form.summary_15l.type_of_fuel         : form.summary_10l.type_of_fuel,
      qty_fuel_used:                form.log_variant === '15L' ? form.summary_15l.qty_fuel_used        : form.summary_10l.qty_fuel_used,
      date_of_last_boiler_cleaning: (form.log_variant === '15L' ? form.summary_15l.date_of_last_boiler_cleaning : form.summary_10l.date_of_last_boiler_cleaning) || null,
      total_running_hrs:            form.log_variant === '15L' ? (parseFloat(form.summary_15l.total_running_hrs) || null) : (parseFloat(form.summary_10l.total_running_hrs) || null),
      consumption_per_hr:           form.log_variant === '15L' ? (parseFloat(form.summary_15l.consumption_per_hr) || null) : (parseFloat(form.summary_10l.consumption_per_hr) || null),
      total_consumption:            form.log_variant === '15L' ? (parseFloat(form.summary_15l.total_consumption) || null) : (parseFloat(form.summary_10l.total_consumption) || null),
      total_clinker_wt:             form.log_variant === '15L' ? (parseFloat(form.summary_15l.total_clinker_wt) || null) : (parseFloat(form.summary_10l.total_clinker_wt) || null),
      dryer_in_use:                 form.log_variant === '15L' ? form.summary_15l.dryer_in_use : form.summary_10l.dryer_in_use,
      summary_15l:                  form.summary_15l,
      summary_10l:                   form.summary_10l,

      log_variant: form.log_variant,

      log_rows_15l: form.rows_15l,

      log_rows_10l: form.rows_10l,

      remarks: form.remarks,

      // Per-field entry/update timestamps → synced to the sheet so each value
      // shows its own time. Keyed to match the sheet's field keys.
      field_ts: fieldTs,
    }

    // If this card was already submitted in this session, UPDATE the same row
    // (keeps one job card + one Sheet row) instead of inserting a duplicate.
    // Otherwise INSERT a new row and capture its generated id.
    let inserted = null
    let e1 = null
    if (submittedJobCardId) {
      const res = await supabase
        .from('thermopack_job_cards')
        .update(payload)
        .eq('id', submittedJobCardId)
        .select('id')
        .single()
      inserted = res.data
      e1 = res.error
    } else {
      const res = await supabase
        .from('thermopack_job_cards')
        .insert([payload])
        .select('id')
        .single()
      inserted = res.data
      e1 = res.error
    }

    if (e1) {
      setSaving(false)
      setError(e1.message)
      return
    }

    // Associate every previously-saved hourly row for this fill with the new
    // job card id. This stamps job_card_id on the thermopack_hourly_draft rows,
    // which makes them eligible for Google Sheets sync (orphaned/unsaved rows
    // are never exported). Non-fatal if it fails — the job card is already
    // saved; the hourly rows simply stay unassociated.
    if (inserted && inserted.id && form.draft_key) {
      const { error: eAssoc } = await supabase.rpc('thermopack_associate_hourly', {
        p_draft_key: form.draft_key,
        p_job_card_id: inserted.id,
      })
      if (eAssoc) {
        // Surface but don't block — job card itself succeeded.
        console.warn('thermopack_associate_hourly failed:', eAssoc.message)
      }
    }

    // The card is now permanently saved (thermopack_job_cards + Google Sheet).
    // Delete the SHARED WORKING drafts for this date so the just-saved data is
    // NOT re-prefilled into the form afterwards — it should live only in
    // Supabase + the sheet now. Covers both variants (the card owns both).
    // Block the debounced header auto-save + prefill/merge polls from
    // re-creating or re-reading the draft right after we delete it.
    suppressJobcardUntil.current = Date.now() + SUPPRESS_MS

    const savedDate = form.date
    if (savedDate) {
      const delJc = await supabase.from('thermopack_jobcard_draft').delete().eq('log_date', savedDate)
      if (delJc.error) console.warn('jobcard_draft delete failed:', delJc.error.message)
      const delHr = await supabase.from('thermopack_hourly_draft').delete().eq('log_date', savedDate)
      if (delHr.error) console.warn('hourly_draft delete failed:', delHr.error.message)
    }

    setSaving(false)
    setSavedMain(true)
    setSubmittedJobCardId(null)
    // Clear the job card form after a successful save (fresh draft_key for the
    // next card). Inline confirmation (auto-dismisses) is set via savedMain.
    clearFormDraft()
  }

  async function handleMotorSubmit(e) {
    e.preventDefault()

    if (!supabaseReady) {
      setError('Supabase not configured.')
      return
    }

    // Check if data for this running date has already been saved
    if (existingSaveForMotor) {
      setError(`Motor data for this date has already been saved. No further saves allowed.`)
      return
    }

    // A motor row counts as "completed" when it has an Amp Reading or a Status.
    const isComplete = (m) =>
      (m.val !== undefined && m.val !== null && String(m.val).trim() !== '') ||
      (m.stop !== undefined && m.stop !== null && String(m.stop).trim() !== '')

    // Preserve the time captured when the operator FILLED the row (set live in
    // setMotorCell). Only fall back to now() if a completed row somehow has no
    // fill-time yet. Drop incomplete rows (never saved silently).
    const nowIso = new Date().toISOString()
    const prepare = (motors) =>
      motors.map(m =>
        isComplete(m)
          ? {
              val: m.val,
              stop: m.stop,
              // Keep the fill-time display stamp + its ISO; fall back to now.
              timestamp: m.timestamp || stamp12hr(),
              isoTime: m.isoTime || nowIso,
              saved: true,
            }
          : null
      )

    const prepared15 = prepare(motorForm.motors_15l)
    const prepared10  = prepare(motorForm.motors_10l)
    const completedCount =
      prepared15.filter(Boolean).length + prepared10.filter(Boolean).length

    if (completedCount === 0) {
      setError('Enter at least one motor Amp Reading or Status before saving.')
      return
    }

    setSaving(true)
    setError('')
    setSavedMotor(false)

    // Use the operator-selected running date (defaults to today).
    const runDate = motorForm.running_date || new Date().toISOString().slice(0, 10)

    const { error: e2 } = await supabase
      .from('motor_amp_status')
      .insert([
        {
          running_date:   runDate,
          checked_by:     motorForm.checked_by,
          remark:         motorForm.remark,
          motor_variant:  motorForm.motor_variant,
          motors_15l:     prepared15,
          motors_10l:     prepared10,
        },
      ])

    setSaving(false)

    if (e2) {
      setError(e2.message)
    } else {
      setSavedMotor(true)
      // Remove the shared working draft for this (date, variant) so the just-
      // cleared form is not immediately refilled from it by the prefill poll.
      // The permanent record is already in motor_amp_status.
      // Block the debounced motor auto-save + prefill poll from re-creating or
      // re-reading the draft right after we delete it.
      suppressMotorUntil.current = Date.now() + SUPPRESS_MS

      const delMotor = await supabase
        .from('thermopack_motor_draft')
        .delete()
        .eq('running_date', runDate)
        .eq('variant', motorForm.motor_variant)
      if (delMotor.error) console.warn('motor_draft delete failed:', delMotor.error.message)
      // Clear the motor form after a successful save. Inline confirmation
      // (auto-dismisses) is set via savedMotor above.
      clearMotorDraft()
    }
  }

  // Time picker functions
  const openTimePicker = (rowIdx, field) => {
    const key = form.log_variant === '15L' ? 'rows_15l' : 'rows_10l'
    const currentValue = form[key][rowIdx][field] || ''
    
    // Parse existing time if present (HH:MM format)
    if (currentValue && currentValue.includes(':')) {
      const [hours, minutes] = currentValue.split(':')
      const hour24 = parseInt(hours, 10)
      const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24
      const ampm = hour24 >= 12 ? 'PM' : 'AM'
      
      setTempHour(String(hour12).padStart(2, '0'))
      setTempMinute(minutes)
      setTempAmPm(ampm)
    } else {
      setTempHour('12')
      setTempMinute('00')
      setTempAmPm('AM')
    }
    
    setTimePickerTarget({ rowIdx, field })
    setTimePickerOpen(true)
  }

  const closeTimePicker = () => {
    setTimePickerOpen(false)
    setTimePickerTarget(null)
  }

  const confirmTimePicker = () => {
    if (!timePickerTarget) return
    
    const { rowIdx, field } = timePickerTarget
    
    // Convert 12-hour to 24-hour format
    let hour24 = parseInt(tempHour, 10)
    if (tempAmPm === 'PM' && hour24 !== 12) hour24 += 12
    if (tempAmPm === 'AM' && hour24 === 12) hour24 = 0
    
    const timeValue = `${String(hour24).padStart(2, '0')}:${tempMinute}`
    
    // Handle header fields (time_in, time_out)
    if (rowIdx === 'header') {
      set(field, timeValue)
    } else {
      // Handle hourly table fields
      setRow(rowIdx, field, timeValue)
    }
    closeTimePicker()
  }

  // Confirmation modal functions
  const openConfirmation = (action) => {
    switch (action) {
      case 'save_job':
        setConfirmTitle('Save Job Card / जॉब कार्ड सहेजें')
        setConfirmMessage('Are you sure you want to save this Job Card? / क्या आप इस जॉब कार्ड को सहेजना चाहते हैं?')
        break
      case 'reset_job':
        setConfirmTitle('Clear Form / फॉर्म साफ करें')
        setConfirmMessage('Are you sure you want to clear all Thermopack data? This cannot be undone. / क्या आप सभी थर्मोपैक डेटा को साफ करना चाहते हैं? इसे पूर्ववत नहीं किया जा सकता।')
        break
      case 'save_motor':
        setConfirmTitle('Save Motor Status / मोटर स्थिति सहेजें')
        setConfirmMessage('Are you sure you want to save Motor Status? / क्या आप मोटर स्थिति को सहेजना चाहते हैं?')
        break
      case 'reset_motor':
        setConfirmTitle('Clear Form / फॉर्म साफ करें')
        setConfirmMessage('Are you sure you want to clear all Motor data? This cannot be undone. / क्या आप सभी मोटर डेटा को साफ करना चाहते हैं? इसे पूर्ववत नहीं किया जा सकता।')
        break
      default:
        return
    }
    setConfirmAction(action)
    setConfirmOpen(true)
  }

  const closeConfirmation = () => {
    setConfirmOpen(false)
    setConfirmAction(null)
  }

  const confirmAction_proceed = () => {
    switch (confirmAction) {
      case 'save_job':
        handleSubmit({ preventDefault: () => {} })
        break
      case 'reset_job':
        clearFormDraft()
        break
      case 'save_motor':
        handleMotorSubmit({ preventDefault: () => {} })
        break
      case 'reset_motor':
        clearMotorDraft()
        break
      default:
        break
    }
    closeConfirmation()
  }

  return (
    <div className="tjc-wrapper">

      {!isHydrated ? null : (
      <>

      <div className="tjc-title-bar">
        <span className="tjc-title-en">
          Thermopack Job Card
        </span>

        <span className="tjc-title-divider">
          |
        </span>

        <span className="tjc-title-hi">
          थर्मोपैक जॉब कार्ड
        </span>
      </div>

      <form
        className="tjc-form"
      >

        {!supabaseReady && (
          <div className="tjc-config-warning">
            ⚠️ Supabase not connected — add credentials to{' '}
            <code>.env</code>
          </div>
        )}

        {/* ══ SECTION 1: Date + Shift + Operator + Helpers ══ */}
        <div className="tjc-section">
          <div className="op-grid">

            <div className="op-field">
              <div className="cell-mini-label">Date / <span className="hi">तारीख</span></div>
              <input type="date" className="tjc-input"
                value={form.date} onChange={e => set('date', e.target.value)} />
            </div>

            <div className="op-field">
              <div className="cell-mini-label">Shift / <span className="hi">पाली</span></div>
              <select className="tjc-input" value={form.shift} onChange={e => set('shift', e.target.value)}>
                <option value="">— Select —</option>
                <option value="Day">Day / दिन</option>
                <option value="Night">Night / रात</option>
              </select>
            </div>

            <div className="op-field">
              <div className="cell-mini-label">Operator Name/ <span className="hi">ऑपरेटर नाम</span></div>
              <input className="tjc-input" placeholder="Operator"
                value={form.operator} onChange={e => set('operator', e.target.value)} />
            </div>

            <div className="op-field">
              <div className="cell-mini-label">Helper 1 Name/ <span className="hi">हेल्पर १ नाम</span></div>
              <input className="tjc-input" placeholder="Helper 1"
                value={form.helper1} onChange={e => set('helper1', e.target.value)} />
            </div>

            <div className="op-field">
              <div className="cell-mini-label">Helper 2 Name / <span className="hi">हेल्पर २ नाम</span></div>
              <input className="tjc-input" placeholder="Helper 2"
                value={form.helper2} onChange={e => set('helper2', e.target.value)} />
            </div>

            <div className="op-field">
              <div className="cell-mini-label">Helper 3 Name/ <span className="hi">हेल्पर ३ नाम</span></div>
              <input className="tjc-input" placeholder="Helper 3"
                value={form.helper3} onChange={e => set('helper3', e.target.value)} />
            </div>

            <div className="op-field">
              <div className="cell-mini-label">Time In / <span className="hi">समय प्रवेश</span></div>
              <button
                type="button"
                className="tjc-input tjc-time-in-out-btn"
                onClick={() => {
                  const val = form.time_in
                  if (val && val.includes(':')) {
                    const [h, m] = val.split(':')
                    const h24 = parseInt(h, 10)
                    const h12 = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24
                    const ampm = h24 >= 12 ? 'PM' : 'AM'
                    setTempHour(String(h12).padStart(2, '0'))
                    setTempMinute(m)
                    setTempAmPm(ampm)
                  } else {
                    setTempHour('12')
                    setTempMinute('00')
                    setTempAmPm('AM')
                  }
                  setTimePickerTarget({ rowIdx: 'header', field: 'time_in' })
                  setTimePickerOpen(true)
                }}
              >
                🕐 {form.time_in ? (() => {
                  const [h, m] = form.time_in.split(':')
                  const h24 = parseInt(h, 10)
                  const h12 = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24
                  const ampm = h24 >= 12 ? 'PM' : 'AM'
                  return `${String(h12).padStart(2, '0')}:${m} ${ampm}`
                })() : '--:-- -'}
              </button>
            </div>

            <div className="op-field">
              <div className="cell-mini-label">Time Out / <span className="hi">समय बाहर</span></div>
              <button
                type="button"
                className="tjc-input tjc-time-in-out-btn"
                onClick={() => {
                  const val = form.time_out
                  if (val && val.includes(':')) {
                    const [h, m] = val.split(':')
                    const h24 = parseInt(h, 10)
                    const h12 = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24
                    const ampm = h24 >= 12 ? 'PM' : 'AM'
                    setTempHour(String(h12).padStart(2, '0'))
                    setTempMinute(m)
                    setTempAmPm(ampm)
                  } else {
                    setTempHour('12')
                    setTempMinute('00')
                    setTempAmPm('AM')
                  }
                  setTimePickerTarget({ rowIdx: 'header', field: 'time_out' })
                  setTimePickerOpen(true)
                }}
              >
                🕐 {form.time_out ? (() => {
                  const [h, m] = form.time_out.split(':')
                  const h24 = parseInt(h, 10)
                  const h12 = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24
                  const ampm = h24 >= 12 ? 'PM' : 'AM'
                  return `${String(h12).padStart(2, '0')}:${m} ${ampm}`
                })() : '--:-- -'}
              </button>
            </div>

          </div>
        </div>

        {/* ══ SECTION 2: Stock Received ══ */}

        <div className="tjc-section">

          <div className="stock-header">
            Stock Received /{' '}
            <span className="hi">
              प्राप्त स्टॉक
            </span>
          </div>

          <div className="stock-grid">

            <div className="stock-row stock-row-header">

              <div className="stock-label"></div>

              <div className="stock-field stock-col-head">
                Date /{' '}
                <span className="hi">
                  तारीख
                </span>
              </div>

              <div className="stock-field stock-col-head">
                Qty. MT /{' '}
                <span className="hi">
                  मात्रा (मे.टन)
                </span>
              </div>

            </div>

            <div className="stock-row">

              <div className="stock-label">
                Coal /{' '}
                <span className="hi">
                  कोयला
                </span>
              </div>

              <div className="stock-field">

                <div className="cell-mini-label">
                  Date /{' '}
                  <span className="hi">
                    तारीख
                  </span>
                </div>

                <input
                  type="date"
                  className="tjc-input"
                  value={form.coal_date}
                  onChange={e =>
                    set('coal_date', e.target.value)
                  }
                />

              </div>

              <div className="stock-field">

                <div className="cell-mini-label">
                  Qty. MT /{' '}
                  <span className="hi">
                    मात्रा (मे.टन)
                  </span>
                </div>

                <input
                  type="number"
                  className="tjc-input"
                  placeholder="0"
                  value={form.coal_qty}
                  onChange={e =>
                    set('coal_qty', e.target.value)
                  }
                />

              </div>

            </div>

            <div className="stock-row">

              <div className="stock-label">
                Bugass /{' '}
                <span className="hi">
                  भुगैस
                </span>
              </div>

              <div className="stock-field">

                <div className="cell-mini-label">
                  Date /{' '}
                  <span className="hi">
                    तारीख
                  </span>
                </div>

                <input
                  type="date"
                  className="tjc-input"
                  value={form.bugass_date}
                  onChange={e =>
                    set('bugass_date', e.target.value)
                  }
                />

              </div>

              <div className="stock-field">

                <div className="cell-mini-label">
                  Qty. MT /{' '}
                  <span className="hi">
                    मात्रा (मे.टन)
                  </span>
                </div>

                <input
                  type="number"
                  className="tjc-input"
                  placeholder="0"
                  value={form.bugass_qty}
                  onChange={e =>
                    set('bugass_qty', e.target.value)
                  }
                />

              </div>

            </div>

          </div>

        </div>

        {/* ══ SECTION 3: Common Entries (15/10 L kCal) ══ */}

        <div className="tjc-section">

          <div className="stock-header">
            Common Entries (15/10 L kCal) /{' '}
            <span className="hi">
              सामान्य प्रविष्टि
            </span>
          </div>

          {/* ── Fuel Charged row ── */}

          <div className="common-entries-grid">

            <div className="common-entry-field">

              <div className="cell-mini-label">
                Fuel Charged — Coal (MT)
              </div>

              <input
                type="number"
                className="tjc-input"
                placeholder="0"
                value={form.coal_charged}
                onChange={e =>
                  set('coal_charged', e.target.value)
                }
              />

            </div>

            <div className="common-entry-field">

              <div className="cell-mini-label">
                Fuel Charged — Bugass (MT)
              </div>

              <input
                type="number"
                className="tjc-input"
                placeholder="0"
                value={form.bugass_charged}
                onChange={e =>
                  set('bugass_charged', e.target.value)
                }
              />

            </div>

            <div className="common-entry-field">

              <div className="cell-mini-label">
                Diesel (Ltr)
              </div>

              <input
                type="number"
                className="tjc-input"
                placeholder="0"
                value={form.diesel_charged}
                onChange={e =>
                  set('diesel_charged', e.target.value)
                }
              />

            </div>

          </div>

          {/* ── Total Fuel Consumption bar ── */}

          <div className="fuel-total-bar">

            <span className="fuel-total-title">
              Total Fuel Consumption
            </span>

            <div className="fuel-total-items">

              <div className="fuel-total-item">
                <span className="fuel-total-item-label">Coal</span>
                <span className="fuel-total-item-val">
                  {parseFloat(form.coal_charged) || 0} MT
                </span>
              </div>

              <span className="fuel-total-plus">+</span>

              <div className="fuel-total-item">
                <span className="fuel-total-item-label">Bugass</span>
                <span className="fuel-total-item-val">
                  {parseFloat(form.bugass_charged) || 0} MT
                </span>
              </div>

              <span className="fuel-total-equals">=</span>

              <div className="fuel-total-item fuel-total-result">
                <span className="fuel-total-item-label">Total</span>
                <span className="fuel-total-item-val">
                  {(
                    (parseFloat(form.coal_charged) || 0) +
                    (parseFloat(form.bugass_charged) || 0)
                  ).toFixed(2)}
                </span>
              </div>

            </div>

          </div>

        </div>

        {/* ══ SECTION 4: Hourly Log ══ */}

        <div className="tjc-section tjc-log-section">

          {/* ── Variant selector ── */}

          <div className="log-variant-bar">

            <span className="log-variant-label">
              Thermopack Type /{' '}
              <span className="hi">
                प्रकार
              </span>
            </span>

            <div className="log-variant-btns">

              {['15L', '10L'].map(v => (
                <button
                  key={v}
                  type="button"
                  className={`log-variant-btn ${
                    form.log_variant === v
                      ? 'log-variant-active'
                      : ''
                  }`}
                  onClick={() =>
                    set('log_variant', v)
                  }
                >
                  {v === '15L'
                    ? '15 L kCal'
                    : '10 L kCal'}
                </button>
              ))}

            </div>

            <span className="log-variant-badge">
              Hourly Log —{' '}
              {form.log_variant === '15L'
                ? '15 L kCal'
                : '10 L kCal'}
            </span>

          </div>

          <div className="tjc-log-scroll">

            <table className="tjc-log-table">

              <thead>

                <tr>

                  <th
                    className="col-time"
                    rowSpan={2}
                  >
                    Time
                    <br />
                    <span className="hi">
                      समय
                    </span>
                  </th>

                  <th colSpan={2}>
                    Temp
                    <br />
                    <span className="hi">
                      तापमान
                    </span>
                  </th>

                  <th colSpan={3}>
                    Oil Press
                    <br />
                    <span className="hi">
                      तेल दबाव
                    </span>
                  </th>

                  <th rowSpan={2}>
                    Temp Exhaust
                    <br />
                    <span className="hi">
                      एग्जॉस्ट
                    </span>
                  </th>

                  <th rowSpan={2}>
                    Feed Freq.
                    <br />
                    (Hz)
                  </th>

                  <th colSpan={2}>
                    Timing of
                    <br />
                    Bed Cleaning
                  </th>

                  <th rowSpan={2}>
                    Ash/Clinker
                    <br />
                    Wt. (kg)
                  </th>

                  <th rowSpan={2}>
                    Timing of Coil
                    <br />
                    Cleaning by Air
                  </th>

                  <th rowSpan={2}>
                    Operator
                    <br />
                    <span className="hi">
                      ऑपरेटर
                    </span>
                  </th>

                  <th rowSpan={2}>
                    Timestamp
                    <br />
                    <span className="hi">
                      समय टिकट
                    </span>
                  </th>

                  <th rowSpan={2}>
                    Save
                    <br />
                    <span className="hi">
                      सहेजें
                    </span>
                  </th>

                </tr>

                <tr>

                  <th>
                    In
                  </th>

                  <th>
                    Out
                  </th>

                  <th>
                    In
                  </th>

                  <th>
                    Out
                  </th>

                  <th>
                    Level
                  </th>

                  <th>
                    Start
                  </th>

                  <th>
                    Stop
                  </th>

                </tr>

              </thead>

              <tbody>

                {TIME_SLOTS.map((slot, i) => (

                  <tr
                    key={slot}
                    className={
                      activeRows[i] && activeRows[i].saved
                        ? 'row-saved'
                        : ''
                    }
                  >

                    <td className="col-time">
                      {formatSlot(slot)}
                    </td>

                    <td>
                      <input
                        type="number"
                        className="tjc-log-input"
                        placeholder="—"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        value={activeRows[i]?.temp_in || ''}
                        onChange={e =>
                          setRow(
                            i,
                            'temp_in',
                            e.target.value
                          )
                        }
                      />
                      {hasFieldHistory(activeRows[i], 'temp_in') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'temp_in'))}</div>
                          {((activeRows[i].__hist || {})['temp_in'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <input
                        type="number"
                        className="tjc-log-input"
                        placeholder="—"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        value={activeRows[i]?.temp_out || ''}
                        onChange={e =>
                          setRow(
                            i,
                            'temp_out',
                            e.target.value
                          )
                        }
                      />
                      {hasFieldHistory(activeRows[i], 'temp_out') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'temp_out'))}</div>
                          {((activeRows[i].__hist || {})['temp_out'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <input
                        type="number"
                        className="tjc-log-input"
                        placeholder="—"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        value={activeRows[i]?.oil_press_in || ''}
                        onChange={e =>
                          setRow(
                            i,
                            'oil_press_in',
                            e.target.value
                          )
                        }
                      />
                      {hasFieldHistory(activeRows[i], 'oil_press_in') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'oil_press_in'))}</div>
                          {((activeRows[i].__hist || {})['oil_press_in'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <input
                        type="number"
                        className="tjc-log-input"
                        placeholder="—"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        value={activeRows[i]?.oil_press_out || ''}
                        onChange={e =>
                          setRow(
                            i,
                            'oil_press_out',
                            e.target.value
                          )
                        }
                      />
                      {hasFieldHistory(activeRows[i], 'oil_press_out') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'oil_press_out'))}</div>
                          {((activeRows[i].__hist || {})['oil_press_out'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <input
                        type="number"
                        className="tjc-log-input"
                        placeholder="—"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        value={activeRows[i]?.oil_press_level || ''}
                        onChange={e =>
                          setRow(
                            i,
                            'oil_press_level',
                            e.target.value
                          )
                        }
                      />
                      {hasFieldHistory(activeRows[i], 'oil_press_level') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'oil_press_level'))}</div>
                          {((activeRows[i].__hist || {})['oil_press_level'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <input
                        type="number"
                        className="tjc-log-input"
                        placeholder="—"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        value={activeRows[i]?.temp_exhaust || ''}
                        onChange={e =>
                          setRow(
                            i,
                            'temp_exhaust',
                            e.target.value
                          )
                        }
                      />
                      {hasFieldHistory(activeRows[i], 'temp_exhaust') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'temp_exhaust'))}</div>
                          {((activeRows[i].__hist || {})['temp_exhaust'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <input
                        type="number"
                        className="tjc-log-input"
                        placeholder="—"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        value={activeRows[i]?.feed_freq || ''}
                        onChange={e =>
                          setRow(
                            i,
                            'feed_freq',
                            e.target.value
                          )
                        }
                      />
                      {hasFieldHistory(activeRows[i], 'feed_freq') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'feed_freq'))}</div>
                          {((activeRows[i].__hist || {})['feed_freq'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="tjc-log-input tjc-log-time tjc-time-picker-btn"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        onClick={() => openTimePicker(i, 'bed_clean_start')}
                      >
                        🕐 {activeRows[i]?.bed_clean_start
                          ? (() => {
                              const v = activeRows[i].bed_clean_start
                              const [hh, mm] = v.split(':')
                              const h = parseInt(hh, 10)
                              const ampm = h >= 12 ? 'PM' : 'AM'
                              const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
                              return `${String(h12).padStart(2,'0')}:${mm} ${ampm}`
                            })()
                          : '--:-- -'}
                      </button>
                      {hasFieldHistory(activeRows[i], 'bed_clean_start') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'bed_clean_start'))}</div>
                          {((activeRows[i].__hist || {})['bed_clean_start'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="tjc-log-input tjc-log-time tjc-time-picker-btn"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        onClick={() => openTimePicker(i, 'bed_clean_stop')}
                      >
                        🕐 {activeRows[i]?.bed_clean_stop
                          ? (() => {
                              const v = activeRows[i].bed_clean_stop
                              const [hh, mm] = v.split(':')
                              const h = parseInt(hh, 10)
                              const ampm = h >= 12 ? 'PM' : 'AM'
                              const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
                              return `${String(h12).padStart(2,'0')}:${mm} ${ampm}`
                            })()
                          : '--:-- -'}
                      </button>
                      {hasFieldHistory(activeRows[i], 'bed_clean_stop') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'bed_clean_stop'))}</div>
                          {((activeRows[i].__hist || {})['bed_clean_stop'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <input
                        type="number"
                        className="tjc-log-input"
                        placeholder="—"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        value={
                          activeRows[i]?.ash_clinker_wt || ''
                        }
                        onChange={e =>
                          setRow(
                            i,
                            'ash_clinker_wt',
                            e.target.value
                          )
                        }
                      />
                      {hasFieldHistory(activeRows[i], 'ash_clinker_wt') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'ash_clinker_wt'))}</div>
                          {((activeRows[i].__hist || {})['ash_clinker_wt'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="tjc-log-input tjc-log-time tjc-time-picker-btn"
                        disabled={activeRows[i] && activeRows[i].saved && !activeRows[i].editing}
                        onClick={() => openTimePicker(i, 'coil_clean_time')}
                      >
                        {activeRows[i]?.coil_clean_time
                          ? (() => {
                              const v = activeRows[i].coil_clean_time
                              const [hh, mm] = v.split(':')
                              const h = parseInt(hh, 10)
                              const ampm = h >= 12 ? 'PM' : 'AM'
                              const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
                              return `${String(h12).padStart(2,'0')}:${mm} ${ampm}`
                            })()
                          : '--:-- -'}
                      </button>
                      {hasFieldHistory(activeRows[i], 'coil_clean_time') && (
                        <div className="tjc-field-history">
                          <div className="tjc-history-latest">{fmtIstTs(latestFieldEditIso(activeRows[i].__hist || {}, 'coil_clean_time'))}</div>
                          {((activeRows[i].__hist || {})['coil_clean_time'] || []).slice(0, -1).reverse().map((e, k) => (
                            <div key={k} className="tjc-history-prev">
                              Previous: {e && e.v} <span className="tjc-history-time">{fmtIstTs(e && e.ts)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="tjc-op-cell">
                      {activeRows[i] && activeRows[i].saved && activeRows[i].operator
                        ? <span className="tjc-op-name">{activeRows[i].operator}</span>
                        : <span className="ts-empty">—</span>}
                    </td>

                    <td className="ts-cell">

                      {activeRows[i] && activeRows[i].timestamp ? (
                        <span className="ts-badge">
                          {activeRows[i].timestamp}
                        </span>
                      ) : activeRows[i] && activeRows[i].__events && activeRows[i].__events.length > 0 ? (
                        <span className="ts-badge">
                          {buildEventsTrail(activeRows[i].__events)}
                        </span>
                      ) : (
                        <span className="ts-empty">
                          —
                        </span>
                      )}

                    </td>

                    <td className="ts-save-cell">

                      {activeRows[i] && activeRows[i].saved && !activeRows[i].editing ? (
                        // Row is saved and locked - show EDIT button
                        <button
                          type="button"
                          className="row-edit-btn"
                          onClick={() => startEditRow(i)}
                        >
                          ✎ Edit
                        </button>
                      ) : activeRows[i] && activeRows[i].editing ? (
                        // Row is in edit mode - show SAVE button
                        <button
                          type="button"
                          className="row-save-btn"
                          disabled={savingRow === `${form.log_variant}:${i}`}
                          onClick={() => saveRow(i)}
                        >
                          {savingRow === `${form.log_variant}:${i}` ? '…' : '💾 Save'}
                        </button>
                      ) : (
                        // New unsaved row - show SAVE button
                        <button
                          type="button"
                          className="row-save-btn"
                          disabled={savingRow === `${form.log_variant}:${i}`}
                          onClick={() => saveRow(i)}
                        >
                          {savingRow === `${form.log_variant}:${i}` ? '…' : '💾 Save'}
                        </button>
                      )}

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        </div>

        {/* ══ SECTION 5: Physical Form Summary Fields ══ */}

        <div className="tjc-section">

          <div className="stock-header">
            Summary / <span className="hi">सारांश</span>
            <span className="log-variant-badge" style={{marginLeft:'12px',fontSize:'11px'}}>
              {form.log_variant === '15L' ? '15 L kCal' : '10 L kCal'}
            </span>
          </div>

          <div className="common-two-col">

            {/* Left column */}
            <div className="common-col">

              <div className="common-field-row">
                <div className="common-field-label">
                  Outlet Set Temp (°C) / <br /><span className="hi">आउटलेट सेट तापमान</span>
                </div>
                <div className="input-with-unit">
                  <input className="tjc-input" type="text" inputMode="decimal" placeholder="0"
                    value={activeSummary.outlet_set_temp}
                    onChange={e => setSummaryNumeric('outlet_set_temp', e.target.value)} />
                  <span className="input-unit">°C</span>
                </div>
              </div>

              <div className="common-field-row">
                <div className="common-field-label">
                  Expansion Tank Level / <br /><span className="hi">एक्सपेंशन टैंक स्तर</span>
                </div>
                <input className="tjc-input" placeholder=""
                  value={activeSummary.expansion_tank_level}
                  onChange={e => setSummary('expansion_tank_level', e.target.value)} />
              </div>

              <div className="common-field-row">
                <div className="common-field-label">
                  Type of Fuel / <br /><span className="hi">ईंधन का प्रकार</span>
                </div>
                <input className="tjc-input" type="text" placeholder=""
                  value={activeSummary.type_of_fuel}
                  onChange={e => setSummary('type_of_fuel', e.target.value)} />
              </div>

              <div className="common-field-row">
                <div className="common-field-label">
                  Qty. of Fuel Used / <br /><span className="hi">ईंधन की मात्रा</span>
                </div>
                <input className="tjc-input" placeholder=""
                  value={activeSummary.qty_fuel_used}
                  onChange={e => setSummary('qty_fuel_used', e.target.value)} />
              </div>

              <div className="common-field-row">
                <div className="common-field-label">
                  Date of Last Boiler Cleaning / <br /><span className="hi">अंतिम बॉयलर सफाई तारीख</span>
                </div>
                <input className="tjc-input" type="date"
                  value={activeSummary.date_of_last_boiler_cleaning}
                  onChange={e => setSummary('date_of_last_boiler_cleaning', e.target.value)} />
              </div>

            </div>

            {/* Right column */}
            <div className="common-col">

              <div className="common-field-row">
                <div className="common-field-label">
                  Total Running Hrs. / <br /><span className="hi">कुल चलने के घंटे</span>
                </div>
                <input className="tjc-input" type="text" inputMode="decimal" placeholder="0"
                  value={activeSummary.total_running_hrs}
                  onChange={e => setSummaryNumeric('total_running_hrs', e.target.value)} />
              </div>

              <div className="common-field-row">
                <div className="common-field-label">
                  Consumption Per Hrs. / <br /><span className="hi">प्रति घंटा खपत</span>
                </div>
                <input className="tjc-input" type="text" inputMode="decimal" placeholder="0"
                  value={activeSummary.consumption_per_hr}
                  onChange={e => setSummaryNumeric('consumption_per_hr', e.target.value)} />
              </div>

              <div className="common-field-row">
                <div className="common-field-label">
                  Total Consumption (kg) / <br /><span className="hi">कुल खपत (किग्रा)</span>
                </div>
                <input className="tjc-input" type="text" inputMode="decimal" placeholder="0"
                  value={activeSummary.total_consumption}
                  onChange={e => setSummaryNumeric('total_consumption', e.target.value)} />
              </div>

              <div className="common-field-row">
                <div className="common-field-label">
                  Total Clinker Weight (kg) / <br /><span className="hi">कुल क्लिंकर वजन (किग्रा)</span>
                </div>
                <div className="clinker-auto-val">
                  <span className="clinker-auto-num">
                    {totalClinkerWt % 1 === 0 ? totalClinkerWt : totalClinkerWt.toFixed(2)}
                  </span>
                  <span className="clinker-auto-hint">auto / स्वतः</span>
                </div>
              </div>

              <div className="common-field-row">
                <div className="common-field-label">
                  Dryer in Use / <br /><span className="hi">ड्रायर उपयोग में</span>
                </div>
                <select className="tjc-input" value={activeSummary.dryer_in_use}
                  onChange={e => setSummary('dryer_in_use', e.target.value)}>
                  <option value="">Select / चुनें</option>
                  <option value="Old">Old / पुराना</option>
                  <option value="New">New / नया</option>
                </select>
              </div>

            </div>

          </div>

        </div>

        {/* ══ SECTION 6: Remarks ══ */}

        <div className="tjc-section tjc-remarks-section">

          <Label
            en="Remarks"
            hi="टिप्पणी"
          />

          <textarea
            className="tjc-textarea"
            rows={3}
            placeholder="Remarks / टिप्पणी..."
            value={form.remarks}
            onChange={e =>
              set('remarks', e.target.value)
            }
          />

        </div>

        {/* ══ Actions ══ */}

        <div className="tjc-actions">

          {error && (
            <div className="tjc-error">
              Error: {error}
            </div>
          )}

          {savedMain && (
            <div className="tjc-success tjc-toast" role="status">
              ✓ Saved successfully / सफलतापूर्वक सहेजा गया
            </div>
          )}

          {existingSaveForJobCard && savedJobCardInfo && (
            <div className="tjc-warning tjc-toast" role="alert" style={{backgroundColor: '#fff3cd', color: '#856404', borderLeft: '4px solid #ffc107'}}>
              🔒 Data for this date ({savedJobCardInfo.date}) has been saved on {new Date(savedJobCardInfo.timestamp).toLocaleString('en-IN', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}. No further saves allowed.
            </div>
          )}

          <button
            type="button"
            className="tjc-save-btn"
            disabled={saving || existingSaveForJobCard}
            onClick={() => openConfirmation('save_job')}
          >
            {saving
              ? 'Saving…'
              : 'Save Job Card / जॉब कार्ड सहेजें'}
          </button>

          <button
            type="button"
            className="tjc-reset-btn"
            onClick={() => openConfirmation('reset_job')}
          >
            Reset / रीसेट
          </button>

        </div>

      </form>

      {/* ══ COLLAPSIBLE: Running Motor Amp Status ══ */}
      <div className="sc-accordion">

        <button type="button" className="sc-accordion-header"
          onClick={() => setMotorOpen(o => !o)} aria-expanded={motorOpen}>
          <span className="sc-accordion-title">
            Running Motor Amp Status
            <span className="sc-accordion-title-hi"> / रनिंग मोटर एम्प स्थिति</span>
          </span>
          <span className="sc-accordion-icon">{motorOpen ? '▲' : '▼'}</span>
        </button>

        {motorOpen && (
          <form className="sc-form">

            {/* ── Meta ── */}
            <div className="sc-meta-row">
              <div className="sc-meta-field">
                <Label en="Select Date" hi="तारीख चुनें" />
                <input type="date" className="tjc-input"
                  value={motorForm.running_date}
                  onChange={e => setMotorForm(p => ({ ...p, running_date: e.target.value }))} />
              </div>
              <div className="sc-meta-field sc-meta-wide">
                <Label en="Checked By" hi="जाँच की गई" />
                <input className="tjc-input" placeholder="Name / नाम"
                  value={motorForm.checked_by}
                  onChange={e => setMotorForm(p => ({ ...p, checked_by: e.target.value }))} />
              </div>
            </div>

            {/* ── Variant selector (10L / 6L) ── */}
            <div className="log-variant-bar">
              <span className="log-variant-label">
                Thermopack Type / <span className="hi">प्रकार</span>
              </span>
              <div className="log-variant-btns">
                {['15L', '10L'].map(v => (
                  <button key={v} type="button"
                    className={`log-variant-btn ${motorForm.motor_variant === v ? 'log-variant-active' : ''}`}
                    onClick={() => setMotorForm(p => ({ ...p, motor_variant: v }))}>
                    {v === '15L' ? '15 L kCal' : '10 L kCal'}
                  </button>
                ))}
              </div>
              <span className="log-variant-badge">
                Motor Amp — {motorForm.motor_variant === '15L' ? '15 L kCal' : '10 L kCal'}
              </span>
            </div>

            {/* ── Motor table ── */}
            <div className="sc-table-scroll">
              <table className="sc-single-table">
                <thead>
                  <tr>
                    <th>Sr. No.<br /><span className="hi">क्र.सं.</span></th>
                    <th>Motor Name<br /><span className="hi">मोटर नाम</span></th>
                    <th>HP</th>
                    <th>Amp Reading<br /><span className="hi">एम्प रीडिंग</span></th>
                    <th>Status<br /><span className="hi">स्थिति</span></th>
                    <th>Timestamp<br /><span className="hi">समय</span></th>
                  </tr>
                </thead>
                <tbody>
                  {MOTORS.map((motor, mi) => (
                    <tr key={motor.id}
                      className={activeMotors[mi] && activeMotors[mi].saved ? 'row-saved' : ''}>
                      <td className="sc-sr">{motor.id}</td>
                      <td className="sc-motor-name">{motor.name}</td>
                      <td className="sc-hp">{motor.hp}</td>
                      <td className="sc-cell">
                        <input type="text" inputMode="decimal" className="sc-input-wide" placeholder="—"
                          value={activeMotors[mi] ? (activeMotors[mi].val === undefined || activeMotors[mi].val === null ? '' : String(activeMotors[mi].val)) : ''}
                          onChange={e => setMotorCell(mi, 'val', e.target.value)} />
                      </td>
                      <td className="sc-cell sc-stop-cell">
                        <select className="sc-stop-select-wide"
                          value={activeMotors[mi] ? (activeMotors[mi].stop || '') : ''}
                          onChange={e => setMotorCell(mi, 'stop', e.target.value)}>
                          <option value="">—</option>
                          <option value="STOP">STOP</option>
                          <option value="OK">OK</option>
                        </select>
                      </td>
                      <td className="ts-cell">
                        {activeMotors[mi] && activeMotors[mi].timestamp
                          ? <span className="ts-badge">{activeMotors[mi].timestamp}</span>
                          : <span className="ts-empty">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="sc-bottom">
              <div className="sc-remark-field">
                <Label en="Remark" hi="टिप्पणी" />
                <input className="tjc-input" placeholder="Remark / टिप्पणी"
                  value={motorForm.remark}
                  onChange={e => setMotorForm(p => ({ ...p, remark: e.target.value }))} />
              </div>
              <div className="tjc-actions sc-actions">
                {savedMotor && <div className="tjc-success tjc-toast" role="status">✓ Saved successfully / सफलतापूर्वक सहेजा गया</div>}
                {existingSaveForMotor && savedMotorInfo && (
                  <div className="tjc-warning tjc-toast" role="alert" style={{backgroundColor: '#fff3cd', color: '#856404', borderLeft: '4px solid #ffc107'}}>
                    🔒 Motor data for this date ({savedMotorInfo.date}) has been saved on {new Date(savedMotorInfo.timestamp).toLocaleString('en-IN', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}. No further saves allowed.
                  </div>
                )}
                <button type="button" className="tjc-save-btn" disabled={saving || existingSaveForMotor}
                  onClick={() => openConfirmation('save_motor')}>
                  {saving ? 'Saving…' : 'Save Motor Status / मोटर स्थिति सहेजें'}
                </button>
                <button type="button" className="tjc-reset-btn"
                  onClick={() => openConfirmation('reset_motor')}>
                  Reset / रीसेट
                </button>
              </div>
            </div>

          </form>
        )}

      </div>

      {/* ── Confirmation Modal ── */}
      {confirmOpen && (
        <div className="tjc-confirm-overlay" onClick={closeConfirmation}>
          <div className="tjc-confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="tjc-confirm-header">
              <span className="tjc-confirm-icon">⚠️</span>
              <span className="tjc-confirm-title">{confirmTitle}</span>
            </div>
            <div className="tjc-confirm-body">
              <p>{confirmMessage}</p>
            </div>
            <div className="tjc-confirm-footer">
              <button type="button" className="tjc-confirm-cancel" onClick={closeConfirmation}>
                No / नहीं
              </button>
              <button type="button" className="tjc-confirm-ok" onClick={confirmAction_proceed}>
                Yes / हाँ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Time Picker Modal ── */}
      {timePickerOpen && (
        <div className="tjc-timepicker-overlay" onClick={closeTimePicker}>
          <div className="tjc-timepicker-modal" onClick={e => e.stopPropagation()}>
            <div className="tjc-timepicker-header">
              <span className="tjc-timepicker-icon">🕐</span>
              <span className="tjc-timepicker-title">Select Time / <span className="hi">समय चुनें</span></span>
            </div>
            <div className="tjc-timepicker-body">
              <div className="tjc-timepicker-col">
                <div className="tjc-timepicker-col-label">Hour</div>
                <select
                  className="tjc-timepicker-select"
                  value={tempHour}
                  onChange={e => setTempHour(e.target.value)}
                >
                  {Array.from({ length: 12 }, (_, k) => {
                    const h = String(k + 1).padStart(2, '0')
                    return <option key={h} value={h}>{h}</option>
                  })}
                </select>
              </div>
              <div className="tjc-timepicker-col">
                <div className="tjc-timepicker-col-label">Minute</div>
                <select
                  className="tjc-timepicker-select"
                  value={tempMinute}
                  onChange={e => setTempMinute(e.target.value)}
                >
                  {Array.from({ length: 60 }, (_, k) => {
                    const m = String(k).padStart(2, '0')
                    return <option key={m} value={m}>{m}</option>
                  })}
                </select>
              </div>
              <div className="tjc-timepicker-col">
                <div className="tjc-timepicker-col-label">AM / PM</div>
                <div className="tjc-timepicker-ampm">
                  <button
                    type="button"
                    className={`tjc-timepicker-ampm-btn ${tempAmPm === 'AM' ? 'active' : ''}`}
                    onClick={() => setTempAmPm('AM')}
                  >AM</button>
                  <button
                    type="button"
                    className={`tjc-timepicker-ampm-btn ${tempAmPm === 'PM' ? 'active' : ''}`}
                    onClick={() => setTempAmPm('PM')}
                  >PM</button>
                </div>
              </div>
            </div>
            <div className="tjc-timepicker-footer">
              <button type="button" className="tjc-timepicker-cancel" onClick={closeTimePicker}>Cancel</button>
              <button type="button" className="tjc-timepicker-ok" onClick={confirmTimePicker}>OK</button>
            </div>
          </div>
        </div>
      )}

      </>
      )}

    </div>
  )
}