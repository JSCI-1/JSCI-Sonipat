'use client'

import Header from '@/components/Header'
import BackToAdminWrapper from '@/components/BackToAdminWrapper'
import DryerSection from '@/components/DryerSection'
import './dryer.css'

export default function DryerOperator() {
  return (
    <div className="app">
      <Header />
      <BackToAdminWrapper sectionTitle="Dryer Operator" />
      <main className="main-content">
        <DryerSection user={null} />
      </main>
      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
