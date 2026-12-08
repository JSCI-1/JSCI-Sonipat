'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import '../page.css'

export default function Store() {
  return (
    <div className="app">
      <Header />
      <TopNav />

      <main className="main-content">
        <div className="dashboard-section">
          <h1>Store</h1>
          <p>Inventory management, storage conditions, and item tracking</p>
        </div>
      </main>

      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
