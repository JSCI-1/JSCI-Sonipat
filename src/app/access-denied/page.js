'use client'

import { useAuth } from '@/utils/useAuth'
import { accessDeniedPage } from '@/utils/accessControl'
import Header from '@/components/Header'
import './access-denied.css'

export default function AccessDeniedPage() {
  const { user, loading, logout } = useAuth()

  if (loading) {
    return (
      <div className="access-denied-page">
        <div className="loading-spinner">Loading...</div>
      </div>
    )
  }

  const pageData = accessDeniedPage(user)

  return (
    <div className="access-denied-page">
      <Header />

      <main className="access-denied-main">
        <div className="access-denied-container">
          <div className="access-denied-icon">🔐</div>
          <h1 className="access-denied-title">{pageData.title}</h1>
          <p className="access-denied-message">{pageData.message}</p>
          <p className="access-denied-description">{pageData.description}</p>

          {user && (
            <div className="access-denied-info">
              <p>
                <strong>User:</strong> {user.name || 'Unknown'}
              </p>
              {user.role && (
                <p>
                  <strong>Role:</strong> {user.role.replace(/_/g, ' ').toUpperCase()}
                </p>
              )}
            </div>
          )}

          <button onClick={logout} className="btn-logout-ad">
            Logout
          </button>
        </div>
      </main>

      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
