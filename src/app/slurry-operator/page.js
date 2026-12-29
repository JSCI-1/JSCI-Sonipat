'use client'

import Header from '@/components/Header'
import BackToAdminWrapper from '@/components/BackToAdminWrapper'
import SlurryOperator from '@/components/SlurryOperator'

export default function SlurryOperatorPage() {
  return (
    <div className="app">
      <Header />
      <BackToAdminWrapper sectionTitle="Slurry Operator" />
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
