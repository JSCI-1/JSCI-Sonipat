'use client'

import Sidebar from '@/components/Sidebar'
import '../page.css'

export default function BatchOperator() {
  return (
    <div className="app-container">
      <Sidebar activePage="batch-operator" />
      <main className="main-content">
        <div className="dashboard-header">
          <h1>Batch Operator</h1>
          <p>Create, track, and manage batches across all stations</p>
        </div>

        <div className="section-container">
          <div className="card">
            <h3>Create New Batch</h3>
            <p>Create a new batch for processing</p>
            <button className="btn btn-primary">Create Batch</button>
          </div>

          <div className="card">
            <h3>Active Batches</h3>
            <p>View and manage active batches</p>
          </div>

          <div className="card">
            <h3>Batch Assignment</h3>
            <p>Assign batches to operators</p>
          </div>

          <div className="card">
            <h3>Batch Status</h3>
            <p>Monitor batch progress across all stations</p>
          </div>

          <div className="card">
            <h3>Batch History</h3>
            <p>View completed and historical batches</p>
          </div>

          <div className="card">
            <h3>Traceability</h3>
            <p>Batch material traceability and origin</p>
          </div>
        </div>
      </main>
    </div>
  )
}
