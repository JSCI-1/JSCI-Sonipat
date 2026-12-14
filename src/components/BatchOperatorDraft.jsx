'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { supabase, supabaseReady } from '@/supabaseClient'
import { useAuth } from '@/utils/useAuth'
import { 
  emptyDraftRow, 
  stampFieldTs, 
  formatDisplayTimestamp,
  mergeEditHistory,
} from '@/utils/draftUtils'
import './BatchOperatorDraft.css'

/**
 * BatchOperatorDraft — Per-batch draft saves with shared operator sync
 * 
 * Each batch has its own row, saved independently to batch_hourly_draft.
 * Multiple operators can fill different batches on the same date.
 * Shows operator chip, timestamp, and edit history per batch.
 */

const TANKS = [
  { id: 'HS-1(6000)', label: 'HS-1 (6000L)' },
  { id: 'HS-2(4000)', label: 'HS-2 (4000L)' },
  { id: 'HS-3(6000)', label: 'HS-3 (6000L)' },
  { id: 'NM(2000)', label: 'NM (2000L)' },
]

function emptyBatchRow() {
  return {
    batch_no: '',
    charge_tank: '',
    charge_start: '',
    charge_stop: '',
    hs_tank: '',
    hs_start: '',
    hs_stop: '',
    
    operator_name: '',
    timestamp: '',
    saved: false,
    __ts: {},
    __hist: {},
    __events: [],
    __cautions: {},
    __last_saved_at: '',
  }
}

function parse24(v) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '').trim())
  if (!m) return null
  const h = parseInt(m[1], 10)
  const min = m[2]
  if (isNaN(h) || h < 0 || h > 23) return null
  const mer = h >= 12 ? 'PM' : 'AM'
  let h12 = h % 12
  if (h12 === 0) h12 = 12
  return { h12: String(h12), min, mer }
}

function fmt12(v) {
  const p = parse24(v)
  return p ? `${p.h12.padStart(2, '0')}:${p.min} ${p.mer}` : ''
}

function minutesOf(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim())
  if (!m) return null
  const h = +m[1], min = +m[2]
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

function durationMins(startHHmm, stopHHmm) {
  const a = minutesOf(startHHmm), b = minutesOf(stopHHmm)
  if (a === null || b === null) return 0
  let d = b - a
  if (d < 0) d += 24 * 60
  return d
}

function computeTotals(rows) {
  const mins = { hs1: 0, hs2: 0, hs3: 0, nm: 0 }
  const TANK_TO_TOTAL = {
    'HS-1(6000)': 'hs1',
    'HS-2(4000)': 'hs2',
    'HS-3(6000)': 'hs3',
    'NM(2000)': 'nm',
  }
  
  for (const r of rows || []) {
    const chargeKey = TANK_TO_TOTAL[r.charge_tank]
    if (chargeKey) mins[chargeKey] += durationMins(r.charge_start, r.charge_stop)
    const hsKey = TANK_TO_TOTAL[r.hs_tank]
    if (hsKey) mins[hsKey] += durationMins(r.hs_start, r.hs_stop)
  }
  
  const fmt = m => m > 0 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : ''
  return { hs1: fmt(mins.hs1), hs2: fmt(mins.hs2), hs3: fmt(mins.hs3), nm: fmt(mins.nm) }
}

export default function BatchOperatorDraft() {
  const { user } = useAuth()
  const [date, setDate] = useState('')
  const [rows, setRows] = useState([])
  const [saving, setSaving] = useState({})
  const [errors, setErrors] = useState({})
  
  // Load saved batches for this date
  useEffect(() => {
    if (!date || !supabaseReady || !supabase) return
    
    ;(async () => {
      try {
        const { data, error } = await supabase
          .from('batch_hourly_draft')
          .select('batch_no, values, operator_name, last_saved_at')
          .eq('log_date', date)
          .order('last_saved_at', { ascending: true })
        
        if (error) throw error
        
        const loaded = {}
        ;(data || []).forEach(r => {
          if (r && r.batch_no && r.values) {
            loaded[r.batch_no] = {
              ...emptyBatchRow(),
              ...r.values,
              saved: true,
              __last_saved_at: r.last_saved_at,
              operator_name: r.operator_name,
            }
          }
        })
        
        setRows(loaded)
      } catch (err) {
        console.error('Failed to load batches:', err)
      }
    })()
  }, [date])
  
  const updateBatch = useCallback((batchNo, field, value) => {
    setRows(prev => {
      const batch = prev[batchNo] || emptyBatchRow()
      const updated = { ...batch, [field]: value, saved: false }
      updated.__ts = stampFieldTs(batch.__ts, field, batch[field], value)
      return { ...prev, [batchNo]: updated }
    })
  }, [])
  
  const saveBatch = useCallback(async (batchNo) => {
    if (!date || !supabaseReady || !supabase || !user || !user.name) {
      setErrors(prev => ({ ...prev, [batchNo]: 'Missing required data' }))
      return
    }
    
    setSaving(prev => ({ ...prev, [batchNo]: true }))
    
    try {
      const batch = rows[batchNo] || emptyBatchRow()
      const nowIso = new Date().toISOString()
      
      // Read current row for conflict resolution
      let mergedValues = batch
      try {
        const { data } = await supabase
          .from('batch_hourly_draft')
          .select('values')
          .eq('log_date', date)
          .eq('batch_no', batchNo)
          .maybeSingle()
        
        if (data && data.values) {
          mergedValues = mergeEditHistory(data.values, batch)
        }
      } catch {
        // Proceed with local values
      }
      
      // Build payload
      const { timestamp: _ts, saved: _sv, ...fields } = mergedValues
      const values = {
        ...fields,
        operator_name: user.name,
        timestamp: formatDisplayTimestamp(nowIso),
        __ts: batch.__ts || {},
        __hist: batch.__hist || {},
        __events: batch.__events && Array.isArray(batch.__events) ? batch.__events : [{ type: 'save', ts: nowIso }],
      }
      
      // Upsert to database
      const { error: err } = await supabase
        .from('batch_hourly_draft')
        .upsert([{
          log_date: date,
          batch_no: batchNo,
          values,
          operator: user.name,
          operator_name: user.name,
          last_saved_at: nowIso,
        }], { onConflict: 'log_date,batch_no' })
      
      if (err) throw err
      
      // Update local state
      setRows(prev => ({
        ...prev,
        [batchNo]: {
          ...prev[batchNo],
          saved: true,
          operator_name: user.name,
          timestamp: formatDisplayTimestamp(nowIso),
        }
      }))
      
      setErrors(prev => { const next = { ...prev }; delete next[batchNo]; return next })
    } catch (err) {
      const msg = err?.message || 'Save failed'
      setErrors(prev => ({ ...prev, [batchNo]: msg }))
    } finally {
      setSaving(prev => { const next = { ...prev }; delete next[batchNo]; return next })
    }
  }, [date, user, rows])
  
  const addBatch = useCallback(() => {
    const newNo = `B-${Date.now().toString(36).toUpperCase()}`
    setRows(prev => ({ ...prev, [newNo]: emptyBatchRow() }))
  }, [])
  
  const totals = computeTotals(Object.values(rows))
  
  return (
    <div className="batch-operator-draft">
      <div className="batch-header">
        <h2>Batch Traceability - Per-Batch Saves</h2>
        <div className="batch-meta">
          <label>Date</label>
          <input 
            type="date" 
            value={date} 
            onChange={e => setDate(e.target.value)}
          />
        </div>
      </div>
      
      <div className="batch-totals">
        <div className="total-item">HS-1: {totals.hs1}</div>
        <div className="total-item">HS-2: {totals.hs2}</div>
        <div className="total-item">HS-3: {totals.hs3}</div>
        <div className="total-item">NM: {totals.nm}</div>
      </div>
      
      <div className="batch-rows">
        {Object.entries(rows).map(([batchNo, batch]) => (
          <div key={batchNo} className="batch-row">
            <div className="batch-info">
              <div className="batch-no">{batchNo}</div>
              {batch.operator_name && (
                <div className="operator-chip">{batch.operator_name}</div>
              )}
              {batch.timestamp && (
                <div className="timestamp-display">{batch.timestamp}</div>
              )}
            </div>
            
            <div className="batch-fields">
              <div className="field-group">
                <label>Charge Tank</label>
                <select 
                  value={batch.charge_tank} 
                  onChange={e => updateBatch(batchNo, 'charge_tank', e.target.value)}
                >
                  <option value="">—</option>
                  {TANKS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </div>
              
              <div className="field-group">
                <label>Charge Start</label>
                <input 
                  type="time" 
                  value={batch.charge_start} 
                  onChange={e => updateBatch(batchNo, 'charge_start', e.target.value)}
                />
              </div>
              
              <div className="field-group">
                <label>Charge Stop</label>
                <input 
                  type="time" 
                  value={batch.charge_stop} 
                  onChange={e => updateBatch(batchNo, 'charge_stop', e.target.value)}
                />
              </div>
              
              <div className="field-group">
                <label>HS Tank</label>
                <select 
                  value={batch.hs_tank} 
                  onChange={e => updateBatch(batchNo, 'hs_tank', e.target.value)}
                >
                  <option value="">—</option>
                  {TANKS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
              </div>
              
              <div className="field-group">
                <label>HS Start</label>
                <input 
                  type="time" 
                  value={batch.hs_start} 
                  onChange={e => updateBatch(batchNo, 'hs_start', e.target.value)}
                />
              </div>
              
              <div className="field-group">
                <label>HS Stop</label>
                <input 
                  type="time" 
                  value={batch.hs_stop} 
                  onChange={e => updateBatch(batchNo, 'hs_stop', e.target.value)}
                />
              </div>
            </div>
            
            <div className="batch-actions">
              <button 
                onClick={() => saveBatch(batchNo)}
                disabled={batch.saved || saving[batchNo]}
                className={`save-btn ${batch.saved ? 'saved' : ''}`}
              >
                {saving[batchNo] ? '...' : batch.saved ? '✓ Saved' : '💾 Save'}
              </button>
              {errors[batchNo] && <div className="error-msg">{errors[batchNo]}</div>}
            </div>
          </div>
        ))}
      </div>
      
      <button onClick={addBatch} className="add-batch-btn">+ Add Batch</button>
    </div>
  )
}
