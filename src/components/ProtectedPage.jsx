'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/utils/useAuth'
import { userHasAccess } from '@/utils/accessControl'
import { SECTIONS } from '@/utils/roleConfig'

/**
 * ProtectedPage — Wraps a page to enforce role-based access.
 * 
 * Usage:
 *   <ProtectedPage section="dryer-operator" accessMode="write">
 *     <MyPageContent />
 *   </ProtectedPage>
 * 
 * If user lacks access, redirects to /access-denied.
 */
export default function ProtectedPage({
  section = SECTIONS.DASHBOARD,
  accessMode = 'read',
  children,
}) {
  const router = useRouter()
  const { user, loading } = useAuth()

  useEffect(() => {
    // Skip check while auth is loading
    if (loading) return

    // No user = login page will catch it, but add safety check
    if (!user) {
      router.push('/login')
      return
    }

    // Check access — if denied, redirect to access-denied
    if (!userHasAccess(user, section, accessMode)) {
      router.push('/access-denied')
      return
    }
  }, [user, loading, section, accessMode, router])

  // Show loading state while checking
  if (loading) {
    return <div className="loading-spinner">Loading...</div>
  }

  // No user (shouldn't happen, but safety)
  if (!user) {
    return <div className="loading-spinner">Redirecting...</div>
  }

  // User lacks access (shouldn't show long, redirecting)
  if (!userHasAccess(user, section, accessMode)) {
    return <div className="loading-spinner">Access denied, redirecting...</div>
  }

  // All checks passed, render children
  return <>{children}</>
}
