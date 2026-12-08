'use client'

import { useState } from 'react'
import './DryerForm.css'

export default function DryerForm({ onBack, shift }) {
  const [formData, setFormData] = useState({
    time: '08:00',
    batch: '',
    tempInlet: '',
    tempOutlet: '',
    tempActual: '',
    tempFBD1: '',
    tempFBD2: '',
    tempChamber: '',
    atomizer: '',
    feedFC: '',
    pressure: '',
    bagsPer: '',
    bagSize: '',
    bagsPerHr50: '',
    bagSizeWt50: '',
    colour: '',
    remarks: '',
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSave = () => {
    alert('Entry saved successfully!')
    onBack()
  }

  return (
    <div className="dr-wrapper">
      <div className="dr-title-bar">
        <div>
          <h1 className="dr-title">New Dryer Entry - {shift} Shift</h1>
        </div>
        <button className="dr-back-btn" onClick={onBack}>
          ← Back
        </button>
      </div>

      <div className="dr-form-wrapper">
        <form className="dryer-form">
          {/* Time & Batch Section */}
          <div className="form-section">
            <h3>Basic Information</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Time</label>
                <select name="time" value={formData.time} onChange={handleChange}>
                  <option value="08:00">08:00</option>
                  <option value="09:00">09:00</option>
                  <option value="10:00">10:00</option>
                  <option value="11:00">11:00</option>
                </select>
              </div>
              <div className="form-group">
                <label>Batch No.</label>
                <input
                  type="text"
                  name="batch"
                  value={formData.batch}
                  onChange={handleChange}
                  placeholder="Enter batch number"
                />
              </div>
            </div>
          </div>

          {/* Temperature Section */}
          <div className="form-section">
            <h3>Temperature Readings (°C)</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Inlet</label>
                <input
                  type="number"
                  name="tempInlet"
                  value={formData.tempInlet}
                  onChange={handleChange}
                  placeholder="Inlet temp"
                />
              </div>
              <div className="form-group">
                <label>Outlet</label>
                <input
                  type="number"
                  name="tempOutlet"
                  value={formData.tempOutlet}
                  onChange={handleChange}
                  placeholder="Outlet temp"
                />
              </div>
              <div className="form-group">
                <label>Actual</label>
                <input
                  type="number"
                  name="tempActual"
                  value={formData.tempActual}
                  onChange={handleChange}
                  placeholder="Actual temp"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>FBD-1</label>
                <input
                  type="number"
                  name="tempFBD1"
                  value={formData.tempFBD1}
                  onChange={handleChange}
                  placeholder="FBD-1 temp"
                />
              </div>
              <div className="form-group">
                <label>FBD-2</label>
                <input
                  type="number"
                  name="tempFBD2"
                  value={formData.tempFBD2}
                  onChange={handleChange}
                  placeholder="FBD-2 temp"
                />
              </div>
              <div className="form-group">
                <label>Chamber</label>
                <input
                  type="number"
                  name="tempChamber"
                  value={formData.tempChamber}
                  onChange={handleChange}
                  placeholder="Chamber temp"
                />
              </div>
            </div>
          </div>

          {/* System Parameters */}
          <div className="form-section">
            <h3>System Parameters</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Atomizer Frequency</label>
                <input
                  type="text"
                  name="atomizer"
                  value={formData.atomizer}
                  onChange={handleChange}
                  placeholder="Frequency"
                />
              </div>
              <div className="form-group">
                <label>Feed F.C.</label>
                <input
                  type="text"
                  name="feedFC"
                  value={formData.feedFC}
                  onChange={handleChange}
                  placeholder="Feed F.C."
                />
              </div>
              <div className="form-group">
                <label>Pressure</label>
                <input
                  type="text"
                  name="pressure"
                  value={formData.pressure}
                  onChange={handleChange}
                  placeholder="Pressure"
                />
              </div>
            </div>
          </div>

          {/* Production */}
          <div className="form-section">
            <h3>Production (25 kg bags)</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Bags/Hour</label>
                <input
                  type="number"
                  name="bagsPer"
                  value={formData.bagsPer}
                  onChange={handleChange}
                  placeholder="No. of bags"
                />
              </div>
              <div className="form-group">
                <label>Bag Size (kg)</label>
                <input
                  type="number"
                  name="bagSize"
                  value={formData.bagSize}
                  onChange={handleChange}
                  placeholder="Bag size"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Bags/Hour (50kg)</label>
                <input
                  type="number"
                  name="bagsPerHr50"
                  value={formData.bagsPerHr50}
                  onChange={handleChange}
                  placeholder="No. of bags"
                />
              </div>
              <div className="form-group">
                <label>Bag Size 50kg</label>
                <input
                  type="number"
                  name="bagSizeWt50"
                  value={formData.bagSizeWt50}
                  onChange={handleChange}
                  placeholder="Bag size"
                />
              </div>
            </div>
          </div>

          {/* Quality */}
          <div className="form-section">
            <h3>Quality</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Colour</label>
                <input
                  type="text"
                  name="colour"
                  value={formData.colour}
                  onChange={handleChange}
                  placeholder="Enter colour"
                />
              </div>
            </div>
          </div>

          {/* Remarks */}
          <div className="form-section">
            <h3>Remarks</h3>
            <div className="form-group full-width">
              <textarea
                name="remarks"
                value={formData.remarks}
                onChange={handleChange}
                placeholder="Enter any remarks..."
                rows="4"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onBack}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSave}
            >
              Save Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
