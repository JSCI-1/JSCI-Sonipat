'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import ProtectedPage from '@/components/ProtectedPage'
import DryerSection from '@/components/DryerSection'
import { SECTIONS } from '@/utils/roleConfig'
import './dryer.css'

export default function DryerOperator() {
  return (
    <ProtectedPage section={SECTIONS.DRYER_OPERATOR} accessMode="write">
      <div className="app">
        <Header />
        <TopNav />

        <main className="main-content">
          <DryerSection user={null} />
        </main>

        <footer className="app-footer">
          <span>Online</span>
          <span>SONIPAT/PROD/01 · Rev 01</span>
        </footer>
      </div>
    </ProtectedPage>
  )
}

