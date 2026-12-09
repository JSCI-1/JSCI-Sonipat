import { NextResponse } from 'next/server'

// Routes that don't require authentication
const PUBLIC_ROUTES = ['/login', '/api/auth/send-otp', '/api/auth/verify-otp']

export function middleware(request) {
  const path = request.nextUrl.pathname

  // Allow public routes
  if (PUBLIC_ROUTES.includes(path)) {
    return NextResponse.next()
  }

  // Protect operator routes and dashboard
  const protectedRoutes = [
    '/dashboard',
    '/quality-control',
    '/dryer-operator',
    '/slurry-operator',
    '/batch-operator',
    '/thermopack-operator',
  ]

  const isProtected = protectedRoutes.some(route => path.startsWith(route))

  if (isProtected) {
    const token = request.cookies.get('auth_token')?.value
    
    if (!token) {
      // Redirect to login if not authenticated
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
