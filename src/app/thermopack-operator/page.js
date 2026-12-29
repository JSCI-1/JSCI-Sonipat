'use client'

import Header from '@/components/Header'
import BackToAdminWrapper from '@/components/BackToAdminWrapper'
import ThermpackJobCard from '@/components/ThermpackJobCard'

export default function ThermopackOperatorPage() {
  return (
    <div className="app">
      <Header />
      <BackToAdminWrapper sectionTitle="Thermopack Operator" />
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
