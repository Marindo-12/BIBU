import { useEffect, useState, type FormEvent } from 'react'
import { Bell, BookOpen, KeyRound, ShieldCheck, UserRound } from 'lucide-react'
import { apiGet, apiPut } from '../api'
import type { ProfilUtilisateur, SessionUser } from '../types'
import { useAppearance } from '../components/Appearance'

const inputClass = 'mt-1.5 w-full rounded-xl border border-outline bg-surface px-3.5 py-2.5 text-sm text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-outline'
const labelClass = 'block text-sm font-semibold text-on-surface'

function passwordStrength(password: string) {
  if (!password) return { score: 0, label: 'Saisissez un mot de passe' }
  const checks = [
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ]
  const score = checks.filter(Boolean).length
  return { score, label: ['À renforcer', 'Faible', 'Moyen', 'Bon', 'Fort'][score] }
}

function profileErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : ''
  if (/403|forbidden|access denied/i.test(message)) return 'Votre compte n’a pas l’autorisation de modifier ces informations. Si vous pensez qu’il s’agit d’une erreur, contactez un administrateur.'
  if (/401|unauthorized|jeton invalide|expiré/i.test(message)) return 'Votre session a expiré. Reconnectez-vous puis réessayez.'
  if (/current password|mot de passe actuel/i.test(message)) return 'Le mot de passe actuel saisi est incorrect. Vérifiez-le puis réessayez.'
  if (/fetch|network|failed to/i.test(message)) return 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.'
  return message || 'Une erreur est survenue. Réessayez ou contactez un administrateur.'
}

interface ProfilPageProps { role: SessionUser['role'] }

export function ProfilPage({ role }: ProfilPageProps) {
  const { t } = useAppearance()
  const text = t.profilePage
  const [profile, setProfile] = useState<ProfilUtilisateur | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const strength = passwordStrength(newPassword)

  useEffect(() => {
    apiGet<ProfilUtilisateur>('/api/profil')
      .then(setProfile)
      .catch((e: Error) => setError(profileErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  function update<K extends keyof ProfilUtilisateur>(key: K, value: ProfilUtilisateur[K]) {
    setProfile(current => current ? { ...current, [key]: value } : current)
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile) return
    setSaving(true); setError(''); setSuccess('')
    try {
      const updated = await apiPut<ProfilUtilisateur>('/api/profil', profile)
      setProfile(updated)
      setSuccess(text.profileUpdated)
      window.dispatchEvent(new Event('bibu:profile-updated'))
    } catch (e) { setError(profileErrorMessage(e)) }
    finally { setSaving(false) }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setSuccess('')
    if (newPassword !== confirmPassword) { setError(text.passwordMismatch); return }
    if (strength.score < 4) { setError('Renforcez votre mot de passe : 12 caractères minimum, majuscule, minuscule, chiffre et caractère spécial sont requis.'); return }
    setPasswordSaving(true)
    try {
      const result = await apiPut<{ message: string }>('/api/profil/mot-de-passe', {
        motDePasseActuel: currentPassword,
        nouveauMotDePasse: newPassword,
      })
      setSuccess(result.message)
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('')
    } catch (e) { setError(profileErrorMessage(e)) }
    finally { setPasswordSaving(false) }
  }

  const roleLabel = role === 'ADMIN' ? text.roleAdmin : role === 'BIBLIOTHECAIRE' ? text.roleLibrarian : text.roleMember

  if (loading) return <div className="rounded-2xl border border-outline bg-surface p-8 text-sm text-on-neutral-soft">{text.loading}</div>
  if (!profile) return <div role="alert" className="rounded-2xl border border-danger-soft bg-danger-soft p-4 text-sm text-on-danger-soft">{error || text.profileUnavailable}</div>

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <section className="overflow-hidden rounded-3xl bg-primary text-on-primary shadow-sm">
        <div className="flex flex-wrap items-center gap-5 px-6 py-7 sm:px-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--color-on-primary)_15%,transparent)]"><UserRound size={30} /></div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[.16em] opacity-75">{text.personalSpace} · {roleLabel}</p>
            <h2 className="mt-1 truncate text-2xl font-bold text-white">{profile.prenom} {profile.nom}</h2>
            <p className="mt-1 text-sm opacity-80">@{profile.identifiant} · {profile.categorie}</p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--color-on-primary)_10%,transparent)] px-3 py-2 text-xs font-medium"><ShieldCheck size={15} /> {text.secureEmail}</div>
        </div>
        {role === 'ADHERENT' && <div className="grid grid-cols-2 gap-px bg-[color-mix(in_srgb,var(--color-on-primary)_10%,transparent)] sm:grid-cols-3">
          <div className="bg-[color-mix(in_srgb,var(--color-on-primary)_10%,transparent)] px-6 py-3"><p className="text-[11px] opacity-70">{text.memberNumber}</p><p className="mt-0.5 text-sm font-semibold">{profile.numeroInscription || '—'}</p></div>
          <div className="bg-[color-mix(in_srgb,var(--color-on-primary)_10%,transparent)] px-6 py-3"><p className="text-[11px] opacity-70">{text.status}</p><p className="mt-0.5 text-sm font-semibold">{profile.statutAdherent || '—'}</p></div>
          <div className="col-span-2 bg-[color-mix(in_srgb,var(--color-on-primary)_10%,transparent)] px-6 py-3 sm:col-span-1"><p className="text-[11px] opacity-70">{text.category}</p><p className="mt-0.5 text-sm font-semibold">{profile.categorie}</p></div>
        </div>}
      </section>

      {(error || success) && <div role={error ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ${error ? 'bg-danger-soft text-on-danger-soft' : 'bg-emerald-50 text-emerald-800'}`}>{error || success}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <form data-profile-form onSubmit={saveProfile} className="rounded-2xl border border-outline bg-surface p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-start gap-3"><span className="rounded-xl bg-surface-container-low p-2.5 text-primary"><UserRound size={19} /></span><div><h3 className="text-base font-bold">{text.personalInfo}</h3><p className="text-xs text-on-neutral-soft">{text.personalDescription}</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>{text.firstName}<input className={inputClass} required maxLength={100} value={profile.prenom} onChange={e => update('prenom', e.target.value)} /></label>
            <label className={labelClass}>{text.lastName}<input className={inputClass} required maxLength={100} value={profile.nom} onChange={e => update('nom', e.target.value)} /></label>
            <label className={`${labelClass} sm:col-span-2`}>{text.email}<input className={inputClass} required type="email" maxLength={100} value={profile.email || ''} onChange={e => update('email', e.target.value)} /></label>
            {role === 'ADHERENT' && <>
              <label className={labelClass}>{text.phone}<input className={inputClass} maxLength={20} value={profile.telephone || ''} onChange={e => update('telephone', e.target.value)} /></label>
              <label className={labelClass}>{text.address}<input className={inputClass} maxLength={255} value={profile.adresse || ''} onChange={e => update('adresse', e.target.value)} /></label>
            </>}
          </div>
          <button disabled={saving} className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary transition hover:bg-primary-hover disabled:opacity-60">{saving ? text.saving : text.saveProfile}</button>
        </form>

        <form onSubmit={changePassword} className="rounded-2xl border border-outline bg-surface p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-start gap-3"><span className="rounded-xl bg-warning-soft p-2.5 text-on-warning-soft"><KeyRound size={19} /></span><div><h3 className="text-base font-bold">{text.password}</h3><p className="text-xs text-on-neutral-soft">{text.passwordDescription}</p></div></div>
          <div className="flex flex-col gap-4">
            <label className={labelClass}>{text.currentPassword}<input className={inputClass} type="password" autoComplete="current-password" required value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} /></label>
            <label className={labelClass}>{text.newPassword}<input className={inputClass} type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={newPassword} onChange={e => setNewPassword(e.target.value)} /><span className="mt-1 block text-xs font-normal text-on-neutral-soft">{text.minPassword}</span>
              <span className="mt-2 flex items-center justify-between text-xs font-medium" aria-live="polite"><span>Robustesse du mot de passe</span><span className={strength.score >= 4 ? 'text-success' : strength.score >= 3 ? 'text-warning' : 'text-danger'}>{strength.label}</span></span>
              <span className="mt-1 flex gap-1" role="meter" aria-label={`Robustesse : ${strength.label}`} aria-valuemin={0} aria-valuemax={4} aria-valuenow={strength.score}>{[0, 1, 2, 3].map((segment) => <span key={segment} className={`h-1.5 flex-1 rounded-full ${segment < strength.score ? strength.score >= 4 ? 'bg-success' : strength.score >= 3 ? 'bg-warning' : 'bg-danger' : 'bg-surface-container-high'}`} />)}</span>
            </label>
            <label className={labelClass}>{text.confirmPassword}<input className={inputClass} type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></label>
          </div>
          <button disabled={passwordSaving} className="mt-5 rounded-xl border border-outline px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-background disabled:opacity-60">{passwordSaving ? text.changingPassword : text.changePassword}</button>
        </form>

        <section className="rounded-2xl border border-outline bg-surface p-5 shadow-sm sm:p-6 lg:col-span-2">
          <div className="mb-5 flex items-start gap-3"><span className="rounded-xl bg-success-soft p-2.5 text-on-success-soft"><Bell size={19} /></span><div><h3 className="text-base font-bold">{text.notifications}</h3><p className="text-xs text-on-neutral-soft">{text.notificationsDescription}</p></div></div>
          <div className="grid gap-3 md:grid-cols-2">
            <NotificationToggle title={text.overdue} description={text.overdueDescription} checked={profile.alertesRetards} onChange={v => update('alertesRetards', v)} />
            <NotificationToggle title={text.reservation} description={text.reservationDescription} checked={profile.alertesReservations} onChange={v => update('alertesReservations', v)} />
          </div>
          <button onClick={() => { const form = document.querySelector<HTMLFormElement>('[data-profile-form]'); form?.requestSubmit() }} className="mt-4 rounded-xl border border-outline px-4 py-2 text-sm font-semibold text-primary hover:bg-background">{text.saveNotifications}</button>
          <p className="mt-3 flex items-center gap-2 text-xs text-on-neutral-soft"><BookOpen size={14} /> {text.securityNote}</p>
        </section>
      </div>
    </div>
  )
}

function NotificationToggle({ title, description, checked, onChange }: { title: string; description: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-outline p-4 transition hover:bg-background">
    <span><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-xs leading-relaxed text-on-neutral-soft">{description}</span></span>
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="mt-1 h-4 w-4 accent-primary" />
  </label>
}
