'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import './page.css'

export default function Dashboard() {
  return (
    <div className="app">
      <Header />
      <TopNav />

      <main className="main-content">
        <div className="dashboard-section">
          <h1>Welcome to Sonipat Factory Operations</h1>
          <p>Select a section from the navigation above to get started</p>
        </div>
      </main>

      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
