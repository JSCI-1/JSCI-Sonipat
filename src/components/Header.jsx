'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import './Header.css'

export default function Header() {
  const router = useRouter()
  const [userName, setUserName] = useState('')

  useEffect(() => {
    setUserName(localStorage.getItem('user_name') || '')
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_name')
    localStorage.removeItem('user_phone')
    localStorage.removeItem('user_role')
    localStorage.removeItem('user_department')
    localStorage.removeItem('user_designation')
    document.cookie = 'auth_token=; path=/; max-age=0'
    document.cookie = 'user_role=; path=/; max-age=0'
    router.push('/login')
  }

  return (
    <header className="header">
      <div className="header-left">
        <div className="header-title">Sonipat Factory</div>
        <div className="header-subtitle">Operations & Quality Control</div>
      </div>

      {userName && (
        <div className="header-right">
          <span className="header-username">👤 {userName}</span>
          <button className="header-logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}
    </header>
  )
}
