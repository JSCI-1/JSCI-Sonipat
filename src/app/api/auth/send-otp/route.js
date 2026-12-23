// API route to send OTP via WhatsApp using Interakt

import { createClient } from '@supabase/supabase-js'

// Use service role key server-side so RLS doesn't block reads/writes
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function POST(request) {
  const { phone } = await request.json()

  // Normalize: strip all non-digits, keep last 10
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
      console.error('[OTP] Storage error:', otpError.message)
      return Response.json(
        { success: false, message: 'Failed to process request' },
        { status: 500 }
      )
    }

    // Mask phone for safe logging: +91XXXXXX1234 → +91******1234
    const maskedPhone = formattedPhone.replace(/(\+91)(\d{6})(\d{4})$/, '$1******$3')
    console.log(`[OTP] Generated for ${maskedPhone}`)

    // --- Send via Interakt WhatsApp API ---
    const apiKey = process.env.INTERAKT_API_KEY
    const templateName = process.env.INTERAKT_WHATSAPP_TEMPLATE_NAME

    if (!apiKey) {
      console.error('[OTP] INTERAKT_API_KEY is not set')
      return Response.json(
        { success: false, message: 'WhatsApp service not configured' },
        { status: 500 }
      )
    }

    if (!templateName) {
      console.error('[OTP] INTERAKT_WHATSAPP_TEMPLATE_NAME is not set')
      return Response.json(
        { success: false, message: 'WhatsApp template not configured' },
        { status: 500 }
      )
    }

    // The API key from the Interakt dashboard is already in the correct
    // Base64 format for HTTP Basic Auth. It must be used directly in the
    // Authorization header — do NOT re-encode it.
    // (Re-encoding produces a double-encoded value that the Interakt server
    //  will reject with an authentication error.)
    const phoneNumber = normalizedPhone.slice(-10) // 10-digit, no country code, no leading zero

    const requestPayload = {
      countryCode: '+91',
      phoneNumber,
      callbackData: 'otp_login',
      type: 'Template',
      template: {
        name: templateName,
        languageCode: 'en',
        bodyValues: [otp],
        // Template has a copy-code button at index 0 that also requires the OTP value
        buttonValues: { '0': [otp] },
      },
    }

    let interaktResponse
    let responseBody
    let messageId = null

    try {
      interaktResponse = await fetch('https://api.interakt.ai/v1/public/message/', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestPayload),
      })

      responseBody = await interaktResponse.text()
    } catch (networkError) {
      console.error('[OTP] Network error calling Interakt:', networkError.message)
      return Response.json(
        { success: false, message: 'WhatsApp service unreachable. Please try again.' },
        { status: 503 }
      )
    }

    // Parse the Interakt response
    let parsedResponse
    try {
      parsedResponse = JSON.parse(responseBody)
    } catch {
      console.error(`[OTP] Interakt returned non-JSON (HTTP ${interaktResponse.status}):`, responseBody.slice(0, 200))
      return Response.json(
        { success: false, message: 'WhatsApp service returned unexpected response. Please try again.' },
        { status: 502 }
      )
    }

    const httpStatus = interaktResponse.status
    const apiResult = parsedResponse.result    // true | false
    const apiMessage = parsedResponse.message  // human-readable status
    messageId = parsedResponse.id || null

    // Log the full Interakt outcome (no OTP, no API key)
    console.log(`[OTP] Interakt response — HTTP ${httpStatus} | result: ${apiResult} | message: ${apiMessage} | id: ${messageId} | recipient: ${maskedPhone}`)

    if (!interaktResponse.ok || apiResult !== true) {
      // Surface the Interakt error message to aid debugging
      console.error(`[OTP] Interakt rejected the request — HTTP ${httpStatus} | message: ${apiMessage}`)

      // Map common Interakt / HTTP errors to user-friendly messages
      let userMessage = 'Failed to send OTP via WhatsApp. Please try again.'
      if (httpStatus === 401 || httpStatus === 403) {
        userMessage = 'WhatsApp authentication failed. Please contact support.'
      } else if (httpStatus === 429) {
        userMessage = 'Too many requests. Please wait a moment and try again.'
      } else if (apiMessage) {
        // Pass through Interakt's own error message so it appears in server logs
        userMessage = `WhatsApp delivery failed: ${apiMessage}`
      }

      return Response.json(
        { success: false, message: userMessage },
        { status: 502 }
      )
    }

    // Interakt accepted the message
    console.log(`[OTP] WhatsApp message accepted by Interakt | messageId: ${messageId} | recipient: ${maskedPhone}`)

    return Response.json(
      { success: true, message: 'OTP sent to WhatsApp' },
      { status: 200 }
    )

  } catch (error) {
    console.error('[OTP] Unexpected send-otp error:', error)
    return Response.json(
      { success: false, message: 'Server error. Please try again.' },
      { status: 500 }
    )
  }
}
