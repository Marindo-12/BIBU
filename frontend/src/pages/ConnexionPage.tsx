import { useEffect, useRef, useState, type FormEvent, type ClipboardEvent, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'

import {
  apiLogin,
  apiGetCurrentUser,
  apiResendTwoFactorCode,
  apiVerifyTwoFactor,
  clearAccessToken,
} from '../api'

import type { SessionUser } from '../types'

interface ConnexionPageProps {
  onLogin: (user: SessionUser) => void
}

const OTP_LENGTH = 6

const LABEL = 'block mb-1.5 font-label text-sm font-medium text-on-surface'

const INPUT =
  'w-full h-11 px-3.5 rounded-lg border border-outline-strong bg-surface text-sm text-on-surface placeholder:text-on-neutral-soft outline-none transition-colors hover:border-primary focus:border-accent focus:ring-2 focus:ring-accent'

const BUTTON =
  'w-full h-11 rounded-lg bg-accent text-on-accent font-label font-semibold text-sm transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2'

const ERROR = 'px-3 py-2 rounded-lg bg-danger-soft text-on-danger-soft text-sm'

// Logo : police Shrikhand, lettres légèrement décalées et trait dessiné à la main
function Logo() {
  return (
    <div className="flex flex-col items-center select-none" aria-label="SGBIB" role="img">
      <style>{"@import url('https://fonts.googleapis.com/css2?family=Shrikhand&display=swap');"}</style>
      <span
        aria-hidden="true"
        className="text-5xl leading-none"
        style={{ fontFamily: "'Shrikhand', cursive" }}
      >
        <span className="inline-block -rotate-6 text-primary">SG</span>
        <span className="inline-block rotate-3 translate-y-0.5 text-accent">BIB</span>
      </span>
      <svg aria-hidden="true" viewBox="0 0 120 12" className="w-28 h-3 mt-1 text-accent">
        <path d="M3 8 C 30 1, 55 12, 80 6 S 108 3, 117 5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  )
}

export function ConnexionPage({ onLogin }: ConnexionPageProps) {
  const [identifiant, setIdentifiant] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [rememberDevice, setRememberDevice] = useState(true)

  const [phase, setPhase] = useState<'credentials' | 'verify'>('credentials')
  const [destination, setDestination] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const otpRefs = useRef<(HTMLInputElement | null)[]>([])

  // Compte à rebours avant renvoi du code
  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setTimeout(() => setResendCooldown((s) => s - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [resendCooldown])

  useEffect(() => {
    if (phase === 'verify') otpRefs.current[0]?.focus()
  }, [phase])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setError(null)

    try {
      const response = await apiLogin(identifiant, password)
      if (!response.verification2faRequise) {
        onLogin(await apiGetCurrentUser())
        return
      }
      setDestination(response.utilisateur.email ?? '')
      setCode('')
      setResendCooldown(30)
      setPhase('verify')
    } catch (err) {
      setError((err as Error).message || 'Une erreur est survenue.')
    } finally {
      setLoading(false)
    }
  }

  function handleCodeChange(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1)
    const newCode = code.split('')
    newCode[index] = digit
    setCode(Array.from({ length: OTP_LENGTH }, (_, i) => newCode[i] || '').join(''))
    setError(null)

    if (digit && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus()
  }

  function handleCodeKeyDown(e: KeyboardEvent<HTMLInputElement>, index: number) {
    if (e.key === 'Backspace') {
      const updated = code.split('')
      if (code[index]) {
        updated[index] = ''
      } else if (index > 0) {
        otpRefs.current[index - 1]?.focus()
        updated[index - 1] = ''
      }
      setCode(updated.join(''))
      e.preventDefault()
      return
    }

    if (e.key === 'ArrowLeft' && index > 0) otpRefs.current[index - 1]?.focus()
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus()

    if (
      !/^[0-9]$/.test(e.key) &&
      !['Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'Delete'].includes(e.key) &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      e.preventDefault()
    }
  }

  function handleCodePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)
    if (!pasted) return
    setCode(pasted)
    setError(null)
    otpRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus()
  }

  async function handleVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading || code.length !== OTP_LENGTH) return
    setLoading(true)
    setError(null)

    try {
      const user = await apiVerifyTwoFactor(code, rememberDevice)
      onLogin(user)
    } catch (err) {
      setError((err as Error).message || 'Code de vérification invalide.')
      setCode('')
      otpRefs.current[0]?.focus()
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (loading || resendCooldown > 0) return
    setLoading(true)
    setError(null)

    try {
      await apiResendTwoFactorCode()
      setCode('')
      setResendCooldown(30)
      otpRefs.current[0]?.focus()
    } catch (err) {
      setError((err as Error).message || 'Impossible de renvoyer le code.')
    } finally {
      setLoading(false)
    }
  }

  function handleBack() {
    clearAccessToken()
    setPhase('credentials')
    setCode('')
    setDestination('')
    setResendCooldown(0)
    setError(null)
  }

  return (
    <main className="min-h-dvh w-full flex flex-col bg-background text-on-surface font-body px-4 py-3">

      {/* Lien de retour : en haut de la page, hors de la carte */}
      <div className="h-8 shrink-0">
        {phase === 'verify' && (
          <button
            type="button"
            onClick={handleBack}
            disabled={loading}
            className="text-sm font-medium text-on-neutral-soft underline-offset-4 hover:text-primary hover:underline disabled:opacity-50"
          >
            Retour à la connexion
          </button>
        )}
      </div>

      <div className="flex-1 flex items-center justify-center">
        <section className="w-full max-w-[400px] bg-surface border border-outline rounded-2xl shadow-sm px-6 py-7 sm:px-8">

          <Logo />

          {phase === 'credentials' ? (
            <>
              <p className="mt-3 mb-6 text-center text-sm text-on-neutral-soft">
                Connectez-vous à votre espace universitaire.
              </p>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="identifiant" className={LABEL}>
                    Identifiant ou adresse e-mail
                  </label>
                  <input
                    id="identifiant"
                    type="text"
                    autoComplete="username"
                    autoFocus
                    required
                    value={identifiant}
                    onChange={(e) => {
                      setIdentifiant(e.target.value)
                      setError(null)
                    }}
                    className={INPUT}
                  />
                </div>

                <div>
                  <div className="flex justify-between items-baseline">
                    <label htmlFor="password" className={LABEL}>
                      Mot de passe
                    </label>
                    <button
                      type="button"
                      aria-controls="password"
                      onClick={() => setShowPassword((v) => !v)}
                      className="text-xs font-medium text-on-neutral-soft hover:text-primary"
                    >
                      {showPassword ? 'Masquer' : 'Afficher'}
                    </button>
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      setError(null)
                    }}
                    className={INPUT}
                  />
                  <div className="mt-1.5 text-end">
                    <Link
                      to="/mot-de-passe-oublie"
                      className="text-xs font-medium text-primary underline-offset-4 hover:text-accent hover:underline"
                    >
                      Mot de passe oublié ?
                    </Link>
                  </div>
                </div>

                {error && <p role="alert" className={ERROR}>{error}</p>}

                <button
                  type="submit"
                  disabled={loading || !identifiant.trim() || !password}
                  className={`${BUTTON} mt-1`}
                >
                  {loading ? 'Connexion en cours...' : 'Se connecter'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mt-4 mb-5 text-center">
                <h1 className="font-headline text-xl font-bold text-primary">
                  Vérification de sécurité
                </h1>
                <p className="mt-1.5 text-sm text-on-neutral-soft">
                  Saisissez le code à 6 chiffres envoyé à
                </p>
                <p className="text-sm font-semibold text-primary break-all">
                  {destination || 'votre adresse e-mail'}
                </p>
              </div>

              <form onSubmit={handleVerify} className="flex flex-col gap-4">
                <label className="flex items-start gap-2 text-sm text-on-neutral-soft">
                  <input type="checkbox" checked={rememberDevice} onChange={e => setRememberDevice(e.target.checked)} className="mt-1 h-4 w-4 accent-primary" />
                  <span>Faire confiance à cet appareil pendant 30 jours</span>
                </label>
                <div className="flex justify-center gap-2" dir="ltr">
                  {Array.from({ length: OTP_LENGTH }, (_, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpRefs.current[index] = el
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      aria-label={`Chiffre ${index + 1} du code`}
                      maxLength={1}
                      value={code[index] || ''}
                      disabled={loading}
                      onChange={(e) => handleCodeChange(index, e.target.value)}
                      onKeyDown={(e) => handleCodeKeyDown(e, index)}
                      onPaste={handleCodePaste}
                      onFocus={(e) => e.target.select()}
                      className="w-full min-w-0 max-w-12 h-12 rounded-lg border border-outline-strong bg-surface text-center text-xl font-semibold text-primary outline-none focus:border-accent focus:ring-2 focus:ring-accent disabled:opacity-60"
                    />
                  ))}
                </div>

                {error && <p role="alert" className={ERROR}>{error}</p>}

                <button
                  type="submit"
                  disabled={loading || code.length !== OTP_LENGTH}
                  className={BUTTON}
                >
                  {loading ? 'Vérification...' : 'Vérifier et continuer'}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-on-neutral-soft">
                Code non reçu ?{' '}
                <button
                  type="button"
                  disabled={loading || resendCooldown > 0}
                  onClick={handleResend}
                  className="font-semibold text-primary hover:text-accent disabled:text-on-neutral-soft disabled:cursor-not-allowed"
                >
                  {resendCooldown > 0 ? `Renvoyer dans ${resendCooldown}s` : 'Renvoyer le code'}
                </button>
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
