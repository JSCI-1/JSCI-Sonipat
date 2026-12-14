'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import ProtectedPage from '@/components/ProtectedPage'
import SlurryOperatorDraft from '@/components/SlurryOperatorDraft'
import { SECTIONS } from '@/utils/roleConfig'

export default function SlurryOperatorPage() {
  return (
    <ProtectedPage section={SECTIONS.SLURRY_OPERATOR} accessMode="write">
      <div className="app">
        <Header />
        <TopNav />
        <main className="main-content">
          <SlurryOperatorDraft />
        </main>
        <footer className="app-footer">
          <span>Online</span>
          <span>SONIPAT/PROD/01 · Rev 01</span>
        </footer>
      </div>
    </ProtectedPage>
  )
}
