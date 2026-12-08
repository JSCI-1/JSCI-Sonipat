'use client'

import { useState } from 'react'
import Sidebar from '@/components/Sidebar'
import './page.css'

export default function Dashboard() {
  const [activePage, setActivePage] = useState('dashboard')

  return (
    <div className="app-container">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <main className="main-content">
        <div className="dashboard-header">
          <h1>Sonipat Factory Operations</h1>
          <p>Select a section from the sidebar to get started</p>
        </div>
        
        <div className="dashboard-cards">
          <div className="card">
            <h2>Dryer Operator</h2>
            <p>Manage dryer operations and monitoring</p>
          </div>
          <div className="card">
            <h2>Quality Control</h2>
            <p>Quality checks and test results</p>
          </div>
          <div className="card">
            <h2>Batch Operator</h2>
            <p>Batch creation and tracking</p>
          </div>
          <div className="card">
            <h2>Slurry Operator</h2>
            <p>Slurry preparation and monitoring</p>
          </div>
          <div className="card">
            <h2>Thermopack Operator</h2>
            <p>Thermopack operations</p>
          </div>
          <div className="card">
            <h2>Store</h2>
            <p>Inventory and storage management</p>
          </div>
        </div>
      </main>
    </div>
  )
}
