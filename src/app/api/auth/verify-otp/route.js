// API route to verify OTP and issue session token

import { createClient } from '@supabase/supabase-js'
import crypto from 'crypto'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

export async function POST(request) {
  const { phone, otp } = await request.json()

  // Normalize phone
  const normalizedPhone = phone.replace(/\D/g, '')
  const formattedPhone = `+91${normalizedPhone.slice(-10)}`

  if (!formattedPhone.match(/^\+91\d{10}$/)) {
    return Response.json(
      { message: 'Invalid phone number' },
      { status: 400 }
    )
  }

  if (!otp || otp.length !== 6 || !/^\d{6}$/.test(otp)) {
    return Response.json(
      { message: 'Invalid OTP' },
      { status: 400 }
    )
  }

  try {
    // Get OTP session
    const { data: otpSession, error: otpError } = await supabase
      .from('otp_sessions')
      .select('*')
      .eq('phone', formattedPhone)
      .maybeSingle()

    if (otpError || !otpSession) {
      return Response.json(
        { message: 'OTP not found. Request a new one.' },
        { status: 401 }
      )
    }

    // Check if OTP expired
    if (new Date() > new Date(otpSession.expires_at)) {
      return Response.json(
        { message: 'OTP expired' },
        { status: 401 }
      )
    }

    // Check attempts
    if (otpSession.attempts >= 5) {
      return Response.json(
        { message: 'Too many attempts. Request a new OTP.' },
        { status: 429 }
      )
    }

    // Verify OTP
    if (otpSession.otp_code !== otp) {
      // Increment attempts
      await supabase
        .from('otp_sessions')
        .update({ attempts: otpSession.attempts + 1 })
        .eq('phone', formattedPhone)

      return Response.json(
        { message: 'Incorrect OTP' },
        { status: 401 }
      )
    }

    // Get user data
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, name, role, department, designation')
      .eq('phone', formattedPhone)
      .maybeSingle()

    if (userError || !user) {
      return Response.json(
        { message: 'User not found' },
        { status: 403 }
      )
    }

    // Mark OTP as verified
    await supabase
      .from('otp_sessions')
      .update({ verified_at: new Date().toISOString() })
      .eq('phone', formattedPhone)

    // Generate session token
    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

    // Create user session
    const { error: sessionError } = await supabase
      .from('user_sessions')
      .insert({
        user_id: user.id,
        token,
        ip_address: request.headers.get('x-forwarded-for') || 'unknown',
        user_agent: request.headers.get('user-agent') || 'unknown',
        expires_at: expiresAt,
      })

    if (sessionError) {
      console.error('Session creation error:', sessionError)
      return Response.json(
        { message: 'Session creation failed' },
        { status: 500 }
      )
    }

    return Response.json(
      {
        success: true,
        token,
        name: user.name,
        phone: formattedPhone,
        role: user.role,
        department: user.department,
        designation: user.designation,
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Verify OTP error:', error)
    return Response.json(
      { message: 'Verification failed' },
      { status: 500 }
    )
  }
}
