'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import './Sidebar.css'

export default function Sidebar({ activePage, setActivePage }) {
  const pathname = usePathname()

  const navItems = [
    { label: 'Dashboard', path: '/', id: 'dashboard' },
    { label: 'Dryer Operator', path: '/dryer-operator', id: 'dryer-operator' },
    { label: 'Quality Control', path: '/quality-control', id: 'quality-control' },
    { label: 'Batch Operator', path: '/batch-operator', id: 'batch-operator' },
    { label: 'Slurry Operator', path: '/slurry-operator', id: 'slurry-operator' },
    { label: 'Thermopack Operator', path: '/thermopack-operator', id: 'thermopack-operator' },
    { label: 'Store', path: '/store', id: 'store' },
  ]

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>Sonipat Factory</h2>
        <p>Operations Dashboard</p>
      </div>

      <nav className="sidebar-nav">
        <ul>
          {navItems.map((item) => (
            <li key={item.id}>
              <Link
                href={item.path}
                className={`nav-link ${pathname === item.path ? 'active' : ''}`}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar-footer">
        <p>Factory Operations System</p>
      </div>
    </aside>
  )
}
