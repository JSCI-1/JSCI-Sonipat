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

    // Check if we're in development mode
    // Force isDevelopment = true for now to display OTP on page
    // TODO: Remove this after Interakt is configured properly
    const isDevelopment = true  // process.env.NODE_ENV === 'development'

    // Log OTP to console/terminal
    console.log('\n' + '='.repeat(60))
    console.log('📱 OTP GENERATED')
    console.log('='.repeat(60))
    console.log(`Phone: ${formattedPhone}`)
    console.log(`OTP: ${otp}`)
    console.log(`Expires: 5 minutes`)
    console.log('='.repeat(60) + '\n')

    // If in development, return OTP to frontend for display
    // If in production, still try to send via Interakt
    let interaktStatus = 'unknown'
    
    if (!isDevelopment) {
      // Production: Send via Interakt WhatsApp
      try {
        const phoneForInterakt = normalizedPhone.slice(-10)
        const apiKey = process.env.INTERAKT_API_KEY || ''
        
        if (apiKey) {
          const basicAuth = Buffer.from(`${apiKey}:`).toString('base64')

          const response = await fetch('https://api.interakt.ai/v1/public/message/', {
            method: 'POST',
            headers: {
              'Authorization': `Basic ${basicAuth}`,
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

          const responseBody = await response.text()
          
          try {
            const responseJson = JSON.parse(responseBody)
            const isSuccess = responseJson.result === true
            interaktStatus = `HTTP ${response.status} | Result: ${isSuccess} | Message: ${responseJson.message || 'N/A'}`
            
            if (!isSuccess) {
              console.error('Interakt API error:', responseJson.message)
            }
            console.log('Interakt response:', interaktStatus)
          } catch (parseError) {
            interaktStatus = `HTTP ${response.status} | Could not parse response`
            console.log('Interakt response:', interaktStatus)
          }
        }
      } catch (interaktError) {
        interaktStatus = `Exception: ${interaktError.message}`
        console.error('Interakt send error:', interaktError)
      }
    }

    // Response: include OTP in development mode
    const responseData = {
      success: true,
      message: isDevelopment ? `OTP: ${otp} (Development Mode)` : 'OTP sent to WhatsApp',
    }

    if (isDevelopment) {
      responseData.otp = otp
      responseData.isDevelopment = true
    }

    return Response.json(responseData, { status: 200 })
  } catch (error) {
    console.error('Send OTP error:', error)
    return Response.json(
      { success: false, message: 'Server error. Please try again.' },
      { status: 500 }
    )
  }
}
