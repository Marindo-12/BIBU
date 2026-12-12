import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ListOrdered, Plus, X } from 'lucide-react'
import { apiGet, apiPatch, apiPost } from '../api'
import type { Adherent, Ouvrage, ReservationRecord } from '../types'

interface ReservationsPageProps {
  onRefreshShell: () => void
}

export function ReservationsPage({ onRefreshShell }: ReservationsPageProps) {
  const [reservations, setReservations] = useState<ReservationRecord[]>([])
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [adherents, setAdherents] = useState<Adherent[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [idOuvrage, setIdOuvrage] = useState('')
  const [idAdherent, setIdAdherent] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(() => {
    Promise.all([
      apiGet<ReservationRecord[]>('/api/reservations'),
      apiGet<Ouvrage[]>('/api/ouvrages'),
      apiGet<Adherent[]>('/api/adherents'),
    ])
      .then(([r, o, a]) => {
        setLoadError(null)
        setReservations(r ?? [])
        setOuvrages(o ?? [])
        setAdherents(a ?? [])
      })
      .catch((error: Error) => setLoadError(error.message))
  }, [])

  useEffect(load, [load])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setFeedback(null)
    try {
      await apiPost('/api/reservations', { idOuvrage: Number(idOuvrage), idAdherent: Number(idAdherent) })
      setModalOpen(false)
      setIdOuvrage('')
      setIdAdherent('')
      setFeedback({ ok: true, text: 'Réservation ajoutée à la file FIFO.' })
      load()
      onRefreshShell()
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message })
    }
  }

  async function handleRemettre(id: number) {
    setFeedback(null)
    try {
      await apiPatch(`/api/reservations/${id}/remettre`)
      setFeedback({ ok: true, text: 'Exemplaire remis en prêt et réservation marquée satisfaite.' })
      load()
      onRefreshShell()
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message })
    }
  }

  async function handleAnnuler(id: number) {
    setFeedback(null)
    try {
      await apiPatch(`/api/reservations/${id}/annuler`)
      setFeedback({ ok: true, text: 'Réservation annulée. La file FIFO a été mise à jour.' })
      load()
      onRefreshShell()
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message })
    }
  }

  return (
    <>
      <section className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <span className="w-10 h-10 rounded-DEFAULT bg-accent-soft text-on-accent-soft flex items-center justify-center shrink-0">
            <ListOrdered className="w-5 h-5" />
          </span>
          <div className="flex flex-col">
            <h2 className="font-title text-title-md text-primary">File d&apos;attente chronologique (RG35 à RG40)</h2>
            <p className="font-body text-body-md text-on-neutral-soft">
              Le rang est calculé dynamiquement par date de création puis identifiant. Délai de rétention : 48 heures après mise à disposition.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-gutter-sm px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90"
        >
          <Plus className="w-4 h-4" aria-hidden="true" /> Nouvelle réservation
        </button>
      </section>

      {feedback && (
        <div
          className={`p-gutter-sm px-gutter-md rounded-DEFAULT font-label text-label-md flex items-center justify-between ${
            feedback.ok ? 'bg-success-soft text-on-success-soft' : 'bg-danger-soft text-on-danger-soft'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {loadError && (
        <div className="p-gutter-sm px-gutter-md rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md" role="alert">
          Impossible de charger les réservations : {loadError}
        </div>
      )}

      <section className="bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Rang FIFO</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Ouvrage réservé</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Adhérent</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Date demande</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Exemplaire &amp; Délai 48 h</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Statut</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {reservations.map((r) => (
                <tr key={r.id} className="hover:bg-background">
                  <td className="py-gutter-md px-gutter-md font-label text-label-lg text-primary tabular-nums">
                    {r.rangFifo ? `#${r.rangFifo}` : '—'}
                  </td>
                  <td className="py-gutter-md px-gutter-md font-label text-label-lg text-on-surface">{r.titreOuvrage}</td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-surface">{r.adherentNom}</td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft tabular-nums">
                    {new Date(r.dateReservation).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-gutter-md px-gutter-md">
                    {r.statutReservation === 'DISPONIBLE' ? (
                      <div className="flex flex-col">
                        <span className="font-label text-label-md text-primary tabular-nums">{r.codeBarresAttribue}</span>
                        <span
                          className={`font-label text-label-sm tabular-nums ${
                            (r.heuresRestantes ?? 48) <= 12 ? 'text-on-warning-soft' : 'text-on-neutral-soft'
                          }`}
                        >
                          Expire dans {r.heuresRestantes ?? 0} h
                        </span>
                      </div>
                    ) : r.statutReservation === 'EN_ATTENTE' ? (
                      <span className="font-body text-body-md text-on-neutral-soft">En attente de retour</span>
                    ) : r.statutReservation === 'EXPIREE' ? (
                      <span className="font-body text-body-md text-on-neutral-soft">Délai 48 h dépassé</span>
                    ) : r.statutReservation === 'SATISFAITE' ? (
                      <span className="font-body text-body-md text-on-neutral-soft">Retiré en prêt</span>
                    ) : (
                      <span className="font-body text-body-md text-on-neutral-soft">Annulée</span>
                    )}
                  </td>
                  <td className="py-gutter-md px-gutter-md">
                    {r.statutReservation === 'DISPONIBLE' && (
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-accent-soft text-on-accent-soft font-label text-label-sm">
                        À retirer
                      </span>
                    )}
                    {r.statutReservation === 'EN_ATTENTE' && (
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-soft text-on-warning-soft font-label text-label-sm">
                        En attente
                      </span>
                    )}
                    {r.statutReservation === 'EXPIREE' && (
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-danger-soft text-on-danger-soft font-label text-label-sm">
                        Expirée
                      </span>
                    )}
                    {r.statutReservation === 'SATISFAITE' && (
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-soft text-on-success-soft font-label text-label-sm">
                        Satisfaite
                      </span>
                    )}
                    {r.statutReservation === 'ANNULEE' && (
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-neutral-soft text-on-neutral-soft font-label text-label-sm">
                        Annulée
                      </span>
                    )}
                  </td>
                  <td className="py-gutter-md px-gutter-md text-right">
                    {r.statutReservation === 'DISPONIBLE' ? (
                      <div className="inline-flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => handleRemettre(r.id)}
                          className="px-gutter-sm h-8 rounded-DEFAULT bg-accent text-on-accent font-label text-label-sm"
                        >
                          Remettre (Prêt)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAnnuler(r.id)}
                          className="px-gutter-sm h-8 rounded-DEFAULT border border-outline bg-surface text-danger font-label text-label-sm"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : r.statutReservation === 'EN_ATTENTE' ? (
                      <button
                        type="button"
                        onClick={() => handleAnnuler(r.id)}
                        className="px-gutter-sm h-8 rounded-DEFAULT border border-outline bg-surface text-danger font-label text-label-sm"
                      >
                        Annuler
                      </button>
                    ) : (
                      <span className="font-label text-label-sm text-on-neutral-soft">Clôturée</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-primary-dark/50 flex items-center justify-center p-gutter-md">
          <div className="bg-surface border border-outline rounded-lg w-full max-w-md p-gutter-xl shadow-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary">Nouvelle réservation</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="w-9 h-9 rounded-DEFAULT border border-outline flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </header>
            <form className="flex flex-col gap-gutter-md" onSubmit={handleCreate}>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Ouvrage *</span>
                <select required value={idOuvrage} onChange={(e) => setIdOuvrage(e.target.value)} className="h-11 px-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface">
                  <option value="">Choisir un ouvrage</option>
                  {ouvrages.map((o) => (
                    <option key={o.id} value={o.id}>{o.titre}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Adhérent *</span>
                <select required value={idAdherent} onChange={(e) => setIdAdherent(e.target.value)} className="h-11 px-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface">
                  <option value="">Choisir un adhérent</option>
                  {adherents
                    .filter((a) => a.statutAdherent === 'ACTIF')
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.prenom} {a.nom} ({a.numeroInscription})
                      </option>
                    ))}
                </select>
              </label>
              <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                <button type="button" onClick={() => setModalOpen(false)} className="px-gutter-md h-10 rounded-md border border-outline-strong font-label text-label-lg">
                  Annuler
                </button>
                <button type="submit" className="px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}