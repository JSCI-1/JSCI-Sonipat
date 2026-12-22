'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import './login.css'

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState('phone') // 'phone' | 'otp'
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [timer, setTimer] = useState(0)
  const [displayOtp, setDisplayOtp] = useState('') // OTP to display in dev mode
  const [isDev, setIsDev] = useState(false) // Track if in dev mode

  // Auto-decrement OTP timer
  useEffect(() => {
    let interval
    if (timer > 0) {
      interval = setInterval(() => setTimer(t => t - 1), 1000)
    }
    return () => clearInterval(interval)
  }, [timer])

  const validatePhone = (p) => {
    const digits = p.replace(/\D/g, '')
    return digits.length === 10
  }

  const handleSendOtp = async (e) => {
    e.preventDefault()
    setError('')
    setDisplayOtp('')

    const digits = phone.replace(/\D/g, '')
    if (!validatePhone(phone)) {
      setError('Please enter a valid 10-digit mobile number')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: `+91${digits}` }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Failed to send OTP')
      }

      // If in development mode, capture and display OTP
      if (data.isDevelopment && data.otp) {
        setDisplayOtp(data.otp)
        setIsDev(true)
      }

      setStep('otp')
      setTimer(300) // 5 minutes
    } catch (err) {
      setError(err.message || 'Failed to send OTP. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')

    if (!otp || otp.length !== 6) {
      setError('Please enter a 6-digit OTP')
      return
    }

    setLoading(true)
    try {
      const digits = phone.replace(/\D/g, '')
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: `+91${digits}`, otp }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Invalid OTP')
      }

      // Store token and user data
      localStorage.setItem('auth_token', data.token)
      localStorage.setItem('user_name', data.name || 'User')
      localStorage.setItem('user_phone', data.phone)
      localStorage.setItem('user_role', data.role)
      localStorage.setItem('user_department', data.department)
      localStorage.setItem('user_designation', data.designation)
      
      // Set auth cookie
      document.cookie = `auth_token=${data.token}; path=/; max-age=${24 * 60 * 60}`
      
      // Redirect based on role
      const roleRedirects = {
        quality_check: '/quality-control',
        dryer_operator: '/dryer-operator',
        slurry_operator: '/slurry-operator',
        batch_operator: '/batch-operator',
        thermopack_operator: '/thermopack-operator',
      }
      
      const redirectUrl = roleRedirects[data.role] || '/dashboard'
      router.push(redirectUrl)
    } catch (err) {
      setError(err.message || 'Invalid OTP. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="login-container">
      <div className="login-card">
        {/* Logo Section */}
        <div className="logo-section">
          <div className="logo-box">
            <img src="/jaishil_logo.jpeg" alt="JSCI Jaishil" width={70} height={70} />
          </div>
        </div>

        {/* Title */}
        <h1 className="login-title">
          Sign in / <span className="hindi">लॉगिन</span>
        </h1>

        {/* Subtitle */}
        <p className="login-subtitle">
          JSCI — Sonipat Factory Operations
        </p>
        <p className="location">
          Dhaturi / Murthal area along NH-1, Sonipat, Haryana
        </p>

        {/* Error Message */}
        {error && <div className="error-message">{error}</div>}

        {/* Phone Step */}
        {step === 'phone' && (
          <form onSubmit={handleSendOtp} className="login-form">
            <div className="form-group">
              <label htmlFor="phone" className="form-label">
                Mobile Number / <span className="hindi">मोबाइल नंबर</span>
              </label>
              <div className="phone-input-wrapper">
                <span className="country-code">+91</span>
                <input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => {
                    // Allow only digits and spaces
                    const val = e.target.value.replace(/\D/g, ' ').trim()
                    setPhone(val)
                  }}
                  maxLength="14"
                  disabled={loading}
                  className="phone-input"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !phone.trim()}
              className="btn-send-otp"
            >
              <span className="whatsapp-icon">💬</span>
              {loading ? 'Sending OTP...' : 'Send OTP on WhatsApp'}
            </button>

            <p className="help-text">
              6-digit OTP will be sent to your WhatsApp.
              <br />
              <span className="hindi">6 अंकों का OTP आपके व्हाट्सएप पर भेजा जाएगा।</span>
            </p>
          </form>
        )}

        {/* OTP Verification Step */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="login-form">
            <div className="form-group">
              <label htmlFor="otp" className="form-label">
                Enter OTP / <span className="hindi">OTP दर्ज करें</span>
              </label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                placeholder="000000"
                value={otp}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 6)
                  setOtp(val)
                }}
                maxLength="6"
                disabled={loading}
                className="otp-input"
              />
            </div>

            {displayOtp && isDev && (
              <div className="dev-otp-box">
                <strong>🔑 Development Mode - Your OTP:</strong>
                <div className="otp-display">{displayOtp}</div>
                <p className="dev-info">This OTP is also logged to the terminal where you ran <code>npm run dev</code></p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="btn-verify"
            >
              {loading ? 'Verifying...' : 'Verify & Sign In'}
            </button>

            <div className="otp-actions">
              <p className="timer-text">
                {timer > 0 ? (
                  <>
                    OTP expires in <strong>{formatTimer(timer)}</strong>
                  </>
                ) : (
                  <span className="otp-expired">OTP expired</span>
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setStep('phone')
                  setOtp('')
                  setPhone('')
                  setTimer(0)
                  setDisplayOtp('')
                }}
                disabled={loading}
                className="btn-change-phone"
              >
                Change Number
              </button>
            </div>
          </form>
        )}
      </div>

      <footer className="login-footer">
        <p>&copy; 2024 JSCI Synergetics. All rights reserved.</p>
      </footer>
    </div>
  )
}
