'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import './TopNav.css'

export default function TopNav() {
  const pathname = usePathname()

  const tabs = [
    { label: 'Dryer Operator', path: '/dryer-operator' },
    { label: 'Quality Control', path: '/quality-control' },
    { label: 'Batch Operator', path: '/batch-operator' },
    { label: 'Slurry Operator', path: '/slurry-operator' },
    { label: 'Thermopack Operator', path: '/thermopack-operator' },
    { label: 'Store', path: '/store' },
  ]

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
