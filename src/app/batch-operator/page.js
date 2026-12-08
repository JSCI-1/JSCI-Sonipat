'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import SlurryWrapper from '@/components/SlurryWrapper'

export default function BatchOperatorPage() {
  return (
    <div className="app">
      <Header />
      <TopNav />
      <main className="main-content">
        <SlurryWrapper />
      </main>
      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
