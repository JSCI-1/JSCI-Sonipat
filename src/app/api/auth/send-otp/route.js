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
    // Docs: https://www.interakt.shop/resource-center/how-to-send-whatsapp-templates-using-apis-webhooks/
    let interaktStatus = 'unknown'
    try {
      const phoneForInterakt = normalizedPhone.slice(-10) // 10 digits, no country code, no leading 0

      const response = await fetch('https://api.interakt.ai/v1/public/message/', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${process.env.INTERAKT_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          countryCode: '+91',
          phoneNumber: phoneForInterakt,
          callbackData: 'otp_login',
          type: 'Template',
          template: {
            name: process.env.INTERAKT_WHATSAPP_TEMPLATE_NAME || 'JSCI_LOGIN_OTP',
            languageCode: 'en',
            bodyValues: [otp],
            buttonValues: {
              '0': [otp],
            },
          },
        }),
      })

      const result = await response.text()
      interaktStatus = `${response.status}: ${result}`
      console.log('Interakt response:', interaktStatus)

    } catch (interaktError) {
      interaktStatus = `exception: ${interaktError.message}`
      console.error('Interakt send error:', interaktError)
    }

    // DEV: log OTP so it can be found in Vercel logs
    console.log(`OTP for ${formattedPhone}: ${otp} | Interakt: ${interaktStatus}`)

    return Response.json(
      { success: true, message: 'OTP sent to WhatsApp' },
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
