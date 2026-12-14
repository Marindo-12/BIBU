
import { useEffect, useRef, useState, type FormEvent, type ClipboardEvent, type KeyboardEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react'

import {
  apiLogin,
  apiResendTwoFactorCode,
  apiVerifyTwoFactor,
  clearAccessToken,
} from '../api'

import type { SessionUser } from '../types'

interface ConnexionPageProps {
  onLogin: (user: SessionUser) => void
}

const OTP_LENGTH = 6

export function ConnexionPage({ onLogin }: ConnexionPageProps) {
  const [identifiant, setIdentifiant] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')

  const [phase, setPhase] = useState<'credentials' | 'verify'>('credentials')
  const [destination, setDestination] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const otpRefs = useRef<(HTMLInputElement | null)[]>([])

  // Countdown for OTP resend
  useEffect(() => {
    if (resendCooldown <= 0) return

    const timer = window.setTimeout(
      () => setResendCooldown((seconds) => seconds - 1),
      1000
    )

    return () => window.clearTimeout(timer)
  }, [resendCooldown])

  // Focus the first OTP input after entering verification phase
  useEffect(() => {
    if (phase === 'verify') {
      otpRefs.current[0]?.focus()
    }
  }, [phase])

  // LOGIN
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (loading) return

    setLoading(true)
    setError(null)

    try {
      const response = await apiLogin(identifiant, password)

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

  // OTP INPUT MANAGEMENT
  function handleCodeChange(index: number, value: string) {
    const digit = value.replace(/\D/g, '').slice(-1)

    const newCode = code.split('')
    newCode[index] = digit

    const updatedCode = Array.from(
      { length: OTP_LENGTH },
      (_, i) => newCode[i] || ''
    ).join('')

    setCode(updatedCode)
    setError(null)

    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  // Keyboard navigation between OTP inputs
  function handleCodeKeyDown(
    e: KeyboardEvent<HTMLInputElement>,
    index: number
  ) {
    if (e.key === 'Backspace') {
      if (code[index]) {
        const updated = code.split('')
        updated[index] = ''
        setCode(updated.join(''))
      } else if (index > 0) {
        otpRefs.current[index - 1]?.focus()

        const updated = code.split('')
        updated[index - 1] = ''
        setCode(updated.join(''))
      }

      e.preventDefault()
      return
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }

    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus()
    }

    if (
      !/^[0-9]$/.test(e.key) &&
      !['Tab', 'ArrowLeft', 'ArrowRight', 'Delete'].includes(e.key) &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      e.preventDefault()
    }
  }

  // Paste the complete 6-digit code
  function handleCodePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()

    const pastedCode = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, OTP_LENGTH)

    if (!pastedCode) return

    setCode(pastedCode)
    setError(null)

    const nextIndex = Math.min(pastedCode.length, OTP_LENGTH - 1)
    otpRefs.current[nextIndex]?.focus()
  }

  // VERIFY OTP
  async function handleVerify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (loading || code.length !== OTP_LENGTH) return

    setLoading(true)
    setError(null)

    try {
      const user = await apiVerifyTwoFactor(code)
      onLogin(user)
    } catch (err) {
      setError((err as Error).message || 'Code de vérification invalide.')
      setCode('')
      otpRefs.current[0]?.focus()
    } finally {
      setLoading(false)
    }
  }

  // RESEND OTP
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

  // RETURN TO LOGIN
  function handleBack() {
    clearAccessToken()

    setPhase('credentials')
    setCode('')
    setDestination('')
    setResendCooldown(0)
    setError(null)
  }

  return (
    <main className="min-h-screen w-full bg-background text-on-surface font-body flex items-center justify-center px-5 py-10">

      {/* Main Authentication Card */}
      <section className="w-full max-w-[420px] bg-surface border border-outline rounded-xl shadow-lg shadow-black/[0.04] px-7 py-9 sm:px-9 sm:py-10">

        {/* Brand */}
        <div className="flex justify-center mb-9">
          <div
            className="inline-flex items-baseline tracking-tight select-none"
            aria-label="BIBU"
          >
            <span className="font-display text-3xl font-bold text-primary">
              BI
            </span>
            <span className="font-display text-3xl font-bold text-accent">
              BU
            </span>
          </div>
        </div>

        {phase === 'credentials' ? (

          /* =====================================
             LOGIN FORM
          ===================================== */

          <div className="flex flex-col">

            {/* Heading */}
            <div className="text-center mb-8">
              <div className="w-12 h-12 mx-auto mb-5 rounded-xl bg-primary/5 flex items-center justify-center">
                <Lock className="w-5 h-5 text-primary" />
              </div>

              <h1 className="font-headline text-2xl font-bold text-primary tracking-tight">
                Bienvenue sur BIBU
              </h1>

              <p className="mt-2 text-sm text-on-neutral-soft leading-relaxed">
                Connectez-vous à votre espace universitaire.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-5"
            >

              {/* Username / Email */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="identifiant"
                  className="font-label text-sm font-medium text-on-surface"
                >
                  Identifiant ou adresse e-mail
                </label>

                <div className="relative">
                  <Mail
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-on-neutral-soft pointer-events-none"
                  />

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
                    placeholder="Votre identifiant ou email"
                    className="w-full h-12 pl-11 pr-4 rounded-lg border border-outline-strong bg-surface text-on-surface text-sm placeholder:text-on-neutral-soft/70 outline-none transition-all duration-200 hover:border-primary/40 focus:border-accent focus:ring-2 focus:ring-accent/15"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="password"
                  className="font-label text-sm font-medium text-on-surface"
                >
                  Mot de passe
                </label>

                <div className="relative">
                  <Lock
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-on-neutral-soft pointer-events-none"
                  />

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
                    placeholder="Entrez votre mot de passe"
                    className="w-full h-12 pl-11 pr-11 rounded-lg border border-outline-strong bg-surface text-on-surface text-sm placeholder:text-on-neutral-soft/70 outline-none transition-all duration-200 hover:border-primary/40 focus:border-accent focus:ring-2 focus:ring-accent/15"
                  />

                  <button
                    type="button"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-on-neutral-soft hover:text-primary transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-[18px] h-[18px]" />
                    ) : (
                      <Eye className="w-[18px] h-[18px]" />
                    )}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-lg bg-danger-soft border border-danger/10 text-on-danger-soft text-sm"
                >
                  <span className="font-semibold shrink-0">!</span>
                  <p>{error}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading || !identifiant.trim() || !password}
                className="w-full h-12 mt-1 flex items-center justify-center gap-2 rounded-lg bg-accent text-on-accent font-label font-semibold text-sm shadow-sm hover:opacity-90 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Connexion en cours...
                  </>
                ) : (
                  <>
                    <span>Se connecter</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>
          </div>

        ) : (

          /* =====================================
             TWO FACTOR VERIFICATION
          ===================================== */

          <div className="flex flex-col">

            {/* Back Button */}
            <button
              type="button"
              onClick={handleBack}
              disabled={loading}
              className="inline-flex items-center gap-2 self-start mb-7 text-sm text-on-neutral-soft hover:text-primary transition-colors disabled:opacity-50"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour à la connexion
            </button>

            {/* Heading */}
            <div className="text-center mb-8">

              <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-primary/5 flex items-center justify-center">
                <ShieldCheck className="w-7 h-7 text-primary" />
              </div>

              <h1 className="font-headline text-2xl font-bold text-primary tracking-tight">
                Vérification de sécurité
              </h1>

              <p className="mt-2 text-sm text-on-neutral-soft leading-relaxed">
                Une vérification supplémentaire est nécessaire pour accéder à votre compte.
              </p>
            </div>

            {/* Email Information */}
            <div className="flex items-center gap-3 p-3.5 rounded-lg bg-primary/5 border border-primary/10 mb-7">
              <div className="w-9 h-9 shrink-0 rounded-lg bg-surface flex items-center justify-center">
                <Mail className="w-4 h-4 text-primary" />
              </div>

              <div className="min-w-0">
                <p className="text-xs text-on-neutral-soft">
                  Code envoyé à
                </p>

                <p className="text-sm font-medium text-primary truncate">
                  {destination || 'Votre adresse e-mail'}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleVerify}
              className="flex flex-col"
            >

              {/* OTP Label */}
              <div className="text-center mb-4">
                <label className="text-sm font-medium text-on-surface">
                  Entrez le code à 6 chiffres
                </label>

                <p className="text-xs text-on-neutral-soft mt-1.5">
                  Saisissez le code reçu par e-mail.
                </p>
              </div>

              {/* Six OTP Inputs */}
              <div
                className="flex justify-center gap-2 sm:gap-3 mb-6"
                dir="ltr"
              >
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
                    className={`w-10 h-12 sm:w-12 sm:h-14 rounded-lg border bg-surface text-center text-xl sm:text-2xl font-semibold text-primary outline-none transition-all duration-200
                      ${
                        code[index]
                          ? 'border-accent ring-1 ring-accent/15'
                          : 'border-outline-strong'
                      }
                      hover:border-primary/50
                      focus:border-accent focus:ring-2 focus:ring-accent/20
                      disabled:opacity-60
                    `}
                  />
                ))}
              </div>

              {/* Progress */}
              <div className="flex justify-center items-center gap-1.5 mb-6">
                {Array.from({ length: OTP_LENGTH }, (_, index) => (
                  <div
                    key={index}
                    className={`h-1 rounded-full transition-all duration-200 ${
                      index < code.length
                        ? 'w-6 bg-accent'
                        : 'w-4 bg-outline'
                    }`}
                  />
                ))}
              </div>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-lg bg-danger-soft border border-danger/10 text-on-danger-soft text-sm mb-5"
                >
                  <span className="font-semibold shrink-0">!</span>
                  <p>{error}</p>
                </div>
              )}

              {/* Verify Button */}
              <button
                type="submit"
                disabled={loading || code.length !== OTP_LENGTH}
                className="w-full h-12 flex items-center justify-center gap-2 rounded-lg bg-accent text-on-accent font-label font-semibold text-sm shadow-sm hover:opacity-90 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Vérification...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Vérifier et continuer
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>

            {/* Resend Code */}
            <div className="mt-7 text-center border-t border-outline pt-6">

              <p className="text-sm text-on-neutral-soft mb-2">
                Vous n'avez pas reçu le code ?
              </p>

              <button
                type="button"
                disabled={loading || resendCooldown > 0}
                onClick={handleResend}
                className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-primary hover:text-accent disabled:text-on-neutral-soft disabled:cursor-not-allowed transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />

                {resendCooldown > 0
                  ? `Renvoyer le code dans ${resendCooldown}s`
                  : 'Renvoyer le code'}
              </button>

            </div>

          </div>
        )}

        {/* Security Footer */}
        <div className="mt-9 pt-5 border-t border-outline flex items-center justify-center gap-2">
          <Lock className="w-3.5 h-3.5 text-on-neutral-soft" />

          <span className="text-xs text-on-neutral-soft">
            Connexion sécurisée · BIBU
          </span>
        </div>

      </section>
    </main>
  )
}
