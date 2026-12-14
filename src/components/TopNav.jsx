'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/utils/useAuth'
import { getUserAccessibleSections, getSectionLabel } from '@/utils/roleConfig'
import { SECTIONS } from '@/utils/roleConfig'
import './TopNav.css'

export default function TopNav() {
  const pathname = usePathname()
  const { user } = useAuth()

  // Map internal section keys to display metadata
  const sectionMetadata = {
    [SECTIONS.DASHBOARD]: { label: 'Dashboard', path: '/dashboard' },
    [SECTIONS.DRYER_OPERATOR]: { label: 'Dryer Operator', path: '/dryer-operator' },
    [SECTIONS.QUALITY_CONTROL]: { label: 'Quality Control', path: '/quality-control' },
    [SECTIONS.BATCH_OPERATOR]: { label: 'Batch Operator', path: '/batch-operator' },
    [SECTIONS.SLURRY_OPERATOR]: { label: 'Slurry Operator', path: '/slurry-operator' },
    [SECTIONS.THERMOPACK_OPERATOR]: { label: 'Thermopack Operator', path: '/thermopack-operator' },
    [SECTIONS.STORE]: { label: 'Store', path: '/store' },
  }

  // Filter tabs based on user's role
  let accessibleSections = [SECTIONS.DASHBOARD]  // Always show dashboard
  if (user && user.role) {
    accessibleSections = getUserAccessibleSections({ role: user.role, is_admin: user.is_admin })
  }

  const tabs = accessibleSections
    .map(section => sectionMetadata[section])
    .filter(Boolean)

  return (
    <nav className="top-nav">
      {tabs.map((tab) => (
        <Link
          key={tab.path}
          href={tab.path}
          className={`top-nav-tab ${pathname === tab.path ? 'active' : ''}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  )
}
