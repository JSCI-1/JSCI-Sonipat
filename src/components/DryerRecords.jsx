'use client'

import { useState } from 'react'

export default function DryerRecords({ onNewEntry, selectedShift, setSelectedShift }) {
  const [records, setRecords] = useState([
    {
      id: 1,
      date: '2024-12-08',
      shift: 'Day',
      time: '08:00',
      batch: 'BATCH-001',
      tempInlet: 85,
      tempOutlet: 65,
      bagsPer: 150,
      bagSize: 25,
      kgPerHr: 3750,
      operator: 'Operator 1',
      status: 'Complete',
    },
    {
      id: 2,
      date: '2024-12-08',
      shift: 'Day',
      time: '09:00',
      batch: 'BATCH-001',
      tempInlet: 86,
      tempOutlet: 66,
      bagsPer: 155,
      bagSize: 25,
      kgPerHr: 3875,
      operator: 'Operator 1',
      status: 'Complete',
    },
  ])

  return (
    <div className="dr-wrapper">
      <div className="dr-title-bar">
        <div>
          <h1 className="dr-title">Dryer Operations - View Records</h1>
        </div>
        <button className="dr-back-btn" onClick={onNewEntry}>
          + New Entry
        </button>
      </div>

      <div className="dr-content">
        <div className="shift-selector">
          <label>
            <input
              type="radio"
              name="shift"
              value="Day"
              checked={selectedShift === 'Day'}
              onChange={(e) => setSelectedShift(e.target.value)}
            />
            Day Shift
          </label>
          <label>
            <input
              type="radio"
              name="shift"
              value="Night"
              checked={selectedShift === 'Night'}
              onChange={(e) => setSelectedShift(e.target.value)}
            />
            Night Shift
          </label>
        </div>

        <div className="records-table-wrapper">
          <table className="records-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Batch No.</th>
                <th>Temp Inlet (°C)</th>
                <th>Temp Outlet (°C)</th>
                <th>Bags/Hr</th>
                <th>Bag Size (kg)</th>
                <th>Kg/Hr</th>
                <th>Operator</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {records
                .filter((r) => r.shift === selectedShift)
                .map((record) => (
                  <tr key={record.id}>
                    <td>{record.date}</td>
                    <td>{record.time}</td>
                    <td>{record.batch}</td>
                    <td>{record.tempInlet}</td>
                    <td>{record.tempOutlet}</td>
                    <td>{record.bagsPer}</td>
                    <td>{record.bagSize}</td>
                    <td>{record.kgPerHr}</td>
                    <td>{record.operator}</td>
                    <td className={`status ${record.status.toLowerCase()}`}>
                      {record.status}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
