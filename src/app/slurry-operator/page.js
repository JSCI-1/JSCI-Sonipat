'use client'

import Sidebar from '@/components/Sidebar'
import '../page.css'

export default function SlurryOperator() {
  return (
    <div className="app-container">
      <Sidebar activePage="slurry-operator" />
      <main className="main-content">
        <div className="dashboard-header">
          <h1>Slurry Operator</h1>
          <p>Slurry preparation, mixing, and consistency monitoring</p>
        </div>

        <div className="section-container">
          <div className="card">
            <h3>Slurry Mix Recipe</h3>
            <p>View current mix recipe and ingredients</p>
          </div>

          <div className="card">
            <h3>Ingredient Entry</h3>
            <p>Log ingredient additions</p>
            <button className="btn btn-primary">Add Ingredient</button>
          </div>

          <div className="card">
            <h3>Mixing Status</h3>
            <p>Monitor mixing progress and status</p>
          </div>

          <div className="card">
            <h3>Consistency Checks</h3>
            <p>Record consistency measurements</p>
          </div>

          <div className="card">
            <h3>Slurry Tank Status</h3>
            <p>Monitor tank levels and conditions</p>
          </div>

          <div className="card">
            <h3>Consumption Log</h3>
            <p>Track slurry consumption and usage</p>
          </div>
        </div>
      </main>
    </div>
  )
}
