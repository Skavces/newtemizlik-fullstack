'use client'

import { useState, useRef, useEffect, type FormEvent } from 'react'
import Image from 'next/image'
import { Eye, EyeOff } from 'lucide-react'
import { login, verify2fa } from '@/lib/panelApi'
import { isApiError } from '@/lib/errors'

const REMEMBER_KEY = 'nt-panel-remember-user'

type Step = 'credentials' | '2fa'

export default function GirisPage() {
  const [step, setStep] = useState<Step>('credentials')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [preAuthToken, setPreAuthToken] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [rateLimited, setRateLimited] = useState(false)

  const otpInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const saved = window.localStorage.getItem(REMEMBER_KEY)
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUsername(saved)
      setRemember(true)
    }
  }, [])

  useEffect(() => {
    if (step === '2fa') otpInputRef.current?.focus()
  }, [step])

  function handleRateLimit() {
    setRateLimited(true)
    setError('Çok fazla başarısız deneme. 1 dakika bekleyip tekrar deneyin.')
    setTimeout(() => {
      setRateLimited(false)
      setError('')
    }, 60000)
  }

  function persistRememberedUser() {
    if (remember) window.localStorage.setItem(REMEMBER_KEY, username)
    else window.localStorage.removeItem(REMEMBER_KEY)
  }

  async function handleCredentials(e: FormEvent) {
    e.preventDefault()
    if (rateLimited) return
    setError('')
    setLoading(true)
    try {
      const data = await login({ username, password, rememberMe: remember })
      if ('requires2fa' in data && data.requires2fa) {
        setPreAuthToken(data.preAuthToken)
        setStep('2fa')
      } else {
        persistRememberedUser()
        // Sert navigasyon kasıtlı: korumalı layout'un server-side auth/me
        // kontrolü ve tüm client state'i sıfırdan, yeni cookie ile başlasın.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = '/nt-panel'
      }
    } catch (err) {
      if (isApiError(err) && err.status === 429) handleRateLimit()
      else setError('Kullanıcı adı veya şifre hatalı.')
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify2fa(e: FormEvent) {
    e.preventDefault()
    if (rateLimited) return
    setError('')
    setLoading(true)
    try {
      await verify2fa({ preAuthToken, code: otpCode })
      persistRememberedUser()
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = '/nt-panel'
    } catch (err) {
      if (isApiError(err) && err.status === 429) handleRateLimit()
      else {
        setError('Geçersiz kod. Tekrar deneyin.')
        setOtpCode('')
        otpInputRef.current?.focus()
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="p-login">
      <div className="p-card p-login-card">
        <div className="p-login-brand">
          <Image src="/panel/logo-mark.webp" alt="New Temizlik" width={72} height={72} unoptimized priority />
          <h1 className="text-sm font-semibold">Yönetim paneli</h1>
        </div>

        {step === 'credentials' ? (
          <form onSubmit={handleCredentials} className="space-y-4">
            <div>
              <label htmlFor="panel-username" className="p-login-label">Kullanıcı Adı</label>
              <input
                id="panel-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="p-login-input"
                required
                autoFocus
                autoComplete="username"
              />
            </div>

            <div>
              <label htmlFor="panel-password" className="p-login-label">Şifre</label>
              <div className="relative">
                <input
                  id="panel-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="p-login-input p-login-password"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="p-login-password-toggle"
                  aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer select-none items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Beni hatırla
            </label>

            {error && <p className="p-login-error" role="alert">{error}</p>}

            <button
              type="submit"
              disabled={loading || rateLimited}
              className="p-button p-button-primary w-full"
            >
              {loading ? 'Giriş yapılıyor...' : rateLimited ? 'Lütfen bekleyin...' : 'Giriş Yap'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify2fa} className="space-y-4">
            <div className="text-center">
              <h2 className="text-sm font-semibold">İki Faktörlü Doğrulama</h2>
              <p id="panel-otp-help" className="p-muted-copy mt-1">
                Authenticator uygulamanızdaki 6 haneli kodu girin
              </p>
            </div>

            <input
              ref={otpInputRef}
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="p-login-input p-otp-input"
              aria-label="Doğrulama kodu"
              aria-describedby="panel-otp-help"
              required
            />

            {error && <p className="p-login-error" role="alert">{error}</p>}

            <button
              type="submit"
              disabled={loading || rateLimited || otpCode.length !== 6}
              className="p-button p-button-primary w-full"
            >
              {loading ? 'Doğrulanıyor...' : rateLimited ? 'Lütfen bekleyin...' : 'Doğrula'}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('credentials')
                setError('')
                setOtpCode('')
              }}
              className="p-muted-copy w-full"
            >
              ← Geri dön
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
