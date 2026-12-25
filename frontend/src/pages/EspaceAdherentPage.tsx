import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Bookmark, BookOpen, CalendarClock, Check, Clock3, Search, UserRound } from 'lucide-react'
import { apiGet, apiPatch, apiPost } from '../api'
import { BookCover } from '../components/BookCover'
import type { Ouvrage, PortailAdherentData, AdherentEmpruntResume } from '../types'

interface SummaryCardProps {
  icon: ReactNode
  label: string
  value: string | number
  detail: string
  tone?: 'normal' | 'success' | 'danger'
}

function SummaryCard({ icon, label, value, detail, tone = 'normal' }: SummaryCardProps) {
  const toneClass = tone === 'success'
    ? 'border-success bg-success-soft text-on-success-soft'
    : tone === 'danger'
      ? 'border-danger bg-danger-soft text-on-danger-soft'
      : 'border-outline bg-surface'

  return (
    <article className={`rounded-2xl border p-4 shadow-sm ${toneClass}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-on-neutral-soft">{label}</span>
        <span className="rounded-xl bg-surface-container-low p-2 text-primary">{icon}</span>
      </div>
      <p className="mt-3 text-2xl font-bold tabular-nums text-primary">{value}</p>
      <p className="mt-1 text-xs text-on-neutral-soft">{detail}</p>
    </article>
  )
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function EspaceAdherentPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<PortailAdherentData | null>(null)
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [reservingId, setReservingId] = useState<number | null>(null)
  const [renewingId, setRenewingId] = useState<number | null>(null)

  const load = async () => {
    try {
      const [portal, books] = await Promise.all([
        apiGet<PortailAdherentData>('/api/portail'),
        apiGet<Ouvrage[]>('/api/ouvrages'),
      ])
      setData(portal)
      setOuvrages(books)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const reservationsActives = useMemo(
    () => data?.mesReservations.filter((r) =>
      r.statutReservation === 'EN_ATTENTE' || r.statutReservation === 'DISPONIBLE',
    ) ?? [],
    [data],
  )
  const reservationsDisponibles = reservationsActives.filter((r) => r.statutReservation === 'DISPONIBLE')
  const empruntsUrgents = useMemo(
    () => data?.mesEmprunts
      .filter((e) => e.estEnRetard || (new Date(e.dateRetourPrevue).getTime() - Date.now()) <= 5 * 86400000)
      .sort((a, b) => +new Date(a.dateRetourPrevue) - +new Date(b.dateRetourPrevue)) ?? [],
    [data],
  )

  const livresFiltres = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('fr')
    return ouvrages.filter((ouvrage) =>
      !q || `${ouvrage.titre} ${ouvrage.auteursLabel} ${ouvrage.isbn} ${ouvrage.domaine}`
        .toLocaleLowerCase('fr')
        .includes(q),
    ).slice(0, 6)
  }, [ouvrages, search])

  async function reserver(ouvrage: Ouvrage) {
    setReservingId(ouvrage.id)
    setError(null)
    setNotice(null)
    try {
      const reservation = await apiPost<{ statutReservation: string }>('/api/reservations', { idOuvrage: ouvrage.id })
      await load()
      window.dispatchEvent(new Event('bibu:reservation-updated'))
      setNotice(reservation.statutReservation === 'DISPONIBLE'
        ? `« ${ouvrage.titre} » est prêt à retirer au guichet sous 48 heures.`
        : `Votre réservation de « ${ouvrage.titre} » a été ajoutée à la file d’attente.`)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setReservingId(null)
    }
  }

  async function prolonger(emprunt: AdherentEmpruntResume) {
    setRenewingId(emprunt.id)
    setError(null)
    setNotice(null)
    try {
      const result = await apiPatch<{ dateRetourPrevue: string }>(`/api/emprunts/${emprunt.id}/prolonger`)
      await load()
      setNotice(`Prolongation enregistrée pour « ${emprunt.titreOuvrage} ». Nouvelle échéance : ${formatDate(result.dateRetourPrevue)}.`)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setRenewingId(null)
    }
  }

  async function annulerReservation(id: number) {
    setError(null)
    setNotice(null)
    try {
      await apiPatch(`/api/reservations/${id}/annuler`)
      await load()
      window.dispatchEvent(new Event('bibu:reservation-updated'))
      setNotice('Réservation annulée.')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-outline bg-surface p-6 text-sm text-on-neutral-soft">
        {error ?? 'Chargement de votre espace…'}
      </div>
    )
  }

  const adherent = data.adherent

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Mon espace adhérent</p>
          <h1 className="mt-1 text-2xl font-bold text-primary">
            Bonjour, {adherent.prenom}
          </h1>
          <p className="mt-1 text-sm text-on-neutral-soft">
            {adherent.categorieNom} · Adhérent n° {adherent.numeroInscription}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/profil')}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline bg-surface px-4 text-sm font-semibold text-primary hover:bg-surface-container-low"
        >
          <UserRound size={16} /> Mon profil
        </button>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-danger bg-danger-soft p-4 text-sm text-on-danger-soft">
          <AlertCircle size={18} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-success bg-success-soft p-4 text-sm text-on-success-soft">
          <Check size={18} className="mt-0.5 shrink-0" /> {notice}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={<BookOpen size={18} />}
          label="Emprunts en cours"
          value={data.mesEmprunts.length}
          detail={`${adherent.nbRetards} en retard`}
          tone={adherent.nbRetards > 0 ? 'danger' : 'normal'}
        />
        <SummaryCard
          icon={<CalendarClock size={18} />}
          label="Prochaine échéance"
          value={data.mesEmprunts.length
            ? formatDate([...data.mesEmprunts].sort((a, b) => +new Date(a.dateRetourPrevue) - +new Date(b.dateRetourPrevue))[0].dateRetourPrevue)
            : '—'}
          detail={empruntsUrgents.length ? `${empruntsUrgents.length} prêt(s) à surveiller` : 'Aucun prêt urgent'}
        />
        <SummaryCard
          icon={<Bookmark size={18} />}
          label="Réservations actives"
          value={reservationsActives.length}
          detail={`${reservationsDisponibles.length} prête(s) à retirer`}
          tone={reservationsDisponibles.length ? 'success' : 'normal'}
        />
        <SummaryCard
          icon={<Clock3 size={18} />}
          label="Quota d’emprunt"
          value={`${adherent.nbEmpruntsActifs} / ${adherent.quotaEmprunt}`}
          detail={adherent.quotaAtteint ? 'Quota atteint' : `${adherent.quotaEmprunt - adherent.nbEmpruntsActifs} place(s) disponible(s)`}
        />
      </section>

      {data.statistiques && (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            ['Historique des emprunts', data.statistiques.empruntsTotal, 'Tous les prêts enregistrés'],
            ['Emprunts retournés', data.statistiques.empruntsRetournes, 'Retours validés'],
            ['Réservations expirées', data.statistiques.reservationsExpirees, 'Délai de retrait dépassé'],
          ].map(([label, value, detail]) => (
            <article key={String(label)} className="rounded-2xl border border-outline bg-surface p-5">
              <p className="text-xs font-semibold text-on-neutral-soft">{label}</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-primary">{value}</p>
              <p className="mt-1 text-xs text-on-neutral-soft">{detail}</p>
            </article>
          ))}
        </section>
      )}

      {reservationsDisponibles.length > 0 && (
        <section className="rounded-2xl border border-success bg-success-soft p-5 text-on-success-soft">
          <div className="flex items-center gap-2 font-semibold"><Check size={18} /> Vos réservations sont prêtes</div>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {reservationsDisponibles.map((reservation) => (
              <li key={reservation.id} className="rounded-xl border border-success/30 bg-surface/70 p-3">
                <strong className="block">{reservation.titreOuvrage}</strong>
                <span className="mt-1 block text-sm">
                  Retrait au guichet
                  {reservation.heuresRestantes != null ? ` · ${Math.max(0, reservation.heuresRestantes)} h restantes` : ''}
                  {reservation.codeBarresAttribue ? ` · ${reservation.codeBarresAttribue}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {empruntsUrgents.length > 0 && (
        <section className="rounded-2xl border border-outline bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-primary">À surveiller</h2>
              <p className="mt-1 text-sm text-on-neutral-soft">Retards et échéances dans les 5 prochains jours.</p>
            </div>
            <Clock3 size={20} className="text-warning" />
          </div>
          <div className="mt-4 divide-y divide-outline rounded-xl border border-outline">
            {empruntsUrgents.map((emprunt) => (
              <div key={emprunt.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                <div>
                  <p className="text-sm font-semibold text-on-surface">{emprunt.titreOuvrage}</p>
                  <p className="mt-1 text-xs text-on-neutral-soft">
                    {emprunt.codeBarres} · {emprunt.estEnRetard
                      ? `${emprunt.joursRetard} jour(s) de retard`
                      : `Retour prévu le ${formatDate(emprunt.dateRetourPrevue)}`}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${emprunt.estEnRetard ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-on-warning-soft'}`}>
                  {emprunt.estEnRetard ? 'Action requise' : 'À rendre bientôt'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid gap-6 2xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
        <article className="overflow-hidden rounded-2xl border border-outline bg-surface shadow-sm">
          <header className="border-b border-outline px-5 py-4">
            <h2 className="text-lg font-bold text-primary">Mes emprunts</h2>
            <p className="mt-1 text-sm text-on-neutral-soft">Échéances, renouvellements et exemplaires empruntés.</p>
          </header>
          {data.mesEmprunts.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-on-neutral-soft">Vous n’avez aucun emprunt en cours.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead className="bg-surface-container-low text-xs font-semibold text-on-neutral-soft">
                  <tr>
                    <th className="px-5 py-3">Ouvrage</th>
                    <th className="px-4 py-3">Échéance</th>
                    <th className="px-4 py-3">Statut</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {data.mesEmprunts.map((emprunt) => (
                    <tr key={emprunt.id} className="hover:bg-surface-container-low">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-on-surface">{emprunt.titreOuvrage}</p>
                        <p className="mt-1 text-xs text-on-neutral-soft">{emprunt.codeBarres} · {emprunt.nombreRenouvellements} / 2 prolongement(s)</p>
                      </td>
                      <td className={`px-4 py-4 text-sm tabular-nums ${emprunt.estEnRetard ? 'font-semibold text-danger' : 'text-on-surface'}`}>
                        {formatDate(emprunt.dateRetourPrevue)}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${emprunt.estEnRetard ? 'bg-danger-soft text-danger' : 'bg-success-soft text-on-success-soft'}`}>
                          {emprunt.estEnRetard ? `En retard (${emprunt.joursRetard} j)` : 'Dans les délais'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          disabled={renewingId === emprunt.id}
                          onClick={() => void prolonger(emprunt)}
                          className="h-9 rounded-lg border border-outline-strong px-3 text-xs font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {renewingId === emprunt.id ? 'Prolongation…' : 'Prolonger'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <aside className="space-y-6">
          <article className="rounded-2xl border border-outline bg-surface p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-primary">Mes réservations</h2>
                <p className="mt-1 text-sm text-on-neutral-soft">{reservationsActives.length} active(s)</p>
              </div>
              <Bookmark size={20} className="text-accent" />
            </div>
            {reservationsActives.length === 0 ? (
              <p className="mt-4 text-sm text-on-neutral-soft">Aucune réservation active.</p>
            ) : (
              <ul className="mt-4 divide-y divide-outline">
                {reservationsActives.map((reservation) => (
                  <li key={reservation.id} className="py-3">
                    <p className="text-sm font-semibold text-on-surface">{reservation.titreOuvrage}</p>
                    <p className="mt-1 text-xs text-on-neutral-soft">
                      {reservation.statutReservation === 'DISPONIBLE'
                        ? `À retirer · ${Math.max(0, reservation.heuresRestantes ?? 0)} h restantes`
                        : `File d’attente · rang ${reservation.rangFifo}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => void annulerReservation(reservation.id)}
                      className="mt-2 text-xs font-semibold text-danger"
                    >
                      Annuler la réservation
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="rounded-2xl border border-outline bg-surface p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-primary">Catalogue rapide</h2>
                <p className="mt-1 text-sm text-on-neutral-soft">Recherche rapide puis réservation.</p>
              </div>
              <Search size={20} className="text-accent" />
            </div>
            <label className="relative mt-4 block">
              <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-on-neutral-soft" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Titre, auteur, ISBN…"
                className="h-10 w-full rounded-lg border border-outline-strong bg-background ps-9 pe-3 text-sm text-on-surface placeholder:text-on-neutral-soft"
              />
            </label>
            <div className="mt-3 space-y-2">
              {livresFiltres.map((ouvrage) => (
                <div key={ouvrage.id} className="flex items-center gap-3 rounded-xl border border-outline p-2">
                  <BookCover src={ouvrage.couvertureUrl} alt="" className="h-14 w-10 shrink-0 rounded-md object-cover" />
                  <button
                    type="button"
                    onClick={() => navigate(`/detail-ouvrage/${ouvrage.id}`)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="block truncate text-sm font-semibold text-on-surface">{ouvrage.titre}</span>
                    <span className="block truncate text-xs text-on-neutral-soft">
                      {ouvrage.disponibles > 0 ? `${ouvrage.disponibles} disponible(s)` : 'File d’attente'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={reservationsActives.some((r) => r.idOuvrage === ouvrage.id) || reservingId === ouvrage.id}
                    onClick={() => void reserver(ouvrage)}
                    className="h-8 rounded-lg border border-outline px-2 text-xs font-semibold text-accent disabled:opacity-40"
                  >
                    {reservationsActives.some((r) => r.idOuvrage === ouvrage.id) ? 'Déjà réservé' : 'Réserver'}
                  </button>
                </div>
              ))}
              {livresFiltres.length === 0 && (
                <p className="py-6 text-center text-sm text-on-neutral-soft">Aucun livre trouvé.</p>
              )}
            </div>
          </article>
        </aside>
      </section>
    </div>
  )
}
