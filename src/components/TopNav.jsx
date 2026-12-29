'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import './TopNav.css'

// Which tabs each role is allowed to see.
// Admins see everything — handled below by checking role === 'admin'.
const ROLE_TABS = {
  dryer_operator: [
    { label: 'Dryer Operator', path: '/dryer-operator' },
  ],
  quality_check: [
    { label: 'Quality Control', path: '/quality-control' },
  ],
  batch_operator: [
    { label: 'Batch Operator', path: '/batch-operator' },
  ],
  slurry_operator: [
    { label: 'Slurry Operator', path: '/slurry-operator' },
  ],
  thermopack_operator: [
    { label: 'Thermopack Operator', path: '/thermopack-operator' },
  ],
}

const ALL_TABS = [
  { label: 'Dryer Operator',      path: '/dryer-operator' },
  { label: 'Quality Control',     path: '/quality-control' },
  { label: 'Batch Operator',      path: '/batch-operator' },
  { label: 'Slurry Operator',     path: '/slurry-operator' },
  { label: 'Thermopack Operator', path: '/thermopack-operator' },
  { label: 'Store',               path: '/store' },
  { label: 'Production Activity', path: '/production-activity' },
]

export default function TopNav() {
  const pathname = usePathname()
  const [tabs, setTabs] = useState([])

  useEffect(() => {
    const role = localStorage.getItem('user_role') || ''
    if (role === 'admin') {
      setTabs(ALL_TABS)
    } else {
      setTabs(ROLE_TABS[role] || [])
    }
  }, [])

  if (tabs.length === 0) return null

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
