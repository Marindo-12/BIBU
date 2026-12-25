import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Download, Plus, Search, X } from 'lucide-react'
import { apiGet, apiPatch, apiPost, apiDownloadPdf } from '../api'
import { BookCover } from '../components/BookCover'
import { ModalShell } from '../components/ModalShell'
import type { Adherent, Exemplaire, Ouvrage, ReservationRecord } from '../types'

interface ReservationsPageProps {
  onRefreshShell: () => void
}

type Statut = ReservationRecord['statutReservation']
type CopyStatut = Exemplaire['statutExemplaire']
type DateSort = 'RECENT' | 'ANCIEN'

// Cycle de vie d'un exemplaire : DISPONIBLE → RESERVE (bloqué 48 h) → EMPRUNTE → DISPONIBLE
const COPY_STATUTS: Record<CopyStatut, { label: string; badge: string }> = {
  DISPONIBLE: { label: 'Disponible', badge: 'bg-success-soft text-on-success-soft' },
  RESERVE: { label: 'Réservé', badge: 'bg-accent-soft text-on-accent-soft' },
  EMPRUNTE: { label: 'Emprunté', badge: 'bg-info-soft text-on-info-soft' },
  PERDU: { label: 'Perdu', badge: 'bg-danger-soft text-on-danger-soft' },
  RETIRE: { label: 'Retiré', badge: 'bg-surface-container-low text-on-neutral-soft' },
}
const ETAT_LABELS: Record<Exemplaire['etat'], string> = { NEUF: 'Neuf', BON: 'Bon', ABIME: 'Abîmé', DETERIORE: 'Détérioré' }

const STATUTS: Record<Statut, { label: string; badge: string; priority: number }> = {
  DISPONIBLE: { label: 'À retirer', badge: 'bg-accent-soft text-on-accent-soft', priority: 0 },
  EN_ATTENTE: { label: 'En attente', badge: 'bg-warning-soft text-on-warning-soft', priority: 1 },
  EXPIREE: { label: 'Expirée', badge: 'bg-danger-soft text-on-danger-soft', priority: 2 },
  SATISFAITE: { label: 'Satisfaite', badge: 'bg-success-soft text-on-success-soft', priority: 3 },
  ANNULEE: { label: 'Annulée', badge: 'bg-surface-container-low text-on-neutral-soft', priority: 4 },
}
const STATUT_KEYS = Object.keys(STATUTS) as Statut[]

const CLOSED_NOTE: Partial<Record<Statut, string>> = {
  EN_ATTENTE: 'En attente de retour',
  EXPIREE: 'Délai de 48 h dépassé',
  SATISFAITE: 'Retiré en prêt',
}

const FIELD = 'h-10 w-full rounded-lg border border-outline-strong bg-surface px-3 text-sm text-on-surface placeholder:text-on-neutral-soft outline-none transition-colors hover:border-on-neutral-soft focus:border-accent focus:ring-1 focus:ring-accent'
const CARD = 'rounded-2xl border border-outline bg-surface shadow-sm'
const BTN = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:opacity-50'
const SMALL_BTN = 'inline-flex h-8 items-center rounded-lg px-3 text-xs font-semibold transition-colors disabled:opacity-50'

function Modal({ title, onClose, children, size = 'max-w-md' }: { title: string; onClose: () => void; children: ReactNode; size?: string }) {
  return (
    <ModalShell title={title} onClose={onClose} size={size}>
        <header className="flex items-center justify-between gap-4">
          <h2 className="font-headline text-headline-sm text-primary">{title}</h2>
          <button type="button" aria-label="Fermer" onClick={onClose} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline text-on-neutral-soft hover:bg-surface-container-low hover:text-primary">
            <X className="h-4 w-4" />
          </button>
        </header>
        {children}
    </ModalShell>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-on-surface">{label}</span>
      {children}
    </label>
  )
}

export function ReservationsPage({ onRefreshShell }: ReservationsPageProps) {
  const [reservations, setReservations] = useState<ReservationRecord[]>([])
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [adherents, setAdherents] = useState<Adherent[]>([])
  const [exemplaires, setExemplaires] = useState<Exemplaire[]>([])
  const [idExemplaire, setIdExemplaire] = useState('')
  const [modalError, setModalError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [statutFilter, setStatutFilter] = useState<Statut | 'ALL'>('ALL')
  const [dateSort, setDateSort] = useState<DateSort>('RECENT')
  const [modalOpen, setModalOpen] = useState(false)
  const [toCancel, setToCancel] = useState<ReservationRecord | null>(null)
  const [idOuvrage, setIdOuvrage] = useState('')
  const [idAdherent, setIdAdherent] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(() => {
    Promise.all([
      apiGet<ReservationRecord[]>('/api/reservations'),
      apiGet<Ouvrage[]>('/api/ouvrages'),
      apiGet<Adherent[]>('/api/adherents'),
      apiGet<Exemplaire[]>('/api/exemplaires'),
    ])
      .then(([r, o, a, ex]) => {
        setLoadError(null)
        setReservations(r ?? [])
        setOuvrages(o ?? [])
        setAdherents(a ?? [])
        setExemplaires(ex ?? [])
      })
      .catch((error: Error) => setLoadError(error.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  // Couverture de l'ouvrage réservé : par idOuvrage si l'API le renvoie, sinon par titre
  const coverOf = useMemo(() => {
    const byId = new Map(ouvrages.map((o) => [o.id, o]))
    const byTitle = new Map(ouvrages.map((o) => [o.titre, o]))
    return (r: ReservationRecord) => {
      const id = (r as ReservationRecord & { idOuvrage?: number }).idOuvrage
      return (id !== undefined ? byId.get(id) : undefined) ?? byTitle.get(r.titreOuvrage)
    }
  }, [ouvrages])

  const base = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reservations.filter((r) => !q || `${r.titreOuvrage} ${r.adherentNom} ${r.codeBarresAttribue ?? ''} ${r.codeCertificat}`.toLowerCase().includes(q))
  }, [reservations, query])

  // Actives d'abord (à retirer, en attente), puis l'historique, par date décroissante
  const rows = useMemo(
    () => base
      .filter((r) => statutFilter === 'ALL' || r.statutReservation === statutFilter)
      .sort((a, b) => {
        if (a.statutReservation === 'DISPONIBLE' && b.statutReservation !== 'DISPONIBLE') return -1
        if (a.statutReservation !== 'DISPONIBLE' && b.statutReservation === 'DISPONIBLE') return 1
        if (a.statutReservation === 'EN_ATTENTE' && b.statutReservation === 'EN_ATTENTE') {
          return (a.rangFifo ?? 0) - (b.rangFifo ?? 0)
        }
        const delta = +new Date(b.dateReservation) - +new Date(a.dateReservation)
        return dateSort === 'RECENT' ? delta : -delta
      }),
    [base, statutFilter, dateSort],
  )

  const counts = useMemo(() => {
    const m = {} as Record<Statut, number>
    STATUT_KEYS.forEach((s) => { m[s] = base.filter((r) => r.statutReservation === s).length })
    return m
  }, [base])

  const selectedOuvrage = ouvrages.find((o) => String(o.id) === idOuvrage)
  const selectedAdherent = adherents.find((a) => String(a.id) === idAdherent)

  const exemplaireByCode = useMemo(() => new Map(exemplaires.map((e) => [e.codeBarres, e])), [exemplaires])
  // Codes déjà bloqués par une réservation « à retirer » : jamais proposés à un autre adhérent
  const heldCodes = useMemo(
    () => new Set(reservations.filter((r) => r.statutReservation === 'DISPONIBLE').map((r) => r.codeBarresAttribue)),
    [reservations],
  )
  const isFree = (e: Exemplaire) => e.statutExemplaire === 'DISPONIBLE' && !heldCodes.has(e.codeBarres)

  const copies = useMemo(() => {
    if (!selectedOuvrage) return []
    return exemplaires.filter((e) => {
      const id = (e as Exemplaire & { idOuvrage?: number }).idOuvrage
      return id !== undefined ? id === selectedOuvrage.id : e.titreOuvrage === selectedOuvrage.titre
    })
  }, [exemplaires, selectedOuvrage])

  const freeCopies = copies.filter(isFree)
  // Le premier exemplaire libre est présélectionné ; l'utilisateur peut en choisir un autre
  const chosenId = idExemplaire && freeCopies.some((c) => String(c.id) === idExemplaire) ? idExemplaire : freeCopies[0] ? String(freeCopies[0].id) : ''
  const chosenCopy = copies.find((c) => String(c.id) === chosenId)
  const queueSize = selectedOuvrage
    ? reservations.filter((r) => r.statutReservation === 'EN_ATTENTE' && r.titreOuvrage === selectedOuvrage.titre).length
    : 0

  const alreadyReserved = !!selectedOuvrage && !!selectedAdherent && reservations.some((r) => {
    if (r.statutReservation !== 'EN_ATTENTE' && r.statutReservation !== 'DISPONIBLE') return false
    if (r.titreOuvrage !== selectedOuvrage.titre) return false
    const id = (r as ReservationRecord & { idAdherent?: number }).idAdherent
    return id !== undefined ? id === selectedAdherent.id : r.adherentNom.trim() === `${selectedAdherent.prenom} ${selectedAdherent.nom}`.trim()
  })

  function closeModal() {
    setModalOpen(false)
    setIdOuvrage('')
    setIdAdherent('')
    setIdExemplaire('')
    setModalError(null)
  }

  async function run(action: () => Promise<unknown>, success: string, after?: () => void, onError?: (message: string) => void) {
    setFeedback(null)
    setBusy(true)
    try {
      await action()
      after?.()
      setFeedback({ ok: true, text: success })
      load()
      onRefreshShell()
    } catch (err) {
      if (onError) {
        onError((err as Error).message)
        load() // l'état a peut-être changé (exemplaire pris entre-temps) : on rafraîchit
      } else {
        setFeedback({ ok: false, text: (err as Error).message })
      }
    } finally {
      setBusy(false)
    }
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault()
    setModalError(null)
    const queued = !chosenCopy
    void run(
      () => apiPost('/api/reservations', {
        idOuvrage: Number(idOuvrage),
        idAdherent: Number(idAdherent),
        idExemplaire: chosenCopy ? Number(chosenCopy.id) : undefined,
      }),
      queued
        ? `Adhérent placé en file d’attente (rang ${queueSize + 1}).`
        : `Exemplaire ${chosenCopy?.codeBarres} réservé : à retirer sous 48 h.`,
      closeModal,
      setModalError,
    )
  }

  const handleRemettre = (id: number) =>
    run(
      () => apiPatch(`/api/reservations/${id}/remettre`),
      'Retrait validé : l’exemplaire est maintenant prêt sous forme d’emprunt actif.',
    )

  const handleAnnuler = () => {
    if (!toCancel) return
    const id = toCancel.id
    void run(() => apiPatch(`/api/reservations/${id}/annuler`), 'Réservation annulée. La file FIFO a été mise à jour.', () => setToCancel(null))
  }

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">Réservations</h1>
          <p className="mt-1 text-sm text-on-neutral-soft">
            File d’attente par ordre d’arrivée · retrait sous 48 h après mise à disposition.
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={`${BTN} bg-accent text-on-accent hover:opacity-90`}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Nouvelle réservation
        </button>
      </header>

      <section className={`${CARD} space-y-3 p-4`}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" aria-hidden="true" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ouvrage, adhérent ou code-barres…" aria-label="Rechercher une réservation" className={`${FIELD} h-11 ps-10`} />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-on-neutral-soft">
            <span>Ordre</span>
            <select
              value={dateSort}
              onChange={(event) => setDateSort(event.target.value as DateSort)}
              className={`${FIELD} w-full sm:w-44`}
              aria-label="Ordre des réservations"
            >
              <option value="RECENT">Plus récentes</option>
              <option value="ANCIEN">Plus anciennes</option>
            </select>
          </label>
        </div>
        <div role="group" aria-label="Statut" className="flex flex-wrap gap-1.5">
          {(['ALL', ...STATUT_KEYS] as (Statut | 'ALL')[]).map((s) => {
            const active = statutFilter === s
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => setStatutFilter(s)}
                className={`inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors ${active ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-outline text-on-neutral-soft hover:text-on-surface'}`}
              >
                {s === 'ALL' ? 'Toutes' : STATUTS[s].label}
                <span className="tabular-nums opacity-70">{s === 'ALL' ? base.length : counts[s]}</span>
              </button>
            )
          })}
        </div>
      </section>

      {feedback && (
        <div role="status" className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm ${feedback.ok ? 'bg-success-soft text-on-success-soft' : 'bg-danger-soft text-on-danger-soft'}`}>
          <span>{feedback.text}</span>
          <button type="button" aria-label="Fermer le message" onClick={() => setFeedback(null)}><X className="h-4 w-4" /></button>
        </div>
      )}
      {loadError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-danger-soft px-4 py-3 text-sm text-on-danger-soft">
          <span>Impossible de charger les réservations : {loadError}</span>
          <button type="button" onClick={() => { setLoading(true); load() }} className="font-semibold underline">Réessayer</button>
        </div>
      )}

      <section className={`${CARD} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-start">
            <thead className="bg-surface-container-low">
              <tr className="text-xs font-semibold uppercase tracking-wide text-on-neutral-soft">
                <th scope="col" className="px-5 py-3 text-start">Rang</th>
                <th scope="col" className="px-4 py-3 text-start">Ouvrage</th>
                <th scope="col" className="px-4 py-3 text-start">Adhérent</th>
                <th scope="col" className="px-4 py-3 text-start">Demandée le</th>
                <th scope="col" className="px-4 py-3 text-start">Statut</th>
                <th scope="col" className="px-5 py-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {rows.map((r) => {
                const ouvrage = coverOf(r)
                const hours = r.heuresRestantes ?? 0
                const urgent = hours <= 12
                const date = new Date(r.dateReservation)
                const copy = exemplaireByCode.get(r.codeBarresAttribue ?? '')
                return (
                  <tr key={r.id} className="transition-colors hover:bg-surface-container-low">
                    <td className="px-5 py-3">
                      <span className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-xs font-bold tabular-nums ${r.rangFifo === 1 ? 'bg-accent text-on-accent' : 'bg-surface-container-low text-primary'}`}>
                        {r.rangFifo ? `#${r.rangFifo}` : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex max-w-[300px] items-center gap-3">
                        <BookCover src={ouvrage?.couvertureUrl} alt="" className="h-14 w-10 shrink-0 rounded-md border border-outline object-cover" />
                        <div className="min-w-0">
                          <span className="line-clamp-2 block text-sm font-semibold text-on-surface">{r.titreOuvrage}</span>
                          <span className="mt-1 block font-mono text-xs font-bold tracking-wide text-primary">{r.codeCertificat}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-on-surface">{r.adherentNom}</td>
                    <td className="px-4 py-3 text-xs tabular-nums text-on-neutral-soft">
                      <p className="text-sm text-on-surface">{date.toLocaleDateString('fr-FR')}</p>
                      <p className="mt-0.5">{date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex min-w-[170px] flex-col gap-1.5">
                        <span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${STATUTS[r.statutReservation].badge}`}>
                          {STATUTS[r.statutReservation].label}
                        </span>
                        {r.statutReservation === 'DISPONIBLE' ? (
                          <>
                            <span className="text-xs text-on-neutral-soft">
                              Exemplaire <strong className="font-semibold tabular-nums text-primary">{r.codeBarresAttribue}</strong>
                              {copy && <> · {copy.rayon} · {ETAT_LABELS[copy.etat]}</>}
                            </span>
                            <span className={`text-xs ${urgent ? 'font-semibold text-warning' : 'text-on-neutral-soft'}`}>Expire dans {hours} h</span>
                            <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-surface-container-low">
                              <span className={`block h-full rounded-full ${urgent ? 'bg-warning' : 'bg-accent'}`} style={{ width: `${Math.min(100, Math.max(0, (hours / 48) * 100))}%` }} />
                            </span>
                          </>
                        ) : (
                          CLOSED_NOTE[r.statutReservation] && <span className="text-xs text-on-neutral-soft">{CLOSED_NOTE[r.statutReservation]}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void apiDownloadPdf(
                            `/api/reservations/${r.id}/certificat?copie=BIBLIOTHECAIRE`,
                            `reservation-${r.codeCertificat}-bibliothecaire.pdf`,
                          )}
                          className={`${SMALL_BTN} border border-outline text-primary hover:bg-surface-container-low`}
                          title="Télécharger le certificat bibliothèque"
                        >
                          <Download className="h-3.5 w-3.5" /> PDF
                        </button>
                        {r.statutReservation === 'DISPONIBLE' && (
                          <button type="button" disabled={busy} onClick={() => void handleRemettre(r.id)} className={`${SMALL_BTN} bg-accent text-on-accent hover:opacity-90`}>Valider le retrait</button>
                        )}
                        {(r.statutReservation === 'DISPONIBLE' || r.statutReservation === 'EN_ATTENTE') ? (
                          <button type="button" disabled={busy} onClick={() => setToCancel(r)} className={`${SMALL_BTN} border border-outline text-danger hover:bg-danger-soft`}>Annuler</button>
                        ) : (
                          <span className="text-xs text-on-neutral-soft">Clôturée</span>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {loading && <p role="status" className="px-6 py-14 text-center text-sm text-on-neutral-soft">Chargement des réservations…</p>}
        {!loading && rows.length === 0 && (
          <p className="px-6 py-14 text-center text-sm text-on-neutral-soft">
            {reservations.length === 0 ? 'Aucune réservation pour le moment.' : 'Aucune réservation ne correspond à ces filtres.'}
          </p>
        )}
      </section>

      {toCancel && (
        <Modal title="Annuler cette réservation ?" onClose={() => setToCancel(null)}>
          <p className="text-sm text-on-neutral-soft">
            La réservation de {toCancel.adherentNom} pour « {toCancel.titreOuvrage} » sera annulée et la file d’attente mise à jour.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setToCancel(null)} className={`${BTN} border border-outline-strong text-primary hover:bg-surface-container-low`}>Retour</button>
            <button type="button" disabled={busy} onClick={handleAnnuler} className={`${BTN} bg-danger text-on-danger hover:opacity-90`}>Annuler la réservation</button>
          </div>
        </Modal>
      )}

      {modalOpen && (
        <Modal title="Nouvelle réservation" size="max-w-2xl" onClose={closeModal}>
          <form className="flex flex-col gap-5" onSubmit={handleCreate}>
            {/* Étape 1 */}
            <Field label="1. Adhérent *">
              <select required value={idAdherent} onChange={(e) => setIdAdherent(e.target.value)} className={FIELD}>
                <option value="">Choisir un adhérent</option>
                {adherents.filter((a) => a.statutAdherent === 'ACTIF').map((a) => (
                  <option key={a.id} value={a.id}>{a.prenom} {a.nom} ({a.numeroInscription})</option>
                ))}
              </select>
            </Field>

            {/* Étape 2 */}
            <Field label="2. Ouvrage *">
              <div className="flex items-center gap-3">
                <BookCover src={selectedOuvrage?.couvertureUrl} alt="" className="h-14 w-10 shrink-0 rounded-md border border-outline object-cover" />
                <select required value={idOuvrage} onChange={(e) => { setIdOuvrage(e.target.value); setIdExemplaire('') }} className={FIELD}>
                  <option value="">Choisir un ouvrage</option>
                  {ouvrages.map((o) => <option key={o.id} value={o.id}>{o.titre} ({o.disponibles}/{o.total} disponibles)</option>)}
                </select>
              </div>
            </Field>

            {/* Étape 3 : exemplaires de l'ouvrage */}
            {selectedOuvrage && (
              <fieldset className="flex flex-col gap-3">
                <legend className="text-sm font-medium text-on-surface">
                  3. Exemplaire <span className="font-normal text-on-neutral-soft">· {freeCopies.length} disponible(s) sur {copies.length}</span>
                </legend>

                {copies.length === 0 ? (
                  <p className="rounded-xl bg-surface-container-low p-3 text-sm text-on-neutral-soft">Cet ouvrage n’a aucun exemplaire enregistré.</p>
                ) : (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {copies.map((c) => {
                      const free = isFree(c)
                      const status = COPY_STATUTS[heldCodes.has(c.codeBarres) ? 'RESERVE' : c.statutExemplaire]
                      return (
                        <li key={c.id}>
                          <label className={`block ${free ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}>
                            <input type="radio" name="exemplaire" value={c.id} disabled={!free} checked={chosenId === String(c.id)} onChange={() => setIdExemplaire(String(c.id))} className="peer sr-only" />
                            <span className="flex items-start justify-between gap-3 rounded-xl border border-outline p-3 transition-colors peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                              <span className="min-w-0">
                                <span className="block text-sm font-semibold tabular-nums text-primary">{c.codeBarres}</span>
                                <span className="block text-xs text-on-neutral-soft">{c.rayon} · {ETAT_LABELS[c.etat]}</span>
                              </span>
                              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${status.badge}`}>{status.label}</span>
                            </span>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {/* Ce qui va se passer */}
                {chosenCopy ? (
                  <p className="rounded-xl bg-accent-soft p-3 text-sm text-on-accent-soft">
                    L’exemplaire <strong>{chosenCopy.codeBarres}</strong> sera <strong>bloqué 48 h</strong> pour cet adhérent : il passe en « Réservé » et personne d’autre ne pourra le réserver ni l’emprunter.
                  </p>
                ) : copies.length > 0 && (
                  <p className="rounded-xl bg-warning-soft p-3 text-sm text-on-warning-soft">
                    Aucun exemplaire disponible. L’adhérent sera placé en <strong>file d’attente (rang {queueSize + 1})</strong> et le premier exemplaire rendu lui sera attribué.
                  </p>
                )}
                {alreadyReserved && (
                  <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-on-danger-soft">Cet adhérent a déjà une réservation en cours pour cet ouvrage.</p>
                )}
              </fieldset>
            )}

            {modalError && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-on-danger-soft">{modalError}</p>}

            <div className="flex justify-end gap-2 border-t border-outline pt-4">
              <button type="button" onClick={closeModal} className={`${BTN} border border-outline-strong text-primary hover:bg-surface-container-low`}>Annuler</button>
              <button type="submit" disabled={busy || alreadyReserved || copies.length === 0} className={`${BTN} bg-accent text-on-accent hover:opacity-90`}>
                {chosenCopy ? 'Réserver cet exemplaire' : 'Rejoindre la file d’attente'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
