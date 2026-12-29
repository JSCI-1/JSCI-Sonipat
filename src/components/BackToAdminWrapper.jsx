'use client'

import { Suspense } from 'react'
import BackToAdmin from './BackToAdmin'
import TopNav from './TopNav'

export default function BackToAdminWrapper({ sectionTitle }) {
  return (
    <Suspense fallback={<TopNav />}>
      <BackToAdmin sectionTitle={sectionTitle} />
    </Suspense>
  )
}
