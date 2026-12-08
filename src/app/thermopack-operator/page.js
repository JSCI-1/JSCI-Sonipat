'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import '../page.css'

export default function ThermopackOperator() {
  return (
    <div className="app">
      <Header />
      <TopNav />

      <main className="main-content">
        <div className="dashboard-section">
          <h1>Thermopack Operator</h1>
          <p>Thermopack operations, charging, and thermal management</p>
        </div>
      </main>

      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
