'use client'

import Sidebar from '@/components/Sidebar'
import '../page.css'

export default function QualityControl() {
  return (
    <div className="app-container">
      <Sidebar activePage="quality-control" />
      <main className="main-content">
        <div className="dashboard-header">
          <h1>Quality Control</h1>
          <p>Quality checks, test results, and defect tracking</p>
        </div>

        <div className="section-container">
          <div className="card">
            <h3>Quality Test Form</h3>
            <p>Enter new quality test results</p>
            <button className="btn btn-primary">New Test</button>
          </div>

          <div className="card">
            <h3>Test Results Log</h3>
            <p>View previous test results</p>
          </div>

          <div className="card">
            <h3>Pass/Fail Decisions</h3>
            <p>Recent quality decisions</p>
          </div>

          <div className="card">
            <h3>Quality Metrics</h3>
            <p>Quality performance dashboard</p>
          </div>

          <div className="card">
            <h3>Defect Tracking</h3>
            <p>Track and manage defects</p>
          </div>
        </div>
      </main>
    </div>
  )
}
