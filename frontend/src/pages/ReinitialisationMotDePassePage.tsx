import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiRequestPasswordReset, apiResetPassword } from '../api'

const INPUT =
  'w-full h-11 px-3.5 rounded-lg border border-outline-strong bg-surface text-sm text-on-surface placeholder:text-on-neutral-soft outline-none transition-colors hover:border-primary focus:border-accent focus:ring-2 focus:ring-accent'

const BUTTON =
  'w-full h-11 rounded-lg bg-accent text-on-accent font-label font-semibold text-sm transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2'

const ERROR = 'px-3 py-2 rounded-lg bg-danger-soft text-on-danger-soft text-sm'

export function ReinitialisationMotDePassePage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleRequest(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setError(null)
    try {
      await apiRequestPasswordReset(email)
      setSuccess(true)
    } catch (err) {
      setError((err as Error).message || "Impossible d'envoyer le lien de réinitialisation.")
    } finally {
      setLoading(false)
    }
  }

  async function handleReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading) return
    if (password !== confirmation) {
      setError('La confirmation ne correspond pas au nouveau mot de passe.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await apiResetPassword(token, password)
      setSuccess(true)
    } catch (err) {
      setError((err as Error).message || 'Impossible de modifier le mot de passe.')
    } finally {
      setLoading(false)
    }
  }

  const requestSent = !token && success
  const passwordUpdated = Boolean(token) && success

  return (
    <main className="min-h-dvh w-full flex items-center justify-center bg-background px-4 py-8 text-on-surface font-body">
      <section className="w-full max-w-[400px] rounded-2xl border border-outline bg-surface px-6 py-7 shadow-sm sm:px-8">
        <h1 className="font-headline text-xl font-bold text-primary">
          {token ? 'Nouveau mot de passe' : 'Mot de passe oublié ?'}
        </h1>

        {requestSent ? (
          <p role="status" className="mt-4 text-sm text-on-neutral-soft">
            Si un compte est associé à cette adresse, un lien de réinitialisation sera envoyé par e-mail.
          </p>
        ) : passwordUpdated ? (
          <p role="status" className="mt-4 text-sm text-on-neutral-soft">
            Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.
          </p>
        ) : token ? (
          <>
            <p className="mt-2 mb-5 text-sm text-on-neutral-soft">
              Utilisez au moins 12 caractères avec une majuscule, une minuscule, un chiffre et un caractère spécial.
            </p>
            <form onSubmit={handleReset} className="flex flex-col gap-4">
              <label className="block text-sm font-medium">
                Nouveau mot de passe
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={72}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setError(null)
                  }}
                  className={`${INPUT} mt-1.5`}
                />
              </label>
              <label className="block text-sm font-medium">
                Confirmer le nouveau mot de passe
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={72}
                  required
                  value={confirmation}
                  onChange={(e) => {
                    setConfirmation(e.target.value)
                    setError(null)
                  }}
                  className={`${INPUT} mt-1.5`}
                />
              </label>
              {error && <p role="alert" className={ERROR}>{error}</p>}
              <button type="submit" disabled={loading} className={BUTTON}>
                {loading ? 'Modification...' : 'Modifier le mot de passe'}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="mt-2 mb-5 text-sm text-on-neutral-soft">
              Saisissez l’adresse e-mail associée à votre compte pour recevoir un lien sécurisé.
            </p>
            <form onSubmit={handleRequest} className="flex flex-col gap-4">
              <label className="block text-sm font-medium">
                Adresse e-mail
                <input
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setError(null)
                  }}
                  className={`${INPUT} mt-1.5`}
                />
              </label>
              {error && <p role="alert" className={ERROR}>{error}</p>}
              <button type="submit" disabled={loading} className={BUTTON}>
                {loading ? 'Envoi en cours...' : 'Envoyer le lien'}
              </button>
            </form>
          </>
        )}

        <p className="mt-5 text-center text-sm">
          <Link to="/connexion" className="font-semibold text-primary underline-offset-4 hover:text-accent hover:underline">
            Retour à la connexion
          </Link>
        </p>
      </section>
    </main>
  )
}
