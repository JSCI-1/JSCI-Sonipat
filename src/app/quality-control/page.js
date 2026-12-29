'use client'

import Header from '@/components/Header'
import BackToAdminWrapper from '@/components/BackToAdminWrapper'
import React, { Suspense } from 'react'

const QualityCheck = React.lazy(() => import('@/components/QualityCheck/QualityCheck'))

function QualityControlLoader() {
  return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>
}

export default function QualityControlPage() {
  return (
    <div className="app">
      <Header />
      <BackToAdminWrapper sectionTitle="Quality Control" />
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
  )
}
