'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import TopNav from './TopNav'
import './BackToAdmin.css'

/**
 * Renders either:
 *  - A "← Back to all sections" bar (when ?from=admin is in the URL)
 *  - The normal TopNav (all other cases)
 *
 * Also shows the section title below the back button, matching the design
 * in the reference screenshots.
 */
export default function BackToAdmin({ sectionTitle }) {
  const router = useRouter()
  const params = useSearchParams()
  const fromAdmin = params.get('from') === 'admin'

  if (!fromAdmin) {
    return <TopNav />
  }

  return (
    <div className="bta-wrap">
      <button
        type="button"
        className="bta-back"
        onClick={() => router.push('/dashboard')}
      >
        ← Back to all sections
      </button>
      {sectionTitle && (
        <h2 className="bta-title">{sectionTitle}</h2>
      )}
    </div>
  )
}
