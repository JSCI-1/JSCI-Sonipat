'use client'

import Header from '@/components/Header'
import BackToAdminWrapper from '@/components/BackToAdminWrapper'
import SlurryWrapper from '@/components/SlurryWrapper'

export default function BatchOperatorPage() {
  return (
    <div className="app">
      <Header />
      <BackToAdminWrapper sectionTitle="Batch Operator" />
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
