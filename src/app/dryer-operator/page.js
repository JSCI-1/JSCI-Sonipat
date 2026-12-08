'use client'

import Sidebar from '@/components/Sidebar'
import '../page.css'

export default function DryerOperator() {
  return (
    <div className="app-container">
      <Sidebar activePage="dryer-operator" />
      <main className="main-content">
        <div className="dashboard-header">
          <h1>Dryer Operator</h1>
          <p>Manage dryer operations, temperature monitoring, and batch status</p>
        </div>

        <div className="section-container">
          <div className="card">
            <h3>Dryer Status</h3>
            <p>Dryer is currently: <strong>Idle</strong></p>
          </div>

          <div className="card">
            <h3>Temperature Monitor</h3>
            <p>Current Temperature: <strong>--°C</strong></p>
          </div>

          <div className="card">
            <h3>Batch Selection</h3>
            <p>No active batch selected</p>
          </div>

          <div className="card">
            <h3>Operation Controls</h3>
            <button className="btn btn-primary">Start Dryer</button>
            <button className="btn btn-secondary">Stop Dryer</button>
          </div>

          <div className="card">
            <h3>Operation Logs</h3>
            <p>No logs available</p>
          </div>
        </div>
      </main>
    </div>
  )
}
