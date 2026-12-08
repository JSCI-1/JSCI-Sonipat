'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import '../page.css'

export default function QualityControl() {
  return (
    <div className="app">
      <Header />
      <TopNav />

      <main className="main-content">
        <div className="dashboard-section">
          <h1>Quality Control</h1>
          <p>Quality checks, test results, and defect tracking</p>
        </div>
      </main>

      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
