'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import ProtectedPage from '@/components/ProtectedPage'
import BatchOperatorDraft from '@/components/BatchOperatorDraft'
import { SECTIONS } from '@/utils/roleConfig'

export default function BatchOperatorPage() {
  return (
    <ProtectedPage section={SECTIONS.BATCH_OPERATOR} accessMode="write">
      <div className="app">
        <Header />
        <TopNav />
        <main className="main-content">
          <BatchOperatorDraft />
        </main>
        <footer className="app-footer">
          <span>Online</span>
          <span>SONIPAT/PROD/01 · Rev 01</span>
        </footer>
      </div>
    </ProtectedPage>
  )
}
