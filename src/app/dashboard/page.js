'use client'

import { useAuth } from '@/utils/useAuth'
import Header from '@/components/Header'
import TopNav from '@/components/TopNav'
import './dashboard.css'

export default function DashboardPage() {
  const { user, loading, logout } = useAuth()

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="loading-spinner">Loading...</div>
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <Header />
      <TopNav />

      <main className="dashboard-main">
        <div className="welcome-section">
          <h1>Welcome, {user?.name}! 👋</h1>
          
          <div className="user-info">
            <div className="info-row">
              <span className="label">Phone:</span>
              <span className="value">{user?.phone}</span>
            </div>
            <div className="info-row">
              <span className="label">Department:</span>
              <span className="value">{user?.department}</span>
            </div>
            <div className="info-row">
              <span className="label">Designation:</span>
              <span className="value">{user?.designation}</span>
            </div>
            <div className="info-row">
              <span className="label">Role:</span>
              <span className="value role-badge">{user?.role?.replace(/_/g, ' ').toUpperCase()}</span>
            </div>
          </div>

          <button onClick={logout} className="btn-logout">
            Logout
          </button>
        </div>

        <div className="dashboard-content">
          <p>Select a section from the navigation to get started.</p>
        </div>
      </main>

      <footer className="app-footer">
        <span>Online</span>
        <span>SONIPAT/PROD/01 · Rev 01</span>
      </footer>
    </div>
  )
}
