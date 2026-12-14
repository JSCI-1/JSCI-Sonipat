'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import SlurryOperator from '@/components/SlurryOperator'

export default function SlurryOperatorPage() {
  return (
    <div className="app">
      <Header />
      <TopNav />
      <main className="main-content">
        <SlurryOperator user={null} />
      </main>
      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
