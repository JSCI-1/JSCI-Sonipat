'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import ProtectedPage from '@/components/ProtectedPage'
import ThermpackJobCard from '@/components/ThermpackJobCard'
import { SECTIONS } from '@/utils/roleConfig'

export default function ThermopackOperatorPage() {
  return (
    <ProtectedPage section={SECTIONS.THERMOPACK_OPERATOR} accessMode="write">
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
    </ProtectedPage>
  )
}
