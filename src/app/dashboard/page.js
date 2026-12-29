'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import './dashboard.css'

const SECTIONS = [
  {
    key: 'production',
    label: 'Production',
    path: '/production-activity?from=admin',
    icon: '📊',
    color: '#7c3aed',
    bg: 'linear-gradient(135deg, #f3f0ff 0%, #ede9fe 100%)',
    border: '#7c3aed',
  },
  {
    key: 'quality-control',
    label: 'Quality Control',
    path: '/quality-control?from=admin',
    icon: '✅',
    color: '#059669',
    bg: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
    border: '#059669',
  },
  {
    key: 'quality-records',
    label: 'Quality Control Records',
    path: '/quality-control?tab=records&from=admin',
    icon: '📋',
    color: '#059669',
    bg: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
    border: '#059669',
  },
  {
    key: 'batch-operator',
    label: 'Batch Operator',
    path: '/batch-operator?from=admin',
    icon: '👥',
    color: '#d97706',
    bg: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
    border: '#d97706',
  },
  {
    key: 'batch-records',
    label: 'Batch Operator Records',
    path: '/batch-operator?tab=records&from=admin',
    icon: '📋',
    color: '#d97706',
    bg: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
    border: '#d97706',
  },
  {
    key: 'slurry-operator',
    label: 'Slurry Operator',
    path: '/slurry-operator?from=admin',
    icon: '💧',
    color: '#2563eb',
    bg: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
    border: '#2563eb',
  },
  {
    key: 'slurry-records',
    label: 'Slurry Operator Records',
    path: '/slurry-operator?tab=records&from=admin',
    icon: '📋',
    color: '#2563eb',
    bg: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
    border: '#2563eb',
  },
  {
    key: 'thermopack',
    label: 'Thermopack Operator',
    path: '/thermopack-operator?from=admin',
    icon: '🔥',
    color: '#dc2626',
    bg: 'linear-gradient(135deg, #fff5f5 0%, #fee2e2 100%)',
    border: '#dc2626',
  },
  {
    key: 'dryer',
    label: 'Dryer Operator',
    path: '/dryer-operator?from=admin',
    icon: '⚙️',
    color: '#0891b2',
    bg: 'linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)',
    border: '#0891b2',
  },
  {
    key: 'dryer-records',
    label: 'Dryer Operator Records',
    path: '/dryer-operator?tab=records&from=admin',
    icon: '📋',
    color: '#0891b2',
    bg: 'linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)',
    border: '#0891b2',
  },
  {
    key: 'store',
    label: 'Store',
    path: '/store?from=admin',
    icon: '🏪',
    color: '#16a34a',
    bg: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
    border: '#16a34a',
    single: true,
  },
]

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('auth_token')
    if (!token) { router.push('/login'); return }
    setUser({
      name:        localStorage.getItem('user_name')        || '',
      role:        localStorage.getItem('user_role')        || '',
      department:  localStorage.getItem('user_department')  || '',
      designation: localStorage.getItem('user_designation') || '',
    })
    setLoading(false)
  }, [router])

  if (loading) {
    return (
      <div className="ap-loading">
        <div className="ap-spinner" />
      </div>
    )
  }

  const isAdmin = user?.role === 'admin'

  // Non-admins: redirect straight to their section
  if (!isAdmin) {
    const roleMap = {
      quality_check:       '/quality-control',
      dryer_operator:      '/dryer-operator',
      batch_operator:      '/batch-operator',
      slurry_operator:     '/slurry-operator',
      thermopack_operator: '/thermopack-operator',
    }
    const dest = roleMap[user?.role] || '/quality-control'
    router.replace(dest)
    return null
  }

  // Build grid rows of 2 (last item centred if odd)
  const pairs = []
  for (let i = 0; i < SECTIONS.length; i += 2) {
    pairs.push(SECTIONS.slice(i, i + 2))
  }

  return (
    <div className="ap-page">
      <Header />

      <main className="ap-main">
        <div className="ap-title-block">
          <div className="ap-title-line" />
          <h1 className="ap-title">Admin Panel</h1>
          <div className="ap-title-line" />
        </div>
        <p className="ap-subtitle">Select a section to continue</p>

        <div className="ap-grid">
          {pairs.map((pair, ri) => (
            <div
              key={ri}
              className={`ap-row${pair.length === 1 ? ' ap-row-single' : ''}`}
            >
              {pair.map(section => (
                <button
                  key={section.key}
                  className="ap-card"
                  style={{
                    background: section.bg,
                    borderLeft: `5px solid ${section.border}`,
                  }}
                  onClick={() => router.push(section.path)}
                >
                  <div
                    className="ap-icon"
                    style={{ background: `${section.color}22`, color: section.color }}
                  >
                    <span>{section.icon}</span>
                  </div>
                  <span
                    className="ap-label"
                    style={{ color: '#1e293b' }}
                  >
                    {section.label}
                  </span>
                  <span className="ap-arrow" style={{ color: section.color }}>→</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </main>

      <footer className="ap-footer">
        <span>Sonipat Factory · Operations &amp; Quality Control</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
