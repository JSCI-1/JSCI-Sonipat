// API route to send OTP via WhatsApp using Interakt

import { createClient } from '@supabase/supabase-js'

// Use service role key server-side so RLS doesn't block reads/writes
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function POST(request) {
  const { phone } = await request.json()

  // Normalize phone format
  const normalizedPhone = phone.replace(/\D/g, '')
  const formattedPhone = `+91${normalizedPhone.slice(-10)}`

  if (!formattedPhone.match(/^\+91\d{10}$/)) {
    return Response.json(
      { success: false, message: 'Invalid phone number' },
      { status: 400 }
    )
  }

  try {
    // Check if user exists and is active
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, name, role')
      .eq('phone', formattedPhone)
      .eq('is_active', true)
      .maybeSingle()

    if (userError || !user) {
      return Response.json(
        { success: false, message: 'Phone number not registered in system' },
        { status: 403 }
      )
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    // Store OTP in database
    const { error: otpError } = await supabase
      .from('otp_sessions')
      .upsert(
        {
          phone: formattedPhone,
          otp_code: otp,
          attempts: 0,
          created_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        },
        { onConflict: 'phone' }
      )

    if (otpError) {
      console.error('OTP storage error:', otpError)
      return Response.json(
        { success: false, message: 'Failed to process request' },
        { status: 500 }
      )
    }

    // Send OTP via Interakt WhatsApp
    try {
      const response = await fetch('https://api.interakt.ai/api/v2/sendMessage', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`user:${process.env.INTERAKT_API_KEY}`).toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: formattedPhone,
          type: 'template',
          templateName: process.env.INTERAKT_WHATSAPP_TEMPLATE_NAME || 'JSCI_LOGIN_OTP',
          templateParams: [otp],
        }),
      })

      if (!response.ok) {
        const error = await response.text()
        console.error('Interakt API error:', error)
      }
    } catch (interaktError) {
      console.error('Interakt send error:', interaktError)
      // Don't fail - OTP is stored and can be used
    }

    return Response.json(
      {
        success: true,
        message: 'OTP sent to WhatsApp',
      },
      { status: 200 }
    )
  } catch (error) {
    console.error('Send OTP error:', error)
    return Response.json(
      { success: false, message: 'Server error. Please try again.' },
      { status: 500 }
    )
  }
}
