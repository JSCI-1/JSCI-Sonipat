'use client'

import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import ProtectedPage from '@/components/ProtectedPage'
import React, { Suspense } from 'react'
import { SECTIONS } from '@/utils/roleConfig'

const QualityCheck = React.lazy(() => import('@/components/QualityCheck/QualityCheck'))

function QualityControlLoader() {
  return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>
}

export default function QualityControlPage() {
  return (
    <ProtectedPage section={SECTIONS.QUALITY_CONTROL} accessMode="write">
      <div className="app">
        <Header />
        <TopNav />
        <main className="main-content">
          <Suspense fallback={<QualityControlLoader />}>
            <QualityCheck user={null} />
          </Suspense>
        </main>
        <footer className="app-footer">
          <span>Online</span>
          <span>SONIPAT/PROD/01 · Rev 01</span>
        </footer>
      </div>
    </ProtectedPage>
  )
}

