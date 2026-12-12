import { useState, type FormEvent } from 'react'
import { CalendarDays, CheckCircle2, Eye, EyeOff, Lock, LogIn, Mail } from 'lucide-react'
import { apiLogin } from '../api'
import type { SessionUser } from '../types'

interface ConnexionPageProps {
  onLogin: (user: SessionUser) => void
}

export function ConnexionPage({ onLogin }: ConnexionPageProps) {
  const [email, setEmail] = useState('clara.moreau@univ-bibliotheque.fr')
  const [password, setPassword] = useState('••••••••••••')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [successMsg, setSuccessMsg] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent, roleOverride?: 'BIBLIOTHECAIRE' | 'ADMIN' | 'ADHERENT') {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const user = await apiLogin(email, password, roleOverride || 'BIBLIOTHECAIRE')
      if (user) {
        setSuccessMsg(true)
        setTimeout(() => onLogin(user), 250)
      } else {
        setError('Échec de la connexion')
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-background text-on-surface font-body min-h-screen flex flex-col justify-between relative overflow-hidden">
      {/* Creative Academic Modern Background Layer */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <svg className="absolute inset-0 w-full h-full opacity-40" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="academic-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#E2E8F0" strokeWidth="1" />
              <circle cx="0" cy="0" r="1.5" fill="#CBD5E1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#academic-grid)" />
        </svg>

        <svg className="absolute -top-16 -left-16 w-[420px] h-[420px] text-primary opacity-[0.06]" viewBox="0 0 200 200" fill="none">
          <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 6" />
          <circle cx="100" cy="100" r="62" stroke="currentColor" strokeWidth="1.5" />
          <path d="M40 160 V70 A60 60 0 0 1 160 70 V160" stroke="currentColor" strokeWidth="2" />
          <line x1="100" y1="12" x2="100" y2="188" stroke="currentColor" strokeWidth="1" />
        </svg>

        <svg className="absolute -bottom-12 -right-12 w-[460px] h-[460px] text-accent opacity-[0.08]" viewBox="0 0 240 240" fill="none">
          <path d="M30 50 H95 A25 25 0 0 1 120 75 V195 A20 20 0 0 0 100 175 H30 Z" stroke="currentColor" strokeWidth="2.5" />
          <path d="M210 50 H145 A25 25 0 0 0 120 75 V195 A20 20 0 0 1 140 175 H210 Z" stroke="currentColor" strokeWidth="2.5" />
          <line x1="50" y1="85" x2="95" y2="85" stroke="currentColor" strokeWidth="2" />
          <line x1="50" y1="105" x2="95" y2="105" stroke="currentColor" strokeWidth="2" />
          <line x1="50" y1="125" x2="85" y2="125" stroke="currentColor" strokeWidth="2" />
          <line x1="145" y1="85" x2="190" y2="85" stroke="currentColor" strokeWidth="2" />
          <line x1="145" y1="105" x2="190" y2="105" stroke="currentColor" strokeWidth="2" />
          <path d="M160 50 V110 L172 100 L184 110 V50" fill="currentColor" fillOpacity="0.25" />
        </svg>

        <div className="hidden xl:flex flex-col gap-gutter-xs absolute top-28 left-16 bg-surface/90 border border-outline rounded-md p-gutter-md shadow-sm w-56 -rotate-3">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-primary tabular-nums">005.1 COR</span>
            <span className="px-gutter-sm py-0.5 rounded-full bg-success-soft text-on-success-soft font-label text-label-sm">Disponible</span>
          </div>
          <span className="font-title text-label-md text-on-surface">Algorithmique avancée</span>
          <span className="font-label text-label-sm text-on-neutral-soft">Rayon Sciences — B2</span>
        </div>

        <div className="hidden xl:flex flex-col gap-gutter-xs absolute bottom-28 left-24 bg-surface/90 border border-outline rounded-md p-gutter-md shadow-sm w-52 rotate-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-primary tabular-nums">File FIFO</span>
            <span className="px-gutter-sm py-0.5 rounded-full bg-accent-soft text-on-accent-soft font-label text-label-sm">48 h</span>
          </div>
          <span className="font-title text-label-md text-on-surface">Réservation notifiée</span>
          <span className="font-label text-label-sm text-on-neutral-soft">Guichet central</span>
        </div>

        <div className="hidden xl:flex flex-col gap-gutter-xs absolute top-36 right-16 bg-surface/90 border border-outline rounded-md p-gutter-md shadow-sm w-56 rotate-3">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-primary tabular-nums">342.06 DEL</span>
            <span className="px-gutter-sm py-0.5 rounded-full bg-info-soft text-on-info-soft font-label text-label-sm">Emprunté</span>
          </div>
          <span className="font-title text-label-md text-on-surface">Droit administratif général</span>
          <span className="font-label text-label-sm text-on-neutral-soft">Quota Master : 8 ouvrages</span>
        </div>

        <div className="hidden lg:block absolute top-1/2 -translate-y-1/2 left-0 w-2 h-48 bg-primary rounded-r-full opacity-80" />
        <div className="hidden lg:block absolute top-1/2 -translate-y-1/2 right-0 w-2 h-48 bg-accent rounded-l-full opacity-80" />
      </div>

      {/* Top Brand Header */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-gutter-xl pt-gutter-lg flex items-center justify-between">
        <div className="inline-flex items-baseline tracking-tight select-none" aria-label="BIBU">
          <span className="font-display text-display-lg font-bold tracking-tight text-primary">BI</span>
          <span className="font-display text-display-lg font-bold tracking-tight text-accent">BU</span>
        </div>
        <span className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-surface border border-outline font-label text-label-sm text-primary tabular-nums">
          <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" /> 12/12/2026
        </span>
      </header>

      {/* Centered Login Form */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-gutter-lg">
        <section className="w-full max-w-md bg-surface border border-outline rounded-lg p-gutter-xl shadow-md flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs text-center">
            <h1 className="font-headline text-headline-lg text-primary">Connexion au portail</h1>
            <p className="font-body text-body-md text-on-neutral-soft text-pretty">
              Identifiez-vous avec vos accès universitaires pour accéder directement à votre espace.
            </p>
          </div>

          <form className="flex flex-col gap-gutter-md" onSubmit={(e) => handleSubmit(e)}>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Identifiant universitaire ou email</span>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="absolute left-3 text-on-neutral-soft pointer-events-none flex items-center">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="prenom.nom@univ-bibliotheque.fr"
                  className="w-full h-11 pl-10 pr-gutter-md rounded-DEFAULT border border-outline-strong bg-surface text-on-surface font-body text-body-md focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none"
                />
              </div>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">Mot de passe</span>
                <span className="font-label text-label-sm text-primary">Mot de passe oublié ?</span>
              </div>
              <div className="relative flex items-center">
                <span aria-hidden="true" className="absolute left-3 text-on-neutral-soft pointer-events-none flex items-center">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full h-11 pl-10 pr-10 rounded-DEFAULT border border-outline-strong bg-surface text-on-surface font-body text-body-md focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Afficher le mot de passe"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 text-on-neutral-soft hover:text-primary"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded-sm border-outline-strong text-primary focus:ring-accent"
                />
                <span className="font-body text-body-md text-on-neutral-soft">Maintenir ma session</span>
              </label>
            </div>

            {error && (
              <div className="p-gutter-sm rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-gutter-sm rounded-DEFAULT bg-success-soft text-on-success-soft font-label text-label-md flex items-center gap-gutter-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Authentification validée. Redirection vers votre espace...</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md h-11 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 transition-colors duration-state-change"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Se connecter</span>
            </button>
          </form>

          {/* Direct role access links for SSO / Demo */}
          <div className="pt-gutter-md border-t border-outline flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between text-on-neutral-soft">
              <span className="font-label text-label-sm">Accès SSO universitaire</span>
              <span className="font-label text-label-sm text-primary">Choisir un profil</span>
            </div>
            <div className="grid grid-cols-3 gap-gutter-xs">
              <button
                type="button"
                onClick={(e) => handleSubmit(e, 'BIBLIOTHECAIRE')}
                className="px-gutter-sm h-9 rounded-DEFAULT border border-outline-strong bg-surface-container-low text-primary font-label text-label-sm hover:bg-accent-soft"
              >
                Bibliothécaire
              </button>
              <button
                type="button"
                onClick={(e) => handleSubmit(e, 'ADMIN')}
                className="px-gutter-sm h-9 rounded-DEFAULT border border-outline-strong bg-surface-container-low text-primary font-label text-label-sm hover:bg-accent-soft"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={(e) => handleSubmit(e, 'ADHERENT')}
                className="px-gutter-sm h-9 rounded-DEFAULT border border-outline-strong bg-surface-container-low text-primary font-label text-label-sm hover:bg-accent-soft"
              >
                Adhérent
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 w-full max-w-5xl mx-auto px-gutter-xl pb-gutter-lg flex items-center justify-between text-on-neutral-soft">
        <span className="font-label text-label-sm">Bibliothèque Universitaire — Édition 2026</span>
        <span className="font-label text-label-sm">Aide &amp; règlement intérieur</span>
      </footer>
    </div>
  )
}