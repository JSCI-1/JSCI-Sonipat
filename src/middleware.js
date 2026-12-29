import { NextResponse } from 'next/server'

// Routes that never require authentication
const PUBLIC_ROUTES = ['/login', '/api/auth/send-otp', '/api/auth/verify-otp', '/api/sheets-sync']

// Which path each role is allowed to visit (prefix match)
const ROLE_ALLOWED = {
  dryer_operator:      ['/dryer-operator',      '/dashboard'],
  quality_check:       ['/quality-control',     '/dashboard'],
  batch_operator:      ['/batch-operator',      '/dashboard'],
  slurry_operator:     ['/slurry-operator',     '/dashboard'],
  thermopack_operator: ['/thermopack-operator', '/dashboard'],
}

// Admins can go anywhere — handled below

export function middleware(request) {
  const path = request.nextUrl.pathname

  // Always allow public routes and Next.js internals
  if (PUBLIC_ROUTES.some(r => path.startsWith(r))) {
    return NextResponse.next()
  }

  const token = request.cookies.get('auth_token')?.value
  const role  = request.cookies.get('user_role')?.value

  // Not logged in → send to login
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Admins can access everything
  if (role === 'admin') {
    return NextResponse.next()
  }

  // For known operator roles, only allow their own section + /dashboard
  const allowed = ROLE_ALLOWED[role]
  if (allowed) {
    const canAccess = allowed.some(prefix => path.startsWith(prefix))
    if (!canAccess) {
      // Redirect to their own section instead of showing a 403
      const home = allowed[0]
      return NextResponse.redirect(new URL(home, request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
