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
import './SlurryOperatorDraft.css'

/**
 * SlurryOperatorDraft — Per-batch draft saves for Slurry section
 * 
 * Each batch (1st/2nd Attrition, HST 1st/2nd) has its own row.
 * Shows operator chip, timestamp, and edit history per batch.
 */

const BATCH_OPTIONS = [
  { group: 'Attrition Mills', options: [
    { label: '1st Attrition Mill — 1.6 MT', value: 'Attrition-1st-1.6MT' },
    { label: '2nd Attrition Mill — 1.2 MT', value: 'Attrition-2nd-1.2MT' },
  ]},
  { group: 'HST (High Speed Tank)', options: [
    { label: 'HST 1st — 8 MT', value: 'HST-1st-8MT' },
    { label: 'HST 2nd — 6 MT', value: 'HST-2nd-6MT' },
  ]},
]

const DEFAULT_INPUTS = [
  'WATER', 'Crude Sulphur', 'Sulphur powder', 'Fine powder', 
  'Gujmol DN Liquid', 'Gujmol DN Powder', 'Tamol DN Powder', 
  'FBPP', 'FZ1', 'Defoamer', 'China Clay', 'Domsjo DS-10', 
  'Domsjo DA-30', 'Borresperse-NA', 'Borresperse-Ca', 'Greensperse-Ca',
]

function emptySlurryBatchRow() {
  return {
    batch_id: '',
    batch_name: '',
    inputs: [],  // { id, name, qty }
    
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

export default function SlurryOperatorDraft() {
  const { user } = useAuth()
  const [date, setDate] = useState('')
  const [rows, setRows] = useState({})
  const [saving, setSaving] = useState({})
  const [errors, setErrors] = useState({})
  
  // Load saved batches for this date
  useEffect(() => {
    if (!date || !supabaseReady || !supabase) return
    
    ;(async () => {
      try {
        const { data, error } = await supabase
          .from('slurry_hourly_draft')
          .select('batch_no, values, operator_name, last_saved_at')
          .eq('log_date', date)
          .order('last_saved_at', { ascending: true })
        
        if (error) throw error
        
        const loaded = {}
        ;(data || []).forEach(r => {
          if (r && r.batch_no && r.values) {
            loaded[r.batch_no] = {
              ...emptySlurryBatchRow(),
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
      const batch = prev[batchNo] || emptySlurryBatchRow()
      const updated = { ...batch, [field]: value, saved: false }
      updated.__ts = stampFieldTs(batch.__ts, field, batch[field], value)
      return { ...prev, [batchNo]: updated }
    })
  }, [])
  
  const addInput = useCallback((batchNo) => {
    setRows(prev => {
      const batch = prev[batchNo] || emptySlurryBatchRow()
      const inputs = Array.isArray(batch.inputs) ? [...batch.inputs] : []
      inputs.push({ id: `inp-${Date.now()}`, name: '', qty: '' })
      return {
        ...prev,
        [batchNo]: { ...batch, inputs, saved: false }
      }
    })
  }, [])
  
  const updateInput = useCallback((batchNo, inputId, field, value) => {
    setRows(prev => {
      const batch = prev[batchNo] || emptySlurryBatchRow()
      const inputs = Array.isArray(batch.inputs) ? batch.inputs.map(inp => 
        inp.id === inputId ? { ...inp, [field]: value } : inp
      ) : []
      return {
        ...prev,
        [batchNo]: { ...batch, inputs, saved: false }
      }
    })
  }, [])
  
  const removeInput = useCallback((batchNo, inputId) => {
    setRows(prev => {
      const batch = prev[batchNo] || emptySlurryBatchRow()
      const inputs = Array.isArray(batch.inputs) 
        ? batch.inputs.filter(inp => inp.id !== inputId)
        : []
      return {
        ...prev,
        [batchNo]: { ...batch, inputs, saved: false }
      }
    })
  }, [])
  
  const saveBatch = useCallback(async (batchNo) => {
    if (!date || !supabaseReady || !supabase || !user || !user.name) {
      setErrors(prev => ({ ...prev, [batchNo]: 'Missing required data' }))
      return
    }
    
    setSaving(prev => ({ ...prev, [batchNo]: true }))
    
    try {
      const batch = rows[batchNo] || emptySlurryBatchRow()
      const nowIso = new Date().toISOString()
      
      // Read current row for conflict resolution
      let mergedValues = batch
      try {
        const { data } = await supabase
          .from('slurry_hourly_draft')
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
        .from('slurry_hourly_draft')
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
    const newNo = `SLU-${Date.now().toString(36).toUpperCase()}`
    setRows(prev => ({ ...prev, [newNo]: emptySlurryBatchRow() }))
  }, [])
  
  return (
    <div className="slurry-operator-draft">
      <div className="slurry-header">
        <h2>Slurry Consumption - Per-Batch Saves</h2>
        <div className="slurry-meta">
          <label>Date</label>
          <input 
            type="date" 
            value={date} 
            onChange={e => setDate(e.target.value)}
          />
        </div>
      </div>
      
      <div className="slurry-rows">
        {Object.entries(rows).map(([batchNo, batch]) => (
          <div key={batchNo} className="slurry-batch">
            <div className="slurry-info">
              <div className="batch-id">{batchNo}</div>
              {batch.operator_name && (
                <div className="operator-chip">{batch.operator_name}</div>
              )}
              {batch.timestamp && (
                <div className="timestamp-display">{batch.timestamp}</div>
              )}
            </div>
            
            <div className="slurry-fields">
              <div className="field-group">
                <label>Batch Name / Type</label>
                <select 
                  value={batch.batch_name} 
                  onChange={e => updateBatch(batchNo, 'batch_name', e.target.value)}
                >
                  <option value="">—</option>
                  {BATCH_OPTIONS.map(group => (
                    <optgroup key={group.group} label={group.group}>
                      {group.options.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="inputs-section">
              <div className="inputs-header">Materials & Quantities</div>
              {Array.isArray(batch.inputs) && batch.inputs.map((inp, idx) => (
                <div key={inp.id} className="input-row">
                  <select 
                    value={inp.name}
                    onChange={e => updateInput(batchNo, inp.id, 'name', e.target.value)}
                  >
                    <option value="">—</option>
                    {DEFAULT_INPUTS.map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <input 
                    type="text" 
                    placeholder="Qty"
                    value={inp.qty}
                    onChange={e => updateInput(batchNo, inp.id, 'qty', e.target.value)}
                  />
                  <button 
                    onClick={() => removeInput(batchNo, inp.id)}
                    className="remove-btn"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button 
                onClick={() => addInput(batchNo)}
                className="add-input-btn"
              >
                + Add Material
              </button>
            </div>
            
            <div className="slurry-actions">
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
