'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import Header from '@/components/Header'
import BackToAdminWrapper from '@/components/BackToAdminWrapper'
import { supabase, supabaseReady } from '@/lib/supabaseClient'
import { useAuth } from '@/utils/useAuth'
import './page.css'

// ─── Constants ───────────────────────────────────────────────────────────────

const WINDOW_MS = 36 * 60 * 60 * 1000

// ─── Pure helpers ────────────────────────────────────────────────────────────

function formatDate(str) {
  if (!str) return '—'
  const [y, m, d] = String(str).split('-')
  if (!y || !m || !d) return str
  return `${d}/${m}/${y?.slice(2)}`
}

function istTime(iso) {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso))
  } catch {
    return '—'
  }
}

function expiresIn(iso) {
  if (!iso) return '—'
  const ms = WINDOW_MS - (Date.now() - new Date(iso).getTime())
  if (ms <= 0) return 'Expired'
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  return `${h}h ${m}m left`
}

function expiresClass(iso) {
  if (!iso) return ''
  const ms = WINDOW_MS - (Date.now() - new Date(iso).getTime())
  if (ms <= 0) return 'pa-exp-red'
  if (ms < 6 * 3600000) return 'pa-exp-red'
  if (ms < 12 * 3600000) return 'pa-exp-orange'
  return 'pa-exp-green'
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────

const TIME_SLOTS_DRYER = [
  '08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00',
  '16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00',
  '00:00','01:00','02:00','03:00','04:00','05:00','06:00','07:00',
]
function fmtSlot(slot) {
  const h = parseInt(slot, 10)
  if (isNaN(h)) return slot
  const s = h < 12 ? 'AM' : 'PM'
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
  return `${h12} ${s}`
}

function DetailModal({ record, onClose }) {
  if (!record) return null
  const { _type, _status, _row } = record

  // Close on backdrop click
  function handleBackdrop(e) {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div className="pa-modal-backdrop" onClick={handleBackdrop}>
      <div className="pa-modal">
        <div className="pa-modal-header">
          <div>
            <h2 className="pa-modal-title">{record._title}</h2>
            <p className="pa-modal-sub">{record._sub}</p>
          </div>
          <button className="pa-modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="pa-modal-body">
          {_type === 'dryer' && <DryerDetail row={_row} status={_status} />}
          {_type === 'quality' && <QualityDetail row={_row} />}
          {_type === 'batch_jc' && <BatchJcDetail row={_row} />}
          {_type === 'batch_tr' && <BatchTrDetail row={_row} />}
          {_type === 'slurry' && <SlurryDetail row={_row} />}
          {_type === 'thermopack' && <ThermopackDetail row={_row} />}
        </div>
      </div>
    </div>
  )
}

// Dryer detail — hourly log table
function DryerDetail({ row, status }) {
  const logRows = Array.isArray(row?.log_rows) ? row.log_rows
    : Array.isArray(row?.values) ? row.values
    : []

  const fields = [
    { key: 'temp_inlet',      label: 'Inlet' },
    { key: 'temp_outlet',     label: 'Outlet' },
    { key: 'temp_actual',     label: 'Actual' },
    { key: 'temp_ifbd',       label: 'IFBD' },
    { key: 'temp_fbd',        label: 'FBD' },
    { key: 'temp_chamber',    label: 'Chamber' },
    { key: 'atomizer_freq',   label: 'Atomizer Freq.' },
    { key: 'feed_fc',         label: 'Feed F.C.' },
    { key: 'c_pressure',      label: 'C.Pressure' },
    { key: 'feed_pressure',   label: 'Feed Pressure' },
    { key: 'pt_temp',         label: 'Pt. Temp' },
    { key: 'bags_per_hr',     label: 'Bags/Hr' },
    { key: 'kg_per_hr',       label: 'Kg/Hr' },
    { key: 'remarks',         label: 'Remarks' },
    { key: 'batch_no',        label: 'Batch No.' },
  ]

  // build slot → row map
  const bySlot = {}
  logRows.forEach((r, i) => {
    const slot = r?.hour || r?.slot || TIME_SLOTS_DRYER[i] || ''
    bySlot[slot] = r || {}
  })

  const val = (slot, key) => {
    const r = bySlot[slot] || {}
    const v = r[key]
    if (v === undefined || v === null || v === '') return '—'
    return String(v)
  }

  if (logRows.length === 0) {
    // Show top-level fields as a key-value grid
    const topFields = Object.entries(row || {})
      .filter(([k]) => !['id','log_rows','field_ts','calibration_sensors','created_at','updated_at','_status','_ts'].includes(k))
    return (
      <div className="pa-kv-grid">
        {topFields.map(([k, v]) => (
          <div key={k} className="pa-kv-item">
            <span className="pa-kv-label">{k.replace(/_/g,' ')}</span>
            <span className="pa-kv-val">{v === null || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="pa-modal-table-wrap">
      <table className="pa-modal-table">
        <thead>
          <tr>
            <th rowSpan={2}>Time</th>
            <th colSpan={3}>Temperature Deg. Cent. (Outlet)</th>
            <th colSpan={3}>Temperature Deg. Cent. (Inlet)</th>
            {fields.slice(6).map(f => <th key={f.key} rowSpan={2}>{f.label}</th>)}
          </tr>
          <tr>
            <th>Inlet</th><th>Outlet</th><th>Actual</th>
            <th>IFBD</th><th>FBD</th><th>Chamber</th>
          </tr>
        </thead>
        <tbody>
          {TIME_SLOTS_DRYER.map(slot => {
            const r = bySlot[slot] || {}
            const hasData = Object.values(r).some(v => v !== '' && v !== null && v !== undefined)
            return (
              <tr key={slot} className={hasData ? '' : 'pa-row-empty'}>
                <td className="pa-td-time">{fmtSlot(slot)}</td>
                <td>{val(slot,'temp_inlet')}</td>
                <td>{val(slot,'temp_outlet')}</td>
                <td>{val(slot,'temp_actual')}</td>
                <td>{val(slot,'temp_ifbd')}</td>
                <td>{val(slot,'temp_fbd')}</td>
                <td>{val(slot,'temp_chamber')}</td>
                {fields.slice(6).map(f => <td key={f.key}>{val(slot, f.key)}</td>)}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// Quality Control detail — all values as key-value grid
function QualityDetail({ row }) {
  const v = row?.values || {}
  const skip = new Set(['__ts','id','tsMap','savedValues','formulaInputs','formulaInputsByMaterial','valuesByDryer','uplValuesByGrade','sieveLogByGrade','moistureLogByGrade'])
  const entries = Object.entries(v).filter(([k, val]) => !skip.has(k) && val !== '' && val !== null && val !== undefined && typeof val !== 'object')
  const objEntries = Object.entries(v).filter(([k, val]) => !skip.has(k) && val !== null && typeof val === 'object' && !Array.isArray(val))

  return (
    <div>
      <div className="pa-kv-grid">
        {entries.map(([k, val]) => (
          <div key={k} className="pa-kv-item">
            <span className="pa-kv-label">{k.replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2')}</span>
            <span className="pa-kv-val">{String(val)}</span>
          </div>
        ))}
      </div>
      {objEntries.map(([k, obj]) => (
        <div key={k} className="pa-kv-section">
          <div className="pa-kv-section-title">{k.replace(/_/g,' ')}</div>
          <div className="pa-kv-grid">
            {Object.entries(obj).filter(([,v]) => v !== '' && v !== null).map(([sk, sv]) => (
              <div key={sk} className="pa-kv-item">
                <span className="pa-kv-label">{sk.replace(/_/g,' ')}</span>
                <span className="pa-kv-val">{typeof sv === 'object' ? JSON.stringify(sv) : String(sv)}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// Batch Job Card detail
function BatchJcDetail({ row }) {
  const batches = Array.isArray(row?.batches) ? row.batches : []
  return (
    <div>
      <div className="pa-kv-grid" style={{marginBottom:16}}>
        {[['Date', row?.date],['Shift', row?.shift],['Operator', row?.operator_name||row?.operator],['Supervisor', row?.supervisor],['Manager', row?.manager]].map(([l,v]) => (
          <div key={l} className="pa-kv-item"><span className="pa-kv-label">{l}</span><span className="pa-kv-val">{v||'—'}</span></div>
        ))}
      </div>
      {batches.map((b, bi) => (
        <div key={bi} className="pa-batch-block">
          <div className="pa-batch-block-title">Batch {bi+1} {b.batchNo ? `· ${b.batchNo}` : ''} {b.tankType ? `· ${b.tankType}` : ''}</div>
          {Array.isArray(b.rows) && b.rows.length > 0 && (
            <div className="pa-table-scroll">
              <table className="pa-table pa-table-sm">
                <thead><tr><th>Input</th><th>Origin</th><th>Batch No.</th><th>Qty (kg)</th><th>Timestamp</th></tr></thead>
                <tbody>
                  {b.rows.map((r,ri) => (
                    <tr key={ri}>
                      <td>{r.inputName||'—'}</td><td>{r.origin||'—'}</td>
                      <td>{r.batchNo||'—'}</td><td>{r.qty||'—'}</td>
                      <td>{r.timestamp||'—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// Batch Traceability detail
function BatchTrDetail({ row }) {
  const rows = Array.isArray(row?.rows) ? row.rows : []
  return (
    <div>
      <div className="pa-kv-grid" style={{marginBottom:16}}>
        {[['Date',row?.date],['Checked By',row?.checked_by],['Approved By',row?.approved_by]].map(([l,v])=>(
          <div key={l} className="pa-kv-item"><span className="pa-kv-label">{l}</span><span className="pa-kv-val">{v||'—'}</span></div>
        ))}
      </div>
      {rows.length > 0 && (
        <div className="pa-table-scroll">
          <table className="pa-table pa-table-sm">
            <thead><tr>{Object.keys(rows[0]).map(k=><th key={k}>{k.replace(/_/g,' ')}</th>)}</tr></thead>
            <tbody>{rows.map((r,i)=><tr key={i}>{Object.values(r).map((v,j)=><td key={j}>{v===null||v===''?'—':String(v)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// Slurry detail
function SlurryDetail({ row }) {
  const mills = Array.isArray(row?.mills) ? row.mills : []
  return (
    <div>
      <div className="pa-kv-grid" style={{marginBottom:16}}>
        {[['Date',row?.date],['Operator',row?.operator_name||row?.operator],['Supervisor',row?.supervisor],['Manager',row?.manager],['Shift',row?.shift]].map(([l,v])=>(
          <div key={l} className="pa-kv-item"><span className="pa-kv-label">{l}</span><span className="pa-kv-val">{v||'—'}</span></div>
        ))}
      </div>
      {mills.map((mill, mi) => {
        const flowRates = Array.isArray(mill.flow_rates) ? mill.flow_rates : []
        return (
          <div key={mi} className="pa-batch-block">
            <div className="pa-batch-block-title">Mill No. {mill.mill || mi+1}</div>
            <div className="pa-kv-grid">
              {[['Current Amp', mill.current_amp],['Zirconia Beads', mill.zirconia_beads],['Remarks', mill.remarks]].map(([l,v])=>(
                v ? <div key={l} className="pa-kv-item"><span className="pa-kv-label">{l}</span><span className="pa-kv-val">{String(v)}</span></div> : null
              ))}
            </div>
            {flowRates.length > 0 && (
              <div className="pa-table-scroll">
                <table className="pa-table pa-table-sm">
                  <thead><tr><th>#</th><th>Flow Rate</th><th>Timestamp</th></tr></thead>
                  <tbody>{flowRates.map((f,fi)=>(
                    <tr key={fi}><td>{fi+1}</td><td>{f.value||'—'}</td><td>{f.timestamp||'—'}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// Thermopack detail
function ThermopackDetail({ row }) {
  const v = row?.values || row || {}
  const skip = new Set(['id','created_at','updated_at','_status','_ts'])
  const entries = Object.entries(v).filter(([k,val])=>!skip.has(k)&&val!==''&&val!==null&&typeof val!=='object')
  return (
    <div className="pa-kv-grid">
      {entries.map(([k,val])=>(
        <div key={k} className="pa-kv-item">
          <span className="pa-kv-label">{k.replace(/_/g,' ')}</span>
          <span className="pa-kv-val">{String(val)}</span>
        </div>
      ))}
    </div>
  )
}

// ─── Status badges ─────────────────────────────────────────────────────────────

function BadgeSaved() {
  return <span className="pa-badge pa-badge-saved">✅ Saved</span>
}

function BadgeInProgress() {
  return <span className="pa-badge pa-badge-inprogress">✏ In Progress</span>
}

function BadgeDraft({ label }) {
  return (
    <span className="pa-badge pa-badge-draft">
      {label || 'Draft'}
    </span>
  )
}

// ─── Expandable sub-row ───────────────────────────────────────────────────────

function SubRow({ label, badge, children, onHeaderClick }) {
  const [open, setOpen] = useState(false)

  function handleClick() {
    if (onHeaderClick) onHeaderClick()
    else setOpen(o => !o)
  }

  return (
    <div className="pa-subrow">
      <div className="pa-subrow-header" onClick={handleClick}>
        <span className="pa-subrow-chevron">{open ? '▼' : '▶'}</span>
        <span className="pa-subrow-label">{label}</span>
        <span className="pa-subrow-badge">{badge}</span>
        {open && !onHeaderClick && <span className="pa-subrow-hint">Click to hide</span>}
      </div>
      {open && !onHeaderClick && <div className="pa-subrow-body">{children}</div>}
    </div>
  )
}

// ─── Section 1: Dryer Operator Record ────────────────────────────────────────

function DryerSection({ tick, onDetail }) {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    const cutoff = new Date(Date.now() - WINDOW_MS).toISOString()
    try {
      const [savedRes, draftRes] = await Promise.allSettled([
        supabase.from('dryer_logs').select('*').gte('created_at', cutoff).order('created_at', { ascending: false }),
        supabase.from('dryer_hourly_draft').select('*').gte('created_at', cutoff).order('updated_at', { ascending: false }),
      ])

      const saved = savedRes.status === 'fulfilled' ? (savedRes.value.data || []) : []
      const drafts = draftRes.status === 'fulfilled' ? (draftRes.value.data || []) : []

      // Group drafts by dryer_type + log_date — only keep the latest updated_at per group
      const draftMap = {}
      for (const d of drafts) {
        const key = `${d.dryer_type}||${d.log_date}`
        if (!draftMap[key] || d.updated_at > draftMap[key].updated_at) {
          draftMap[key] = d
        }
      }

      // Build display rows: saved wins over draft for the same dryer+date
      const savedKeys = new Set(saved.map(r => `${r.dryer_type}||${r.log_date}`))
      const combined = [
        ...saved.map(r => ({ ...r, _status: 'saved', _ts: r.created_at })),
        ...Object.values(draftMap)
          .filter(d => !savedKeys.has(`${d.dryer_type}||${d.log_date}`))
          .map(d => ({ ...d, _status: 'draft', _ts: d.updated_at || d.created_at })),
      ]

      combined.sort((a, b) => (b._ts || '').localeCompare(a._ts || ''))
      setRows(combined)
    } catch {
      setRows([])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (open) load()
  }, [open, load])

  // Re-render countdowns every tick without re-fetching
  // (tick changes every minute via parent)

  // Realtime
  useEffect(() => {
    if (!supabase) return
    const ch = supabase
      .channel('pa_dryer_rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dryer_logs' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dryer_hourly_draft' }, load)
      .subscribe()
    return () => { try { supabase.removeChannel(ch) } catch {} }
  }, [load])

  return (
    <div className="pa-section-row">
      <div className="pa-section-header" onClick={() => setOpen(o => !o)}>
        <div className="pa-section-header-left">
          <span className="pa-color-bar" style={{ background: '#2563eb' }} />
          <span className={`pa-chevron${open ? ' pa-chevron-open' : ''}`}>▶</span>
          <span className="pa-section-name">Dryer Operator Record</span>
        </div>
        {open && <span className="pa-section-hint">Click to hide</span>}
      </div>

      {open && (
        <div className="pa-section-body">
          {loading && <div className="pa-empty">Loading…</div>}
          {!loading && rows.length === 0 && (
            <div className="pa-empty">No records in the last 36 hours</div>
          )}
          {!loading && rows.length > 0 && (
            <div className="pa-table-scroll">
              <table className="pa-table">
                <thead>
                  <tr>
                    <th>Dryer Name</th>
                    <th>Date</th>
                    <th>Operator</th>
                    <th>Last Update</th>
                    <th>Expires In</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => (
                    <tr key={r.id} className="pa-tr-clickable" onClick={() => onDetail({
                      _type: 'dryer',
                      _title: `${r.dryer_type === 'new' ? 'New Dryer' : 'Old Dryer'} — ${formatDate(r.log_date || r.date)}`,
                      _sub: `${r._status === 'saved' ? '✅ Saved Record' : '🔴 Live — Still Being Filled'} · Last Update: ${istTime(r._ts)} · Operator: ${r.operator || '—'}`,
                      _status: r._status,
                      _row: r,
                    })}>
                      <td>{r.dryer_type === 'new' ? 'New Dryer' : r.dryer_type === 'old' ? 'Old Dryer' : r.dryer_type || '—'}</td>
                      <td>{formatDate(r.log_date || r.date)}</td>
                      <td>{r.operator || '—'}</td>
                      <td>{istTime(r._ts)}</td>
                      <td className={expiresClass(r._ts)}>{expiresIn(r._ts)}</td>
                      <td>{r._status === 'saved' ? <BadgeSaved /> : <BadgeInProgress />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Section 2: Quality Control Record ───────────────────────────────────────

function QualitySection({ tick, onDetail }) {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    const cutoff = new Date(Date.now() - WINDOW_MS).toISOString()
    try {
      const { data } = await supabase
        .from('quality_control_records')
        .select('*')
        .gte('created_at', cutoff)
        .order('created_at', { ascending: false })
        .limit(100)
      setRows(data || [])
    } catch {
      setRows([])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (open) load()
  }, [open, load])

  useEffect(() => {
    if (!supabase) return
    const ch = supabase
      .channel('pa_qc_rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quality_control_records' }, load)
      .subscribe()
    return () => { try { supabase.removeChannel(ch) } catch {} }
  }, [load])

  function tabLabel(tab) {
    if (!tab) return '—'
    const t = tab.toLowerCase()
    if (t.includes('fg') || t.includes('finished')) return 'Finished Goods'
    if (t.includes('rm') || t.includes('raw')) return 'Raw Material'
    if (t.includes('ip') || t.includes('process')) return 'In-Process'
    return tab
  }

  return (
    <div className="pa-section-row">
      <div className="pa-section-header" onClick={() => setOpen(o => !o)}>
        <div className="pa-section-header-left">
          <span className="pa-color-bar" style={{ background: '#7c3aed' }} />
          <span className={`pa-chevron${open ? ' pa-chevron-open' : ''}`}>▶</span>
          <span className="pa-section-name">Quality Control Record</span>
        </div>
        {open && <span className="pa-section-hint">Click to hide</span>}
      </div>

      {open && (
        <div className="pa-section-body">
          {loading && <div className="pa-empty">Loading…</div>}
          {!loading && rows.length === 0 && (
            <div className="pa-empty">No records in the last 36 hours</div>
          )}
          {!loading && rows.length > 0 && (
            <div className="pa-table-scroll">
              <table className="pa-table">
                <thead>
                  <tr>
                    <th>Tab</th>
                    <th>Batch No.</th>
                    <th>Date</th>
                    <th>Grade / Material</th>
                    <th>Tested By</th>
                    <th>Last Update</th>
                    <th>Expires In</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => {
                    const v = r.values || {}
                    return (
                      <tr key={r.id} className="pa-tr-clickable" onClick={() => onDetail({
                        _type: 'quality',
                        _title: `${tabLabel(r.tab)} — ${formatDate(v.date)}`,
                        _sub: `✅ Saved · Batch: ${v.batchNo||v.batch_no||'—'} · Tested By: ${v.testedBy||v.tested_by||r.tested_by||'—'}`,
                        _status: 'saved',
                        _row: r,
                      })}>
                        <td>{tabLabel(r.tab)}</td>
                        <td>{v.batchNo || v.batch_no || '—'}</td>
                        <td>{formatDate(v.date)}</td>
                        <td>{v.material || v.selected || v.grade || '—'}</td>
                        <td>{v.testedBy || v.tested_by || r.tested_by || '—'}</td>
                        <td>{istTime(r.updated_at || r.created_at)}</td>
                        <td className={expiresClass(r.created_at)}>{expiresIn(r.created_at)}</td>
                        <td><BadgeSaved /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Section 3: Batch Operator Record ────────────────────────────────────────

function slurryConsumptionRow(scRecord) {
  // scRecord.rows is an array of row objects
  const rows = Array.isArray(scRecord?.rows) ? scRecord.rows : []
  return rows[0] || null
}

function BatchSection({ tick, onDetail }) {
  const [open, setOpen] = useState(false)
  const [jobCards, setJobCards] = useState([])
  const [traceability, setTraceability] = useState([])
  const [consumption, setConsumption] = useState([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    const cutoff = new Date(Date.now() - WINDOW_MS).toISOString()
    try {
      const [jcRes, trRes, scRes] = await Promise.allSettled([
        supabase.from('process_job_cards').select('*').gte('created_at', cutoff).order('created_at', { ascending: false }),
        supabase.from('batch_traceability').select('*').gte('created_at', cutoff).order('created_at', { ascending: false }),
        supabase.from('slurry_consumption').select('*').gte('created_at', cutoff).order('created_at', { ascending: false }),
      ])
      setJobCards(jcRes.status === 'fulfilled' ? (jcRes.value.data || []) : [])
      setTraceability(trRes.status === 'fulfilled' ? (trRes.value.data || []) : [])
      setConsumption(scRes.status === 'fulfilled' ? (scRes.value.data || []) : [])
    } catch {
      setJobCards([]); setTraceability([]); setConsumption([])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (open) load()
  }, [open, load])

  useEffect(() => {
    if (!supabase) return
    const ch = supabase
      .channel('pa_batch_rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'process_job_cards' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'batch_traceability' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'slurry_consumption' }, load)
      .subscribe()
    return () => { try { supabase.removeChannel(ch) } catch {} }
  }, [load])

  // Group all data by date
  const dateGroups = (() => {
    const allDates = new Set()
    const jcByDate = {}
    const trByDate = {}
    const scByDate = {}

    for (const r of jobCards) {
      const d = r.date || r.log_date || r.created_at?.slice(0, 10) || ''
      allDates.add(d)
      if (!jcByDate[d] || r.created_at > jcByDate[d].created_at) jcByDate[d] = r
    }
    for (const r of traceability) {
      const d = r.date || r.created_at?.slice(0, 10) || ''
      allDates.add(d)
      if (!trByDate[d] || r.created_at > trByDate[d].created_at) trByDate[d] = r
    }
    for (const r of consumption) {
      // slurry_consumption rows have a date column
      const d = r.date || r.created_at?.slice(0, 10) || ''
      allDates.add(d)
      if (!scByDate[d] || r.created_at > scByDate[d].created_at) scByDate[d] = r
    }

    return Array.from(allDates)
      .filter(Boolean)
      .sort((a, b) => b.localeCompare(a))
      .map(date => ({
        date,
        jc: jcByDate[date] || null,
        tr: trByDate[date] || null,
        sc: scByDate[date] || null,
      }))
  })()

  return (
    <div className="pa-section-row">
      <div className="pa-section-header" onClick={() => setOpen(o => !o)}>
        <div className="pa-section-header-left">
          <span className="pa-color-bar" style={{ background: '#d97706' }} />
          <span className={`pa-chevron${open ? ' pa-chevron-open' : ''}`}>▶</span>
          <span className="pa-section-name">Batch Operator Record</span>
        </div>
        {open && <span className="pa-section-hint">Click to hide</span>}
      </div>

      {open && (
        <div className="pa-section-body">
          {loading && <div className="pa-empty">Loading…</div>}
          {!loading && dateGroups.length === 0 && (
            <div className="pa-empty">No records in the last 36 hours</div>
          )}
          {!loading && dateGroups.map(({ date, jc, tr, sc }) => (
            <BatchDateCard key={date} date={date} jc={jc} tr={tr} sc={sc} tick={tick} onDetail={onDetail} />
          ))}
        </div>
      )}
    </div>
  )
}

function BatchDateCard({ date, jc, tr, sc, tick, onDetail }) {
  const latestTs = [jc?.created_at, tr?.created_at, sc?.created_at]
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a))[0]

  const earliestTs = [jc?.created_at, tr?.created_at, sc?.created_at]
    .filter(Boolean)
    .sort()[0]

  const scRow = sc ? slurryConsumptionRow(sc) : null

  // Job card status
  const jcStatus = jc ? 'saved' : null
  const jcDraftBadge = jcStatus === 'saved'
    ? <BadgeSaved />
    : <BadgeDraft label="Draft - Save Job Card not clicked yet" />

  // Traceability status
  const trStatus = tr ? 'saved' : 'draft'
  const trBadge = trStatus === 'saved' ? <BadgeSaved /> : <BadgeDraft label="Draft / Typing" />

  // Slurry consumption status
  const scStatus = sc ? 'saved' : 'draft'
  const scBadge = scStatus === 'saved' ? <BadgeSaved /> : <BadgeDraft label="Draft / Typing" />

  return (
    <div className="pa-date-card">
      <div className="pa-date-card-header">
        <span>Batch Operator — {formatDate(date)}</span>
        <span className="pa-date-card-hint">🕐 Showing last up to 36 hours only</span>
      </div>
      <div className="pa-date-card-meta">
        <div className="pa-meta-col">
          <div className="pa-meta-label">STATUS</div>
          <div className="pa-meta-val">
            {jcStatus === 'saved' ? <BadgeSaved /> : <BadgeInProgress />}
          </div>
        </div>
        <div className="pa-meta-col">
          <div className="pa-meta-label">LAST SAVED / ENTERED</div>
          <div className="pa-meta-val">{latestTs ? istTime(latestTs) : '—'}</div>
        </div>
        <div className="pa-meta-col">
          <div className="pa-meta-label">REMAINING</div>
          <div className={`pa-meta-val ${expiresClass(earliestTs)}`}>
            {earliestTs ? expiresIn(earliestTs) : '—'}
          </div>
        </div>
      </div>

      <div className="pa-date-card-subs">
        <SubRow
          label="Process Job Card / प्रोसेस जॉब कार्ड"
          badge={jcDraftBadge}
          onHeaderClick={jc ? () => onDetail({ _type:'batch_jc', _title:`Process Job Card — ${formatDate(date)}`, _sub:`✅ Saved · Operator: ${jc.operator_name||jc.operator||'—'}`, _row:jc }) : undefined}
        >
          {jc ? (
            <div className="pa-subrow-detail">
              <div className="pa-detail-row"><span className="pa-detail-label">Date</span><span>{formatDate(jc.date || jc.log_date)}</span></div>
              <div className="pa-detail-row"><span className="pa-detail-label">Operator</span><span>{jc.operator_name || jc.operator || '—'}</span></div>
              <div className="pa-detail-row"><span className="pa-detail-label">Supervisor</span><span>{jc.supervisor || '—'}</span></div>
              <div className="pa-detail-row"><span className="pa-detail-label">Shift</span><span>{jc.shift || '—'}</span></div>
              <div className="pa-detail-row"><span className="pa-detail-label">Saved At</span><span>{istTime(jc.created_at)}</span></div>
            </div>
          ) : (
            <div className="pa-empty pa-empty-sm">No job card saved yet for this date</div>
          )}
        </SubRow>

        <SubRow
          label="Batch Traceability Records / बैच ट्रेसेबिलिटी"
          badge={trBadge}
          onHeaderClick={tr ? () => onDetail({ _type:'batch_tr', _title:`Batch Traceability — ${formatDate(date)}`, _sub:`✅ Saved · Checked By: ${tr.checked_by||'—'}`, _row:tr }) : undefined}
        >
          {tr ? (
            <div className="pa-subrow-detail">
              <div className="pa-detail-row"><span className="pa-detail-label">Date</span><span>{formatDate(tr.date)}</span></div>
              <div className="pa-detail-row"><span className="pa-detail-label">Checked By</span><span>{tr.checked_by || '—'}</span></div>
              <div className="pa-detail-row"><span className="pa-detail-label">Approved By</span><span>{tr.approved_by || '—'}</span></div>
              <div className="pa-detail-row"><span className="pa-detail-label">Saved At</span><span>{istTime(tr.created_at)}</span></div>
            </div>
          ) : (
            <div className="pa-empty pa-empty-sm">No traceability record saved yet for this date</div>
          )}
        </SubRow>

        <SubRow
          label="Slurry Consumption Report / स्लरी खपत रिपोर्ट"
          badge={scBadge}
        >
          {sc && scRow ? (
            <div className="pa-table-scroll">
              <table className="pa-table pa-table-sm">
                <thead>
                  <tr>
                    <th>Opening Bal.</th>
                    <th>Total Wt. of Batches</th>
                    <th>Closing Bal.</th>
                    <th>Slurry Consumed</th>
                    <th>Production</th>
                    <th>Diff.</th>
                    <th>Cumulative Diff.</th>
                    <th>Prepared By</th>
                    <th>QC Lab</th>
                    <th>Store Dept.</th>
                    <th>Sanction By</th>
                    <th>Approved By</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{scRow.opening_bal ?? '—'}</td>
                    <td>{scRow.total_batches ?? '—'}</td>
                    <td>{scRow.closing_bal ?? '—'}</td>
                    <td>{scRow.slurry_consumed ?? '—'}</td>
                    <td>{scRow.production ?? '—'}</td>
                    <td>{scRow.diff ?? '—'}</td>
                    <td>{scRow.cumulative_diff ?? '—'}</td>
                    <td>{scRow.prepared_by || '—'}</td>
                    <td>{scRow.qc_lab || '—'}</td>
                    <td>{scRow.store_dept || '—'}</td>
                    <td>{scRow.sanction_by || '—'}</td>
                    <td>{scRow.approved_by || '—'}</td>
                    <td>{scRow.timestamp || istTime(sc.created_at)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="pa-empty pa-empty-sm">No slurry consumption report saved yet for this date</div>
          )}
        </SubRow>
      </div>
    </div>
  )
}

// ─── Section 4: Slurry Operator Record ───────────────────────────────────────

function SlurrySection({ tick, onDetail }) {
  const [open, setOpen] = useState(false)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    const cutoff = new Date(Date.now() - WINDOW_MS).toISOString()
    try {
      const { data } = await supabase
        .from('slurry_operator_job_cards')
        .select('*')
        .gte('created_at', cutoff)
        .order('created_at', { ascending: false })
        .limit(50)
      setRecords(data || [])
    } catch {
      setRecords([])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (open) load()
  }, [open, load])

  useEffect(() => {
    if (!supabase) return
    const ch = supabase
      .channel('pa_slurry_rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'slurry_operator_job_cards' }, load)
      .subscribe()
    return () => { try { supabase.removeChannel(ch) } catch {} }
  }, [load])

  // Group by date
  const dateGroups = (() => {
    const byDate = {}
    for (const r of records) {
      const d = r.date || r.log_date || r.created_at?.slice(0, 10) || ''
      if (!byDate[d]) byDate[d] = []
      byDate[d].push(r)
    }
    return Object.entries(byDate)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, recs]) => ({ date, recs }))
  })()

  return (
    <div className="pa-section-row">
      <div className="pa-section-header" onClick={() => setOpen(o => !o)}>
        <div className="pa-section-header-left">
          <span className="pa-color-bar" style={{ background: '#059669' }} />
          <span className={`pa-chevron${open ? ' pa-chevron-open' : ''}`}>▶</span>
          <span className="pa-section-name">Slurry Operator Record</span>
        </div>
        {open && <span className="pa-section-hint">Click to hide</span>}
      </div>

      {open && (
        <div className="pa-section-body">
          {loading && <div className="pa-empty">Loading…</div>}
          {!loading && dateGroups.length === 0 && (
            <div className="pa-empty">No records in the last 36 hours</div>
          )}
          {!loading && dateGroups.map(({ date, recs }) => (
            <SlurryDateCard key={date} date={date} recs={recs} tick={tick} onDetail={onDetail} />
          ))}
        </div>
      )}
    </div>
  )
}

function SlurryDateCard({ date, recs, tick, onDetail }) {
  const latest = recs[0]
  const latestTs = latest?.updated_at || latest?.created_at
  const earliestTs = recs[recs.length - 1]?.created_at

  const isSaved = !!latest?.submitted_at || !!latest?.is_saved
  const sandBadge = isSaved ? <BadgeSaved /> : <BadgeDraft label="Live / Typing" />

  const mills = Array.isArray(latest?.mills) ? latest.mills : []

  return (
    <div className="pa-date-card">
      <div className="pa-date-card-header">
        <span>Slurry Operator — {formatDate(date)}</span>
      </div>
      <div className="pa-date-card-meta">
        <div className="pa-meta-col">
          <div className="pa-meta-label">STATUS</div>
          <div className="pa-meta-val">{isSaved ? <BadgeSaved /> : <BadgeInProgress />}</div>
        </div>
        <div className="pa-meta-col">
          <div className="pa-meta-label">LAST SAVED / ENTERED</div>
          <div className="pa-meta-val">{latestTs ? istTime(latestTs) : '—'}</div>
        </div>
        <div className="pa-meta-col">
          <div className="pa-meta-label">REMAINING</div>
          <div className={`pa-meta-val ${expiresClass(earliestTs)}`}>
            {earliestTs ? expiresIn(earliestTs) : '—'}
          </div>
        </div>
      </div>

      <div className="pa-date-card-subs">
        <SubRow
          label="Sand Milling Details / सैंड मिलिंग विवरण"
          badge={sandBadge}
          onHeaderClick={latest ? () => onDetail({ _type:'slurry', _title:`Slurry Operator — ${formatDate(date)}`, _sub:`${isSaved ? '✅ Saved' : '🔴 Live'} · Operator: ${latest.operator_name||latest.operator||'—'} · Supervisor: ${latest.supervisor||'—'}`, _row:latest }) : undefined}
        >
          {latest ? (
            <div>
              <div className="pa-subrow-detail">
                <div className="pa-detail-row"><span className="pa-detail-label">Supervisor</span><span>{latest.supervisor || '—'}</span></div>
                <div className="pa-detail-row"><span className="pa-detail-label">Manager</span><span>{latest.manager || '—'}</span></div>
              </div>
              {mills.length > 0 && (
                <div className="pa-table-scroll">
                  <table className="pa-table pa-table-sm">
                    <thead>
                      <tr>
                        <th>Mill No.</th>
                        <th>Flow Rate (L/Sec)</th>
                        <th>Current Amp</th>
                        <th>Zirconia Beads (kg)</th>
                        <th>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mills.map((mill, mi) => {
                        const readings = Array.isArray(mill.readings) ? mill.readings : [mill]
                        return readings.map((rd, ri) => (
                          <tr key={`${mi}-${ri}`}>
                            {ri === 0 && <td rowSpan={readings.length}>{mill.mill_no || mill.name || `Mill ${mi + 1}`}</td>}
                            <td>{rd.flow_rate ?? rd.flowRate ?? '—'}</td>
                            <td>{rd.current_amp ?? rd.currentAmp ?? '—'}</td>
                            <td>{rd.zirconia_beads ?? rd.zirconiaBeads ?? '—'}</td>
                            <td>{rd.remarks || '—'}</td>
                          </tr>
                        ))
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {mills.length === 0 && (
                <div className="pa-empty pa-empty-sm">No mill readings recorded yet</div>
              )}
            </div>
          ) : (
            <div className="pa-empty pa-empty-sm">No slurry operator record for this date</div>
          )}
        </SubRow>
      </div>
    </div>
  )
}

// ─── Section 5: Thermopack Operator Record ────────────────────────────────────

function ThermopackSection({ tick, onDetail }) {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    setLoading(true)
    const cutoff = new Date(Date.now() - WINDOW_MS).toISOString()
    try {
      const { data } = await supabase
        .from('thermopack_job_cards')
        .select('*')
        .gte('created_at', cutoff)
        .order('created_at', { ascending: false })
        .limit(50)
      setRows(data || [])
    } catch {
      setRows([])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (open) load()
  }, [open, load])

  useEffect(() => {
    if (!supabase) return
    const ch = supabase
      .channel('pa_thermo_rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'thermopack_job_cards' }, load)
      .subscribe()
    return () => { try { supabase.removeChannel(ch) } catch {} }
  }, [load])

  return (
    <div className="pa-section-row">
      <div className="pa-section-header" onClick={() => setOpen(o => !o)}>
        <div className="pa-section-header-left">
          <span className="pa-color-bar" style={{ background: '#dc2626' }} />
          <span className={`pa-chevron${open ? ' pa-chevron-open' : ''}`}>▶</span>
          <span className="pa-section-name">Thermopack Operator Record</span>
        </div>
        {open && <span className="pa-section-hint">Click to hide</span>}
      </div>

      {open && (
        <div className="pa-section-body">
          {loading && <div className="pa-empty">Loading…</div>}
          {!loading && rows.length === 0 && (
            <div className="pa-empty">No records in the last 36 hours</div>
          )}
          {!loading && rows.length > 0 && (
            <div className="pa-table-scroll">
              <table className="pa-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Operator</th>
                    <th>Last Update</th>
                    <th>Expires In</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => (
                    <tr key={r.id} className="pa-tr-clickable" onClick={() => onDetail({
                      _type: 'thermopack',
                      _title: `Thermopack Operator — ${formatDate(r.date || r.record_date)}`,
                      _sub: `✅ Saved · Operator: ${r.operator || r.created_by || '—'} · ${istTime(r.created_at)}`,
                      _row: r,
                    })}>
                      <td>{formatDate(r.date || r.record_date)}</td>
                      <td>{r.operator || r.created_by || (r.values && r.values.operatorName) || '—'}</td>
                      <td>{istTime(r.updated_at || r.created_at)}</td>
                      <td className={expiresClass(r.created_at)}>{expiresIn(r.created_at)}</td>
                      <td><BadgeSaved /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ProductionActivityPage() {
  useAuth()

  const [lastUpdated, setLastUpdated] = useState(null)
  const [tick, setTick] = useState(0)
  const [modal, setModal] = useState(null)  // { _type, _title, _sub, _status, _row }

  useEffect(() => {
    setLastUpdated(new Date())
    const t = setInterval(() => {
      setLastUpdated(new Date())
      setTick(n => n + 1)
    }, 60000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="pa-page">
      <Header />
      <BackToAdminWrapper sectionTitle="Production Activity" />

      <main className="pa-main">
        <h1 className="pa-page-title">Production</h1>

        {/* Activity card */}
        <div className="pa-activity-card">
          <div className="pa-activity-left">
            <div className="pa-activity-icon">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <rect x="1"  y="1"  width="9" height="9" rx="2" fill="#f97316" />
                <rect x="12" y="1"  width="9" height="9" rx="2" fill="#ec4899" />
                <rect x="1"  y="12" width="9" height="9" rx="2" fill="#8b5cf6" />
                <rect x="12" y="12" width="9" height="9" rx="2" fill="#3b82f6" />
              </svg>
            </div>
            <div className="pa-activity-text">
              <h2>Activity</h2>
              <p>Live records from all operators — View only · केवल पढ़ने के लिए</p>
            </div>
          </div>
          <div className="pa-activity-right">
            <span className="pa-live-badge">
              <span className="pa-live-dot" />
              Live Updates
            </span>
            {lastUpdated && (
              <span className="pa-last-updated">
                Last updated: {istTime(lastUpdated.toISOString())}
              </span>
            )}
          </div>
        </div>

        {/* Sections */}
        <div className="pa-sections">
          <DryerSection tick={tick} onDetail={setModal} />
          <QualitySection tick={tick} onDetail={setModal} />
          <BatchSection tick={tick} onDetail={setModal} />
          <SlurrySection tick={tick} onDetail={setModal} />
          <ThermopackSection tick={tick} onDetail={setModal} />
        </div>
      </main>

      <footer className="pa-footer">
        <span>Sonipat Factory · Operations &amp; Quality Control</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>

      {modal && <DetailModal record={modal} onClose={() => setModal(null)} />}
    </div>
  )
}
