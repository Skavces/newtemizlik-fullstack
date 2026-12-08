'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle, Eye, EyeOff, ArrowLeft } from 'lucide-react'
import AdminPageHeader from '@/components/panel/AdminPageHeader'
import {
  get2faSetup, confirm2faSetup, get2faStatus, remove2fa, changeCredentials, logout,
} from '@/lib/panelApi'
import { isApiError } from '@/lib/errors'
import type { TwoFaSetup, TwoFaStatus } from '@/types/api'

function SuccessMsg({ msg }: { msg: string }) {
  return (
    <div className="p-security-success" role="status">
      <CheckCircle size={15} aria-hidden="true" /> {msg}
    </div>
  )
}

function ErrorMsg({ msg }: { msg: string }) {
  return <p className="p-login-error" role="alert">{msg}</p>
}

// 429 (3/dk limit) için özel mesaj — renel'de bu ayrım yok, backend'in
// changeCredentials'a koyduğu sıkı throttle burada açıkça gösteriliyor.
function describeError(err: unknown, fallback: string): string {
  if (isApiError(err) && err.status === 429) return 'Çok fazla deneme yapıldı. Bir dakika bekleyip tekrar deneyin.'
  return err instanceof Error ? err.message : fallback
}

function PasswordInput({
  id,
  autoFocus,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  id: string
  autoFocus?: boolean
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  placeholder: string
  autoComplete: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        id={id}
        autoFocus={autoFocus}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        className="p-login-input p-login-password"
      />
      <button type="button" onClick={() => setShow((value) => !value)} className="p-login-password-toggle"
        aria-label={show ? 'Şifreyi gizle' : 'Şifreyi göster'} aria-controls={id}>
        {show ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
      </button>
    </div>
  )
}

type CredStep = 'select' | 'form' | '2fa'
type CredType = 'username' | 'password' | null

function HesapBilgileri({ twoFaEnabled, onDone }: { twoFaEnabled: boolean; onDone: () => void }) {
  const [step, setStep] = useState<CredStep>('select')
  const [type, setType] = useState<CredType>(null)
  const [returnFocus, setReturnFocus] = useState<CredType>(null)
  const [newUsername, setNewUsername] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function reset() {
    setReturnFocus(type)
    setStep('select')
    setType(null)
    setNewUsername('')
    setNewPassword('')
    setConfirmPassword('')
    setCurrentPassword('')
    setOtpCode('')
    setError('')
  }

  function handleSelect(t: CredType) {
    setType(t)
    setError('')
    setStep('form')
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (type === 'password') {
      if (newPassword !== confirmPassword) { setError('Yeni şifreler eşleşmiyor'); return }
      if (newPassword.length < 8) { setError('Şifre en az 8 karakter olmalıdır'); return }
    }
    if (twoFaEnabled) setStep('2fa')
    else doChange()
  }

  async function doChange(code?: string) {
    setError('')
    setLoading(true)
    try {
      await changeCredentials({
        currentPassword,
        newUsername: type === 'username' ? newUsername : undefined,
        newPassword: type === 'password' ? newPassword : undefined,
        totpCode: code,
      })
      onDone()
    } catch (err) {
      setError(describeError(err, 'Değişiklik başarısız oldu.'))
      if (twoFaEnabled) setStep('2fa')
    } finally {
      setLoading(false)
    }
  }

  function handleOtpSubmit(e: FormEvent) {
    e.preventDefault()
    if (otpCode.length !== 6) return
    doChange(otpCode)
  }

  if (step === 'select') {
    return (
      <>
        <div className="p-security-setting">
          <div>
            <h3>Kullanıcı adı</h3>
            <p className="p-muted-copy">Panele giriş yapmak için kullandığınız ad.</p>
          </div>
          <button type="button" autoFocus={returnFocus === 'username'}
            onClick={() => handleSelect('username')} className="p-button">Kullanıcı adını değiştir</button>
        </div>
        <div className="p-security-setting">
          <div>
            <h3>Şifre</h3>
            <p className="p-muted-copy">Hesap giriş şifrenizi güncelleyin.</p>
          </div>
          <button type="button" autoFocus={returnFocus === 'password'}
            onClick={() => handleSelect('password')} className="p-button">Şifreyi değiştir</button>
        </div>
      </>
    )
  }

  if (step === 'form') {
    return (
      <form onSubmit={handleFormSubmit} className="p-security-credential-form">
        <button type="button" onClick={reset} className="p-button">
          <ArrowLeft size={14} aria-hidden="true" /> Geri
        </button>
        <h3>{type === 'username' ? 'Kullanıcı adını değiştir' : 'Şifreyi değiştir'}</h3>
        {type === 'username' ? (
          <div>
            <label className="p-login-label" htmlFor="new-username">Yeni kullanıcı adı</label>
            <input id="new-username" type="text" value={newUsername} onChange={(event) => setNewUsername(event.target.value)}
              placeholder="yeni_kullanici" minLength={3} maxLength={50} pattern={'[a-zA-Z0-9_\\-]+'}
              autoComplete="off" required autoFocus className="p-login-input" />
          </div>
        ) : (
          <>
            <div>
              <label className="p-login-label" htmlFor="new-password">Yeni şifre</label>
              <PasswordInput id="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)}
                placeholder="En az 8 karakter" autoComplete="new-password" autoFocus />
            </div>
            <div>
              <label className="p-login-label" htmlFor="confirm-password">Yeni şifre (tekrar)</label>
              <PasswordInput id="confirm-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Şifreyi tekrar girin" autoComplete="new-password" />
            </div>
          </>
        )}
        <div>
          <label className="p-login-label" htmlFor="current-password">Mevcut şifre</label>
          <PasswordInput id="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)}
            placeholder="Mevcut şifreniz" autoComplete="current-password" />
        </div>
        {error && <ErrorMsg msg={error} />}
        <button type="submit" className="p-button p-button-primary" disabled={loading}>
          {twoFaEnabled ? 'Devam et' : 'Değiştir'}
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={handleOtpSubmit} className="p-security-credential-form">
      <button type="button" onClick={() => { setStep('form'); setOtpCode(''); setError('') }} className="p-button">
        <ArrowLeft size={14} aria-hidden="true" /> Geri
      </button>
      <div>
        <h3>İki faktörlü doğrulama</h3>
        <p className="p-muted-copy">Değişikliği onaylamak için authenticator kodunu girin.</p>
      </div>
      <div>
        <label className="p-login-label" htmlFor="credential-code">Doğrulama kodu</label>
        <input id="credential-code" type="text" inputMode="numeric" pattern="\d{6}" maxLength={6} value={otpCode}
          onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, ''))}
          placeholder="000000" required autoFocus className="p-login-input p-otp-input" />
      </div>
      {error && <ErrorMsg msg={error} />}
      <button type="submit" disabled={loading || otpCode.length !== 6} className="p-button p-button-primary">
        {loading ? 'Doğrulanıyor…' : 'Onayla ve değiştir'}
      </button>
    </form>
  )
}

export default function GuvenlikPage() {
  const router = useRouter()
  const [twoFaStatus, setTwoFaStatus] = useState<TwoFaStatus | null>(null)
  const [setup, setSetup] = useState<TwoFaSetup | null>(null)
  const [tfaCode, setTfaCode] = useState('')
  const [tfaError, setTfaError] = useState('')
  const [tfaSuccess, setTfaSuccess] = useState('')
  const [tfaLoading, setTfaLoading] = useState(false)
  const [credSuccess, setCredSuccess] = useState('')
  const [removeMode, setRemoveMode] = useState(false)
  const [returnToTwoFactorAction, setReturnToTwoFactorAction] = useState(false)
  const [removeCode, setRemoveCode] = useState('')
  const [removePassword, setRemovePassword] = useState('')

  const [statusFailed, setStatusFailed] = useState(false)
  const [statusRetry, setStatusRetry] = useState(0)

  useEffect(() => {
    let ignore = false
    get2faStatus()
      .then((status) => { if (!ignore) setTwoFaStatus(status) })
      .catch(() => { if (!ignore) setStatusFailed(true) })
    return () => { ignore = true }
  }, [statusRetry])

  function handleCredentialDone() {
    setCredSuccess('Bilgiler değiştirildi. Tekrar giriş yapın...')
    setTimeout(() => {
      logout().finally(() => router.push('/nt-panel/giris'))
    }, 2000)
  }

  async function startSetup() {
    setTfaError('')
    setReturnToTwoFactorAction(true)
    setTfaLoading(true)
    try {
      setSetup(await get2faSetup())
    } catch {
      setTfaError('QR kodu üretilemedi.')
    } finally {
      setTfaLoading(false)
    }
  }

  async function handleConfirm2FA(e: FormEvent) {
    e.preventDefault()
    if (!setup) return
    setTfaError('')
    setTfaLoading(true)
    try {
      await confirm2faSetup({ secret: setup.secret, code: tfaCode })
      setTfaSuccess('2FA başarıyla etkinleştirildi!')
      setSetup(null)
      setTfaCode('')
      setTwoFaStatus({ enabled: true })
    } catch (err) {
      setTfaError(describeError(err, 'Kod doğrulanamadı.'))
      setTfaCode('')
    } finally {
      setTfaLoading(false)
    }
  }

  async function handleRemove2FA(e: FormEvent) {
    e.preventDefault()
    setTfaLoading(true)
    setTfaError('')
    try {
      await remove2fa({ code: removeCode, currentPassword: removePassword })
      setTwoFaStatus({ enabled: false })
      setSetup(null)
      setRemoveMode(false)
      setRemoveCode('')
      setRemovePassword('')
      setTfaSuccess('2FA devre dışı bırakıldı.')
    } catch (err) {
      setTfaError(describeError(err, '2FA kaldırılamadı.'))
      setRemoveCode('')
    } finally {
      setTfaLoading(false)
    }
  }

  return (
    <div className="p-admin-list p-security">
      <AdminPageHeader title="Güvenlik" description="Hesap ve giriş ayarlarınızı yönetin." />

      {credSuccess && <SuccessMsg msg={credSuccess} />}
      {!twoFaStatus && !statusFailed && <p className="p-list-empty" role="status">Yükleniyor…</p>}
      {statusFailed && (
        <div className="p-admin-retry">
          <ErrorMsg msg="Güvenlik ayarları yüklenemedi." />
          <button type="button" className="p-button" onClick={() => {
            setStatusFailed(false)
            setStatusRetry((tick) => tick + 1)
          }}>Tekrar dene</button>
        </div>
      )}
      {twoFaStatus && (
        <>
          <section className="p-card">
            <div className="p-security-heading">
              <h2>Hesap bilgileri</h2>
              <p className="p-muted-copy">
                {twoFaStatus.enabled ? 'Değişiklikler 2FA kodu ile onaylanır.' : 'Değişiklikler için mevcut şifrenizi doğrulamanız gerekir.'}
              </p>
            </div>
            <HesapBilgileri twoFaEnabled={twoFaStatus.enabled} onDone={handleCredentialDone} />
          </section>

          <section className="p-card p-two-factor">
            <div className="p-section-heading">
              <h2>İki faktörlü doğrulama</h2>
              <span className="p-admin-badge" data-tone={twoFaStatus.enabled ? 'active' : 'warning'}>
                {twoFaStatus.enabled ? 'Etkin' : 'Devre dışı'}
              </span>
            </div>
            <p className="p-two-factor-description">Authenticator uygulamasıyla hesabınıza ek bir güvenlik katmanı ekleyin.</p>
            {tfaSuccess && <SuccessMsg msg={tfaSuccess} />}

            <div className="p-security-notice" data-enabled={twoFaStatus.enabled}>
              <p>{twoFaStatus.enabled ? 'Giriş yaparken 6 haneli kod gerekiyor' : 'Hesabınız ek koruma olmadan açık'}</p>
              {!twoFaStatus.enabled && <small>Giriş sırasında şifrenize ek olarak bir doğrulama kodu kullanın.</small>}
            </div>

            {!setup && !removeMode && (
              twoFaStatus.enabled ? (
                <button type="button" autoFocus={returnToTwoFactorAction} disabled={tfaLoading}
                  onClick={() => { setRemoveMode(true); setTfaError(''); setReturnToTwoFactorAction(true) }}
                  className="p-button p-button-danger">Devre dışı bırak</button>
              ) : (
                <button type="button" autoFocus={returnToTwoFactorAction} onClick={startSetup} disabled={tfaLoading} className="p-button p-button-primary">
                  {tfaLoading ? 'Yükleniyor…' : 'İki faktörlü doğrulamayı etkinleştir'}
                </button>
              )
            )}

            {removeMode && (
              <form onSubmit={handleRemove2FA} className="p-security-2fa-form">
                <h3>Devre dışı bırakmak için şifrenizi ve authenticator kodunuzu girin</h3>
                <div>
                  <label className="p-login-label" htmlFor="remove-password">Mevcut şifre</label>
                  <input id="remove-password" type="password" autoComplete="current-password" required autoFocus value={removePassword}
                    onChange={(event) => setRemovePassword(event.target.value)} placeholder="Mevcut şifreniz" className="p-login-input" />
                </div>
                <div>
                  <label className="p-login-label" htmlFor="remove-code">Doğrulama kodu</label>
                  <input id="remove-code" type="text" inputMode="numeric" pattern="\d{6}" maxLength={6} value={removeCode}
                    onChange={(event) => setRemoveCode(event.target.value.replace(/\D/g, ''))}
                    placeholder="000000" required className="p-login-input p-otp-input" />
                </div>
                {tfaError && <ErrorMsg msg={tfaError} />}
                <div className="p-security-form-actions">
                  <button type="button" className="p-button"
                    onClick={() => { setRemoveMode(false); setRemoveCode(''); setRemovePassword(''); setTfaError('') }}>İptal</button>
                  <button type="submit" disabled={tfaLoading || removeCode.length !== 6 || !removePassword} className="p-button p-button-danger">
                    {tfaLoading ? 'Kaldırılıyor…' : 'Devre dışı bırak'}
                  </button>
                </div>
              </form>
            )}

            {setup && (
              <form onSubmit={handleConfirm2FA} className="p-security-2fa-form">
                <div>
                  <h3>QR kodu tarayın</h3>
                  <p className="p-muted-copy">Google Authenticator veya Authy kullanın.</p>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Backend returns a QR data URI. */}
                  <img src={setup.qrCodeUrl} alt="Authenticator için QR kodu" width={176} height={176} className="p-security-qr" />
                </div>
                <div>
                  <p className="p-login-label">Manuel giriş kodu</p>
                  <p className="p-security-secret">{setup.secret}</p>
                </div>
                <div>
                  <label className="p-login-label" htmlFor="setup-code">Kodu doğrulayın</label>
                  <input id="setup-code" type="text" inputMode="numeric" pattern="\d{6}" maxLength={6} value={tfaCode}
                    onChange={(event) => setTfaCode(event.target.value.replace(/\D/g, ''))}
                    placeholder="000000" required autoFocus className="p-login-input p-otp-input" />
                </div>
                {tfaError && <ErrorMsg msg={tfaError} />}
                <div className="p-security-form-actions">
                  <button type="button" className="p-button"
                    onClick={() => { setSetup(null); setTfaError(''); setTfaCode('') }}>İptal</button>
                  <button type="submit" disabled={tfaLoading || tfaCode.length !== 6} className="p-button p-button-primary">
                    {tfaLoading ? 'Doğrulanıyor…' : 'Onayla'}
                  </button>
                </div>
              </form>
            )}

            {tfaError && !setup && !removeMode && <ErrorMsg msg={tfaError} />}
          </section>
        </>
      )}
    </div>
  )
}
