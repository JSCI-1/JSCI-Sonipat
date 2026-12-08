'use client'

import Sidebar from '@/components/Sidebar'
import '../page.css'

export default function ThermopackOperator() {
  return (
    <div className="app-container">
      <Sidebar activePage="thermopack-operator" />
      <main className="main-content">
        <div className="dashboard-header">
          <h1>Thermopack Operator</h1>
          <p>Thermopack operations, charging, and thermal management</p>
        </div>

        <div className="section-container">
          <div className="card">
            <h3>Thermopack Status</h3>
            <p>Thermopack Status: <strong>Ready</strong></p>
          </div>

          <div className="card">
            <h3>Charge/Discharge</h3>
            <p>Manage thermopack charging cycles</p>
            <button className="btn btn-primary">Start Charge</button>
            <button className="btn btn-secondary">Discharge</button>
          </div>

          <div className="card">
            <h3>Temperature Settings</h3>
            <p>Configure and monitor temperatures</p>
          </div>

          <div className="card">
            <h3>Pack Assignment</h3>
            <p>Assign packs to batches</p>
          </div>

          <div className="card">
            <h3>Performance Logs</h3>
            <p>View thermopack performance history</p>
          </div>

          <div className="card">
            <h3>Maintenance</h3>
            <p>Maintenance schedules and logs</p>
          </div>
        </div>
      </main>
    </div>
  )
}
