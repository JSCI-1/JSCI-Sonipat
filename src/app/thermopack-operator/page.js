'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import ThermpackJobCard from '@/components/ThermpackJobCard'

export default function ThermopackOperatorPage() {
  return (
    <div className="app">
      <Header />
      <TopNav />
      <main className="main-content">
        <ThermpackJobCard user={null} />
      </main>
      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
