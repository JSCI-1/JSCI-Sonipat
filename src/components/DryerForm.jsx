'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { computeDryerTotals } from '../utils/dryerTotals.js'
import './DryerForm.css'

const TIME_SLOTS = [
  '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00',
  '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00',
  '00:00', '01:00', '02:00', '03:00', '04:00', '05:00', '06:00', '07:00',
]

const DAY_SHIFT_HOURS = new Set([
  '08:00', '09:00', '10:00', '11:00', '12:00', '13:00',
  '14:00', '15:00', '16:00', '17:00', '18:00', '19:00',
])

const KG_INPUT_FIELDS = ['bags_per_hr', 'bag_size_wt', 'bags_per_hr_50', 'bag_size_wt_50']

const MAINTENANCE_OPTIONS = [
  { key: 'shifter_screen', label: 'Shifter-Screen Cleaning' },
  { key: 'atomizer_water', label: 'Running the Atomizer on Water' },
]

const CAL_SENSORS = [
  { key: 'inlet', label: 'Inlet', labelHi: 'इनलेट' },
  { key: 'outlet', label: 'Outlet', labelHi: 'आउटलेट' },
  { key: 'ifbd', label: 'IFBD', labelHi: 'आईएफबीडी' },
  { key: 'fbd', label: 'FBD', labelHi: 'एफबीडी' },
  { key: 'chamber', label: 'Chamber', labelHi: 'चैम्बर' },
]

const PROD_PARTS = [
  { key: 'fine_powder', label: 'Fine Powder' },
  { key: 'crust_papadi', label: 'Crust (Papadi)' },
  { key: 'startup_25', label: 'Startup – 25 kg', auto: true },
  { key: 'startup_50', label: 'Startup – 50/1000 kg', auto: true },
  { key: 'packed_production_25', label: 'Packed Production – 25 kg', auto: true },
  { key: 'packed_production_50', label: 'Packed Production – 50/1000 kg', auto: true },
]

const AUTO_PROD_KEYS = PROD_PARTS.filter(p => p.auto).map(p => p.key)
const STARTUP_RE = /start[\s-]*up/i

const BLOWERS = [
  { label: 'ID Blower', labelHi: 'आईडी ब्लोअर', dp: 'id_blower_dp', mr: 'id_blower_mr' },
  { label: 'FD Blower', labelHi: 'एफडी ब्लोअर', dp: 'fd_blower_dp', mr: 'fd_blower_mr' },
  { label: 'IFBD', labelHi: 'आईएफबीडी', dp: 'ifbd_dp', mr: 'ifbd_mr' },
  { label: 'FBD %', labelHi: 'एफबीडी %', dp: 'fbd_pct_dp', mr: 'fbd_pct_mr' },
]

function shiftForHour(hour) {
  return DAY_SHIFT_HOURS.has(hour) ? 'Day' : 'Night'
}

function computeKgPerHr(row) {
  const blank = KG_INPUT_FIELDS.every(f => String(row[f] ?? '').trim() === '')
  if (blank) return ''
  const n = f => {
    const v = parseFloat(row[f])
    return isNaN(v) ? 0 : v
  }
  const kg = n('bags_per_hr') * n('bag_size_wt') + n('bags_per_hr_50') * n('bag_size_wt_50')
  return String(Math.round(kg * 1000) / 1000)
}

function stamp12hr() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

function emptyRow() {
  return {
    temp_inlet: '',
    temp_outlet: '',
    temp_actual: '',
    temp_fbd1: '',
    temp_fbd2: '',
    temp_chamber: '',
    atomizer_freq: '',
    feed_fc: '',
    c_pressure: '',
    pressure: '',
    pt_temp: '',
    batch_no: '',
    bags_per_hr: '',
    bag_size_wt: '',
    bags_per_hr_50: '',
    bag_size_wt_50: '',
    kg_per_hr: '',
    colour: '',
    id_frequency: '',
    remarks: '',
    operator_name: '',
    maintenance: { shifter_screen: '', atomizer_water: '' },
    timestamp: '',
    saved: false,
    __ts: {},
  }
}

function emptyForm(dryerType) {
  return {
    dryer_type: dryerType,
    date: '',
    shift: '',
    id_blower_dp: '',
    id_blower_mr: '',
    fd_blower_dp: '',
    fd_blower_mr: '',
    ifbd_dp: '',
    ifbd_mr: '',
    fbd_pct_dp: '',
    fbd_pct_mr: '',
    batch_no: '',
    calibration_due: '',
    cal_inlet_temp: '',
    cal_inlet_sensor: '',
    cal_outlet_temp: '',
    cal_outlet_sensor: '',
    cal_ifbd_temp: '',
    cal_ifbd_sensor: '',
    cal_fbd_temp: '',
    cal_fbd_sensor: '',
    cal_chamber_temp: '',
    cal_chamber_sensor: '',
    fine_powder_bags: '',
    fine_powder_qty: '',
    crust_papadi_bags: '',
    crust_papadi_qty: '',
    startup_bags: '',
    startup_qty: '',
    packed_production_bags: '',
    packed_production_qty: '',
    startup_25_bags: '',
    startup_25_qty: '',
    startup_25: '',
    startup_25_qty_manual: false,
    startup_50_bags: '',
    startup_50_qty: '',
    startup_50: '',
    startup_50_qty_manual: false,
    packed_production_25_bags: '',
    packed_production_25_qty: '',
    packed_production_25: '',
    packed_production_25_qty_manual: false,
    packed_production_50_bags: '',
    packed_production_50_qty: '',
    packed_production_50: '',
    packed_production_50_qty_manual: false,
    fine_powder: '',
    crust_papadi: '',
    startup: '',
    packed_production: '',
    total_production: '',
    incharge: '',
    operator: '',
    rows: TIME_SLOTS.map(() => emptyRow()),
    __ts: {},
  }
}

function isStartupHour(row) {
  return STARTUP_RE.test(String((row && row.batch_no) || ''))
}

function mostCommonSize(sizes) {
  const counts = {}
  sizes.forEach(s => { counts[s] = (counts[s] || 0) + 1 })
  let best = '', bestN = 0
  Object.keys(counts).forEach(s => { if (counts[s] > bestN) { best = s; bestN = counts[s] } })
  return best
}

function computeAutoProduction(rows) {
  const acc = {}
  AUTO_PROD_KEYS.forEach(k => { acc[k] = { sum: 0, any: false, sizes: [] } })
  ;(rows || []).forEach(r => {
    if (!r) return
    const group = isStartupHour(r) ? 'startup' : 'packed_production'
    ;[['25', 'bags_per_hr', 'bag_size_wt'], ['50', 'bags_per_hr_50', 'bag_size_wt_50']].forEach(([size, bagsF, sizeF]) => {
      const b = parseFloat(r[bagsF])
      if (!Number.isFinite(b)) return
      const a = acc[`${group}_${size}`]
      a.sum += b
      a.any = true
      const s = parseFloat(r[sizeF])
      if (Number.isFinite(s) && s > 0) a.sizes.push(String(s))
    })
  })
  const out = {}
  AUTO_PROD_KEYS.forEach(k => {
    const a = acc[k]
    let size = mostCommonSize(a.sizes)
    if (!size && a.any && k.endsWith('_25')) size = '25'
    out[k] = {
      bags: a.any ? String(Math.round(a.sum * 1000) / 1000) : '',
      size,
      mixed: new Set(a.sizes).size > 1,
    }
  })
  return out
}

function sumParts(a, b) {
  const x = parseFloat(a), y = parseFloat(b)
  if (!Number.isFinite(x) && !Number.isFinite(y)) return ''
  return String(+((Number.isFinite(x) ? x : 0) + (Number.isFinite(y) ? y : 0)).toFixed(2))
}

function computeProdPart(bags, qty) {
  const b = parseFloat(bags)
  const q = parseFloat(qty)
  if (!Number.isFinite(b) || !Number.isFinite(q)) return ''
  return String(+(b * q).toFixed(2))
}

function computeTotalProduction(form) {
  var parts = ['fine_powder', 'crust_papadi', 'startup', 'packed_production']
  var sum = 0
  var any = false
  parts.forEach(function (k) {
    var n = parseFloat(form[k])
    if (Number.isFinite(n)) { sum += n; any = true }
  })
  return any ? +sum.toFixed(2) : null
}

function normalizeForm(raw, dryerType) {
  const base = emptyForm(dryerType)
  if (!raw || typeof raw !== 'object') return base
  const merged = { ...base, ...raw, dryer_type: raw.dryer_type || dryerType }
  merged.__ts = (raw.__ts && typeof raw.__ts === 'object' && !Array.isArray(raw.__ts))
    ? raw.__ts
    : {}
  const rawRows = Array.isArray(raw.rows) ? raw.rows : []
  merged.rows = TIME_SLOTS.map((_, i) => {
    const r = rawRows[i]
    const row = (r && typeof r === 'object' && !Array.isArray(r))
      ? { ...emptyRow(), ...r }
      : emptyRow()
    row.maintenance = (row.maintenance && typeof row.maintenance === 'object' && !Array.isArray(row.maintenance))
      ? { shifter_screen: '', atomizer_water: '', ...row.maintenance }
      : { shifter_screen: '', atomizer_water: '' }
    row.__ts = (row.__ts && typeof row.__ts === 'object' && !Array.isArray(row.__ts))
      ? row.__ts
      : {}
    return row
  })
  return merged
}

export default function DryerForm({ dryerType, label, labelHi, onBack, userName }) {
  const userName_local = userName || 'Test Operator'
  const [form, setForm] = useState(() => emptyForm(dryerType))
  const [lastActiveHour, setLastActiveHour] = useState('')
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef(null)
  const [rowEditing, setRowEditing] = useState({})
  const rowTouchedRef = useRef({})

  const safeForm = normalizeForm(form, dryerType)

  const shift = lastActiveHour ? shiftForHour(lastActiveHour) : 'Day'

  const kgTotal = (() => {
    let sum = 0, any = false
    safeForm.rows.forEach(r => {
      const v = parseFloat(r.kg_per_hr)
      if (!isNaN(v)) { sum += v; any = true }
    })
    return any ? String(Math.round(sum * 1000) / 1000) : ''
  })()

  const bagTotals = computeDryerTotals(safeForm.rows)

  function showToast(message) {
    setToast(message)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(''), 3000)
  }

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
  }, [])

  function stampTs(prevVal, nextVal, prevIso) {
    const was = (prevVal ?? '').toString().trim()
    const now = (nextVal ?? '').toString().trim()
    if (now === '') return undefined
    if (was === now && prevIso) return prevIso
    return new Date().toISOString()
  }

  const set = (k, v) => {
    setForm(p => {
      const prevTs = p.__ts || {}
      const iso = stampTs(p[k], v, prevTs[k])
      const nextTs = { ...prevTs }
      if (iso === undefined) delete nextTs[k]; else nextTs[k] = iso
      return { ...p, [k]: v, __ts: nextTs }
    })
  }

  const setProd = (key, field, v) => {
    const inputKey = `${key}_${field}`
    setForm(p => {
      const prevTs = p.__ts || {}
      const nextTs = { ...prevTs }
      const stamp = (k, oldV, newV) => {
        const iso = stampTs(oldV, newV, prevTs[k])
        if (iso === undefined) delete nextTs[k]; else nextTs[k] = iso
      }
      const next = { ...p, [inputKey]: v }
      next[key] = computeProdPart(next[`${key}_bags`], next[`${key}_qty`])
      stamp(inputKey, p[inputKey], v)
      stamp(key, p[key], next[key])
      if (AUTO_PROD_KEYS.includes(key) && field === 'qty') {
        next[`${key}_qty_manual`] = String(v ?? '').trim() !== ''
      }
      next.__ts = nextTs
      return AUTO_PROD_KEYS.includes(key) ? applyAutoProd(next) : next
    })
  }

  function applyAutoProd(p) {
    const auto = computeAutoProduction(p.rows)
    const next = { ...p }
    const prevTs = p.__ts || {}
    const nextTs = { ...prevTs }
    let changed = false
    const put = (k, v) => {
      if ((next[k] ?? '') === v) return
      const iso = stampTs(next[k], v, prevTs[k])
      if (iso === undefined) delete nextTs[k]; else nextTs[k] = iso
      next[k] = v
      changed = true
    }
    AUTO_PROD_KEYS.forEach(k => {
      put(`${k}_bags`, auto[k].bags)
      if (!next[`${k}_qty_manual`]) put(`${k}_qty`, auto[k].size)
      put(k, computeProdPart(next[`${k}_bags`], next[`${k}_qty`]))
    })
    ;['startup', 'packed_production'].forEach(g => {
      put(g, sumParts(next[`${g}_25`], next[`${g}_50`]))
      put(`${g}_bags`, sumParts(next[`${g}_25_bags`], next[`${g}_50_bags`]))
      put(`${g}_qty`, '')
    })
    if (!changed) return p
    next.__ts = nextTs
    return next
  }

  const autoProd = computeAutoProduction(safeForm.rows)
  const autoProdKey = JSON.stringify(autoProd)
  useEffect(() => {
    setForm(p => applyAutoProd(p))
  }, [autoProdKey])

  const setRow = (i, field, val) => {
    if (rowEditing[i]) {
      const cur = rowTouchedRef.current[i] || new Set()
      cur.add(field)
      if (KG_INPUT_FIELDS.includes(field)) cur.add('kg_per_hr')
      rowTouchedRef.current[i] = cur
    }
    setLastActiveHour(TIME_SLOTS[i])
    setForm(p => {
      const nextRows = p.rows.map((r, idx) => {
        if (idx !== i) return r
        const prevTs = r.__ts || {}
        const iso = stampTs(r[field], val, prevTs[field])
        const nextTs = { ...prevTs }
        if (iso === undefined) delete nextTs[field]; else nextTs[field] = iso
        const next = {
          ...r,
          [field]: val,
          __ts: nextTs,
          saved: false,
        }
        if (KG_INPUT_FIELDS.includes(field)) {
          const kg = computeKgPerHr(next)
          const kgIso = stampTs(r.kg_per_hr, kg, prevTs.kg_per_hr)
          if (kgIso === undefined) delete nextTs.kg_per_hr; else nextTs.kg_per_hr = kgIso
          next.kg_per_hr = kg
        }
        return next
      })
      return { ...p, rows: nextRows }
    })
  }

  const handleSaveRow = (rowIndex) => {
    setForm(p => {
      const nextRows = p.rows.map((r, idx) => {
        if (idx !== rowIndex) return r
        return {
          ...r,
          operator_name: userName_local,
          timestamp: stamp12hr(),
          saved: true,
        }
      })
      return { ...p, rows: nextRows }
    })
    showToast(`Row ${TIME_SLOTS[rowIndex]} saved successfully`)
  }

  const handleMaintenanceChange = (rowIndex, optionKey, checked) => {
    setForm(p => {
      const nextRows = p.rows.map((r, idx) => {
        if (idx !== rowIndex) return r
        const nextMaint = { ...r.maintenance }
        nextMaint[optionKey] = checked ? new Date().toISOString() : ''
        return { ...r, maintenance: nextMaint, saved: false }
      })
      return { ...p, rows: nextRows }
    })
  }

  const handleSaveLog = () => {
    const hasData = safeForm.rows.some(r => {
      return (r.temp_inlet || r.temp_outlet || r.batch_no || r.remarks || r.colour)
    })
    if (!hasData) {
      showToast('Please fill at least one row before saving')
      return
    }
    showToast('Log sheet saved successfully (state only)')
  }

  const handleEditRow = (rowIndex) => {
    setRowEditing(p => ({ ...p, [rowIndex]: true }))
    rowTouchedRef.current[rowIndex] = new Set()
  }

  const handleSaveRowChanges = (rowIndex) => {
    setRowEditing(p => ({ ...p, [rowIndex]: false }))
    handleSaveRow(rowIndex)
  }

  const handleCancelRowEdit = (rowIndex) => {
    setRowEditing(p => ({ ...p, [rowIndex]: false }))
    rowTouchedRef.current[rowIndex] = new Set()
  }

  return (
    <>
      <div className="dr-form-wrapper">
        {/* Title Bar */}
        <div className="dr-title-bar">
          <button type="button" className="dr-back-btn" onClick={onBack}>
            ← Back / वापस
          </button>
          <div className="dr-title-main">
            {label}
            <br />
            <span className="dr-title-hi">{labelHi} — लॉग शीट</span>
          </div>
        </div>

        {/* Meta Bar */}
        <div className="dr-meta-bar">
          <div className="dr-meta-field">
            <label className="dr-label">Date / तारीख</label>
            <input
              type="date"
              className="dr-input"
              value={form.date}
              onChange={e => set('date', e.target.value)}
            />
          </div>
          <div className="dr-meta-field">
            <label className="dr-label">Shift / शिफ्ट</label>
            <div className="dr-shift-auto">{shift}</div>
          </div>
          <div className="dr-meta-field">
            <label className="dr-label">Batch No. / बैच नंबर</label>
            <input
              type="text"
              className="dr-input"
              value={form.batch_no}
              onChange={e => set('batch_no', e.target.value)}
            />
          </div>
          <div className="dr-meta-field">
            <label className="dr-label">Calibration Due / अंशांकन बकाया</label>
            <input
              type="date"
              className="dr-input"
              value={form.calibration_due}
              onChange={e => set('calibration_due', e.target.value)}
            />
          </div>
        </div>

        {/* Blower Settings Bar */}
        <div className="dr-blower-bar">
          {BLOWERS.map(blower => (
            <div key={blower.dp} className="dr-blower-card">
              <div className="dr-blower-title">
                {blower.label}
                <span className="dr-blower-hi">{blower.labelHi}</span>
              </div>
              <div className="dr-blower-row">
                <span className="dr-blower-sub">DP</span>
                <input
                  type="number"
                  className="dr-input dr-input-sm"
                  value={form[blower.dp]}
                  onChange={e => set(blower.dp, e.target.value)}
                />
              </div>
              <div className="dr-blower-row">
                <span className="dr-blower-sub">MR</span>
                <input
                  type="number"
                  className="dr-input dr-input-sm"
                  value={form[blower.mr]}
                  onChange={e => set(blower.mr, e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Hourly Log Table */}
        <div className="dr-table-section">
          <div className="dr-table-scroll">
            <table className="dr-table">
              <colgroup>
                <col className="dr-col-time" />
                <col className="dr-col-temp" />
                <col className="dr-col-temp" />
                <col className="dr-col-temp" />
                <col className="dr-col-temp" />
                <col className="dr-col-temp" />
                <col className="dr-col-temp" />
                <col className="dr-col-normal" />
                <col className="dr-col-normal" />
                <col className="dr-col-normal" />
                <col className="dr-col-normal" />
                <col className="dr-col-normal" />
                <col className="dr-col-text" />
                <col className="dr-col-normal" />
                <col className="dr-col-normal" />
                <col className="dr-col-normal" />
                <col className="dr-col-normal" />
                <col className="dr-col-normal" />
                <col className="dr-col-normal" />
                <col className="dr-col-text" />
                <col className="dr-col-text" />
                <col className="dr-col-remarks" />
                <col className="dr-col-text" />
                <col className="dr-col-normal" />
                <col className="dr-col-timestamp" />
                <col className="dr-col-save" />
              </colgroup>
              <thead>
                <tr className="dr-thead-r1">
                  <th className="dr-th-time">Time</th>
                  <th colSpan="3" className="dr-temperature-group">Temperature (°C)</th>
                  <th colSpan="3" className="dr-temperature-group">Temperature (°C)</th>
                  <th>Atomizer Freq</th>
                  <th>Feed F.C.</th>
                  <th>C.Pressure</th>
                  <th>Pressure</th>
                  <th>Pt Temp</th>
                  <th>Batch No.</th>
                  <th>Bags/Hr 25kg</th>
                  <th>Bag Wt 25kg</th>
                  <th>Bags/Hr 50</th>
                  <th>Bag Wt 50</th>
                  <th>Kg./Hour</th>
                  <th>Colour</th>
                  <th>ID Freq</th>
                  <th>Remarks</th>
                  <th>Operator</th>
                  <th>Maint.</th>
                  <th>Time</th>
                  <th>Save</th>
                </tr>
                <tr className="dr-thead-r2">
                  <th className="dr-th-time">HH:MM</th>
                  <th className="dr-temp-subheader">Inlet</th>
                  <th className="dr-temp-subheader">Outlet</th>
                  <th className="dr-temp-subheader">Actual</th>
                  <th className="dr-temp-subheader">IFBD</th>
                  <th className="dr-temp-subheader">FBD</th>
                  <th className="dr-temp-subheader">Chamber</th>
                  <th colSpan="12">—</th>
                  <th colSpan="7">—</th>
                </tr>
              </thead>
              <tbody>
                {TIME_SLOTS.map((time, i) => {
                  const row = safeForm.rows[i] || emptyRow()
                  const isAlt = i % 2 === 1
                  return (
                    <tr key={i} className={isAlt ? 'dr-tr-alt' : ''}>
                      <td className="dr-td-time">{time}</td>
                      <td><input
                        type="number"
                        className="dr-cell-input dr-temp-input"
                        disabled={row.saved}
                        value={row.temp_inlet}
                        onChange={e => setRow(i, 'temp_inlet', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input dr-temp-input"
                        disabled={row.saved}
                        value={row.temp_outlet}
                        onChange={e => setRow(i, 'temp_outlet', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input dr-temp-input"
                        disabled={row.saved}
                        value={row.temp_actual}
                        onChange={e => setRow(i, 'temp_actual', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input dr-temp-input"
                        disabled={row.saved}
                        value={row.temp_fbd1}
                        onChange={e => setRow(i, 'temp_fbd1', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input dr-temp-input"
                        disabled={row.saved}
                        value={row.temp_fbd2}
                        onChange={e => setRow(i, 'temp_fbd2', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input dr-temp-input"
                        disabled={row.saved}
                        value={row.temp_chamber}
                        onChange={e => setRow(i, 'temp_chamber', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.atomizer_freq}
                        onChange={e => setRow(i, 'atomizer_freq', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.feed_fc}
                        onChange={e => setRow(i, 'feed_fc', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.c_pressure}
                        onChange={e => setRow(i, 'c_pressure', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.pressure}
                        onChange={e => setRow(i, 'pressure', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.pt_temp}
                        onChange={e => setRow(i, 'pt_temp', e.target.value)}
                      /></td>
                      <td><input
                        type="text"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.batch_no}
                        onChange={e => setRow(i, 'batch_no', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.bags_per_hr}
                        onChange={e => setRow(i, 'bags_per_hr', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.bag_size_wt}
                        onChange={e => setRow(i, 'bag_size_wt', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.bags_per_hr_50}
                        onChange={e => setRow(i, 'bags_per_hr_50', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.bag_size_wt_50}
                        onChange={e => setRow(i, 'bag_size_wt_50', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled
                        value={row.kg_per_hr}
                      /></td>
                      <td><input
                        type="text"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.colour}
                        onChange={e => setRow(i, 'colour', e.target.value)}
                      /></td>
                      <td><input
                        type="number"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.id_frequency}
                        onChange={e => setRow(i, 'id_frequency', e.target.value)}
                      /></td>
                      <td><input
                        type="text"
                        className="dr-cell-input"
                        disabled={row.saved}
                        value={row.remarks}
                        onChange={e => setRow(i, 'remarks', e.target.value)}
                      /></td>
                      <td className="dr-td-operator">
                        {row.operator_name ? (
                          <span className="dr-operator-badge">{row.operator_name}</span>
                        ) : (
                          <span style={{ color: '#ccc', fontSize: '11px' }}>—</span>
                        )}
                      </td>
                      <td className="dr-td-maint">
                        {MAINTENANCE_OPTIONS.map(opt => (
                          <div key={opt.key} className="dr-maint-opt">
                            <input
                              type="checkbox"
                              checked={!!row.maintenance[opt.key]}
                              onChange={e => handleMaintenanceChange(i, opt.key, e.target.checked)}
                              disabled={row.saved}
                            />
                            <label className="dr-maint-label">{opt.label}</label>
                            {row.maintenance[opt.key] && (
                              <span className="dr-maint-time">
                                {new Date(row.maintenance[opt.key]).toLocaleTimeString('en-IN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true,
                                })}
                              </span>
                            )}
                          </div>
                        ))}
                      </td>
                      <td className="dr-td-ts">
                        {row.timestamp ? (
                          <span className="dr-ts-badge">{row.timestamp}</span>
                        ) : (
                          <span className="dr-ts-empty">—</span>
                        )}
                      </td>
                      <td className="dr-td-save">
                        {rowEditing[i] ? (
                          <>
                            <button
                              className="dr-row-save-btn"
                              onClick={() => handleSaveRowChanges(i)}
                              style={{ marginRight: '4px' }}
                            >
                              ✓ Save
                            </button>
                            <button
                              className="dr-row-save-btn"
                              onClick={() => handleCancelRowEdit(i)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            {row.saved ? (
                              <button className="dr-row-save-btn" disabled>✓</button>
                            ) : (
                              <>
                                <button
                                  className="dr-row-save-btn"
                                  onClick={() => handleSaveRow(i)}
                                  style={{ marginRight: '4px' }}
                                >
                                  💾
                                </button>
                                <button
                                  className="dr-row-save-btn"
                                  onClick={() => handleEditRow(i)}
                                >
                                  ✎
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Calibration Section */}
        <div className="dr-footer-bar">
          <div className="dr-footer-field dr-footer-cal">
            <details className="dr-cal-details">
              <summary className="dr-cal-summary">Calibration Sensors</summary>
              <table className="dr-cal-table">
                <thead>
                  <tr>
                    <th>Sensor</th>
                    <th>Temp (°C)</th>
                    <th>Sensor ID</th>
                  </tr>
                </thead>
                <tbody>
                  {CAL_SENSORS.map(sensor => (
                    <tr key={sensor.key}>
                      <td className="dr-cal-label">
                        {sensor.label} <span className="dr-label-hi">({sensor.labelHi})</span>
                      </td>
                      <td>
                        <input
                          type="number"
                          className="dr-cal-input"
                          value={form[`cal_${sensor.key}_temp`]}
                          onChange={e => set(`cal_${sensor.key}_temp`, e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="dr-cal-input"
                          value={form[`cal_${sensor.key}_sensor`]}
                          onChange={e => set(`cal_${sensor.key}_sensor`, e.target.value)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </div>
        </div>

        {/* Production Breakdown Section */}
        <div className="dr-footer-bar">
          <div className="dr-footer-field">
            <div style={{ fontSize: '12px', fontWeight: '700', color: '#6b4a2b' }}>
              Production Breakdown
            </div>
            <div className="dr-prod-grid">
              <div className="dr-prod-head">
                <div className="dr-prod-head-cell">Type / प्रकार</div>
                <div className="dr-prod-head-cell">No. of Bags</div>
                <div className="dr-prod-head-cell">Quantity (kg)</div>
                <div className="dr-prod-head-cell">Total (kg)</div>
              </div>
              {PROD_PARTS.map(part => (
                <div key={part.key} className="dr-prod-row">
                  <div className="dr-prod-name">{part.label}</div>
                  <input
                    type="number"
                    className="dr-prod-input"
                    disabled={part.auto}
                    value={form[`${part.key}_bags`]}
                    onChange={e => !part.auto && setProd(part.key, 'bags', e.target.value)}
                  />
                  <input
                    type="number"
                    className="dr-prod-input"
                    value={form[`${part.key}_qty`]}
                    onChange={e => setProd(part.key, 'qty', e.target.value)}
                  />
                  <input
                    type="number"
                    className="dr-prod-input dr-prod-total"
                    disabled
                    value={form[part.key]}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Total Production Formula Bar */}
        <div className="dr-footer-bar">
          <div className="dr-footer-field dr-footer-total">
            <div style={{ fontSize: '12px', fontWeight: '700', color: '#6b4a2b', marginBottom: '4px' }}>
              Total Production of the Day
            </div>
            <div className="dr-total-formula">
              <div className="dr-total-part">
                <div className="dr-total-part-label">Fine Powder</div>
                <input
                  type="number"
                  className="dr-total-input"
                  disabled
                  value={form.fine_powder}
                />
              </div>
              <div className="dr-total-part">
                <div className="dr-total-part-label">Crust (Papadi)</div>
                <input
                  type="number"
                  className="dr-total-input"
                  disabled
                  value={form.crust_papadi}
                />
              </div>
              <div className="dr-total-part">
                <div className="dr-total-part-label">Startup</div>
                <input
                  type="number"
                  className="dr-total-input"
                  disabled
                  value={form.startup}
                />
              </div>
              <div className="dr-total-part">
                <div className="dr-total-part-label">Packed Prod</div>
                <input
                  type="number"
                  className="dr-total-input"
                  disabled
                  value={form.packed_production}
                />
              </div>
              <div style={{ fontSize: '24px', fontWeight: '700', color: '#b85c2c', paddingBottom: '10px' }}>+</div>
              <div className="dr-total-result">
                <div className="dr-total-result-label">TOTAL</div>
                <div className="dr-total-result-value">
                  {computeTotalProduction(safeForm) || '0'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Bar: Incharge & Operator */}
        <div className="dr-footer-bar">
          <div className="dr-footer-field">
            <label className="dr-label">In-Charge / प्रभारी</label>
            <input
              type="text"
              className="dr-input"
              value={form.incharge}
              onChange={e => set('incharge', e.target.value)}
            />
          </div>
          <div className="dr-footer-field">
            <label className="dr-label">Operator / ऑपरेटर</label>
            <input
              type="text"
              className="dr-input"
              disabled
              value={userName_local}
            />
          </div>
        </div>

        {/* Actions Bar */}
        <div className="dr-actions">
          <div className="dr-save-btn-wrap">
            <button
              type="button"
              className="dr-save-btn"
              onClick={handleSaveLog}
            >
              Save Log Sheet / लॉग शीट सहेजें
            </button>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          background: '#27ae60',
          color: '#fff',
          padding: '12px 20px',
          borderRadius: '6px',
          fontSize: '13px',
          fontWeight: '600',
          zIndex: 9999,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
        }}>
          {toast}
        </div>
      )}
    </>
  )
}
