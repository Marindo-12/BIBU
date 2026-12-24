import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Bookmark, Pencil, Plus, X } from 'lucide-react'
import { apiGet, apiPost, apiPut, apiUploadCover } from '../api'
import { BookCover } from '../components/BookCover'
import { CoverUploadField } from '../components/CoverUploadField'
import { ModalShell } from '../components/ModalShell'
import type { Adherent, OuvrageDetail, SessionUser } from '../types'

interface DetailOuvragePageProps {
  role: SessionUser['role']
  canLoadAdherents?: boolean
  ouvrageId: number
  onBack: () => void
  onBorrowCopy: (codeBarres: string) => void
  onNavigateExemplaires: () => void
  onNavigateReservations: () => void
  onRefreshShell: () => void
  startInEdit?: boolean
}

const ROLE_LABELS: Record<string, string> = {
  AUTEUR: 'Auteur',
  COAUTEUR: 'Coauteur',
  TRADUCTEUR: 'Traducteur',
  DIRECTEUR: 'Directeur',
}

export function DetailOuvragePage({
  role,
  canLoadAdherents = true,
  ouvrageId,
  onBack,
  onBorrowCopy,
  onNavigateExemplaires,
  onNavigateReservations,
  onRefreshShell,
  startInEdit = false,
}: DetailOuvragePageProps) {
  const [ouvrage, setOuvrage] = useState<OuvrageDetail | null>(null)
  const [adherents, setAdherents] = useState<Adherent[]>([])
  const [reserveModalOpen, setReserveModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const startEditHandled = useRef(false)
  const [selectedAdherentId, setSelectedAdherentId] = useState('')
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const [editTitre, setEditTitre] = useState('')
  const [editSousTitre, setEditSousTitre] = useState('')
  const [editResume, setEditResume] = useState('')
  const [editDureeEmpruntJours, setEditDureeEmpruntJours] = useState(14)
  const [editCoverFile, setEditCoverFile] = useState<File | null>(null)

  const load = useCallback(() => {
    const ouvrageRequest = apiGet<OuvrageDetail>(`/api/ouvrages/${ouvrageId}`)
    const loadOuvrage = role === 'ADHERENT' || !canLoadAdherents
      ? ouvrageRequest.then((ouvrage) => [ouvrage, [] as Adherent[]] as const)
      : Promise.all([ouvrageRequest, apiGet<Adherent[]>('/api/adherents')])
    loadOuvrage
      .then(([o, a]) => {
        setOuvrage(o)
        setAdherents(a ?? [])
        if (o) {
          setEditTitre(o.titre)
          setEditSousTitre(o.sousTitre)
          setEditResume(o.resume)
          setEditDureeEmpruntJours(o.dureeEmpruntJours ?? 14)
          if (startInEdit && !startEditHandled.current) {
            setEditModalOpen(true)
            startEditHandled.current = true
          }
        }
      })
      .catch((e: Error) => setMessage({ ok: false, text: e.message }))
  }, [ouvrageId, role, startInEdit, canLoadAdherents])

  useEffect(load, [load])

  async function handleReserve(e: FormEvent) {
    e.preventDefault()
    if (role !== 'ADHERENT' && !selectedAdherentId) return
    try {
      await apiPost('/api/reservations', {
        idAdherent: role === 'ADHERENT' ? undefined : Number(selectedAdherentId),
        idOuvrage: ouvrageId,
      })
      setReserveModalOpen(false)
      setMessage({ ok: true, text: 'Réservation enregistrée dans la file FIFO.' })
      load()
      onRefreshShell()
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message })
    }
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault()
    try {
      const couvertureUrl = editCoverFile ? (await apiUploadCover(editCoverFile)).url : ouvrage?.couvertureUrl
      await apiPut(`/api/ouvrages/${ouvrageId}`, {
        titre: editTitre,
        sousTitre: editSousTitre,
        resume: editResume,
        couvertureUrl,
        dureeEmpruntJours: editDureeEmpruntJours,
      })
      setEditCoverFile(null)
      setEditModalOpen(false)
      setMessage({ ok: true, text: 'Fiche ouvrage mise à jour.' })
      load()
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message })
    }
  }

  if (!ouvrage) {
    return <div className="p-gutter-lg font-body text-body-md text-on-neutral-soft">Chargement de la fiche ouvrage...</div>
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-gutter-xs px-gutter-sm h-9 rounded-DEFAULT border border-outline bg-surface text-primary font-label text-label-md hover:bg-surface-container-low"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Retour au catalogue
        </button>

        <div className="flex items-center gap-gutter-sm">
          {role !== 'ADHERENT' && <button
            type="button"
            onClick={() => setEditModalOpen(true)}
            className="inline-flex items-center gap-gutter-xs px-gutter-md h-10 rounded-md bg-surface text-primary border border-outline-strong font-label text-label-lg hover:bg-surface-container-low"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" /> Modifier
          </button>}
          {(role === 'BIBLIOTHECAIRE' || role === 'ADHERENT') && <button
            type="button"
            onClick={() => setReserveModalOpen(true)}
            className="inline-flex items-center gap-gutter-xs px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90"
          >
            <Bookmark className="w-4 h-4" aria-hidden="true" /> Réserver cet ouvrage
          </button>}
        </div>
      </div>

      {message && (
        <div
          className={`p-gutter-sm px-gutter-md rounded-DEFAULT font-label text-label-md flex items-center justify-between ${
            message.ok ? 'bg-success-soft text-on-success-soft' : 'bg-danger-soft text-on-danger-soft'
          }`}
        >
          <span>{message.text}</span>
          <div className="flex items-center gap-gutter-sm">
            {message.ok && (role === 'BIBLIOTHECAIRE' || role === 'ADHERENT') && (
              <button type="button" onClick={onNavigateReservations} className="underline">
                Voir les réservations
              </button>
            )}
            <button type="button" onClick={() => setMessage(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bibliographic Summary Card */}
      <section className="bg-surface border border-outline rounded-md p-gutter-xl shadow-sm grid grid-cols-1 md:grid-cols-12 gap-gutter-xl">
        <div className="md:col-span-3 flex flex-col gap-gutter-sm">
          <BookCover
            src={ouvrage.couvertureUrl}
            alt={`Couverture ${ouvrage.titre}`}
            className="w-full max-w-[220px] aspect-[3/4] object-cover rounded-md border border-outline shadow-sm"
          />
          <div className="flex items-center gap-gutter-sm">
            <span
              className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm tabular-nums ${
                ouvrage.disponibles > 0 ? 'bg-success-soft text-on-success-soft' : 'bg-warning-soft text-on-warning-soft'
              }`}
            >
              {ouvrage.disponibles} / {ouvrage.total} disponibles
            </span>
            <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">
              {ouvrage.tauxDisponibilite.toString().replace('.', ',')} %
            </span>
          </div>
        </div>

        <div className="md:col-span-9 flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-primary uppercase tracking-wider">
              {ouvrage.domaine} • Classification {ouvrage.classification}
            </span>
            <h2 className="font-display text-display-lg text-primary">{ouvrage.titre}</h2>
            {ouvrage.sousTitre && <p className="font-title text-title-md text-on-neutral-soft">{ouvrage.sousTitre}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {ouvrage.auteurs.map((a) => (
              <span
                key={a.idAuteur}
                className="px-gutter-sm py-gutter-xs rounded-DEFAULT bg-surface-container-low border border-outline font-label text-label-md text-primary"
              >
                {a.ordre}. {a.nomComplet} ({ROLE_LABELS[a.role] ?? a.role})
              </span>
            ))}
          </div>

          <p className="font-body text-body-md text-on-surface max-w-prose text-pretty">
            {ouvrage.resume || 'Aucun résumé renseigné pour cet ouvrage.'}
          </p>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md pt-gutter-md border-t border-outline">
            <div>
              <dt className="font-label text-label-sm text-on-neutral-soft">ISBN</dt>
              <dd className="font-label text-label-lg text-on-surface tabular-nums">{ouvrage.isbn}</dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-neutral-soft">Éditeur &amp; Édition</dt>
              <dd className="font-label text-label-lg text-on-surface">
                {ouvrage.editeur} • {ouvrage.edition}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-neutral-soft">Année &amp; Langue</dt>
              <dd className="font-label text-label-lg text-on-surface tabular-nums">
                {ouvrage.anneePublication} • {ouvrage.langue}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-sm text-on-neutral-soft">File d&apos;attente</dt>
              <dd className="font-label text-label-lg text-on-surface tabular-nums">
                {ouvrage.nbReservationsActives} réservation(s) active(s)
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Physical Copies */}
      <section className="bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
        <header className="p-gutter-lg border-b border-outline flex items-center justify-between gap-gutter-sm">
          <div>
            <h3 className="font-headline text-headline-sm text-primary">Exemplaires physiques (EXEMPLAIRE)</h3>
            <p className="font-label text-label-md text-on-neutral-soft">
              {ouvrage.exemplaires.length} copie(s) rattachée(s) à cet ouvrage (RG19 à RG22)
            </p>
          </div>
          {role !== 'ADHERENT' && <button
            type="button"
            onClick={onNavigateExemplaires}
            className="inline-flex items-center gap-gutter-xs px-gutter-md h-9 rounded-DEFAULT border border-outline-strong bg-surface text-primary font-label text-label-sm hover:bg-surface-container-low"
          >
            <Plus className="w-4 h-4" aria-hidden="true" /> Ajouter un exemplaire
          </button>}
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Code-barres</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Rayon</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">État physique</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Acquisition</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Statut</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {ouvrage.exemplaires.map((ex) => (
                <tr key={ex.id} className="hover:bg-background">
                  <td className="py-gutter-md px-gutter-md font-label text-label-lg text-on-surface tabular-nums">{ex.codeBarres}</td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-surface">{ex.rayon}</td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft">{ex.etat}</td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft tabular-nums">
                    {ex.dateAcquisition
                      ? new Date(`${ex.dateAcquisition}T00:00:00`).toLocaleDateString('fr-FR')
                      : 'Date inconnue'}
                    {' • '}
                    {typeof ex.prixAcquisition === 'number' && Number.isFinite(ex.prixAcquisition)
                      ? `${ex.prixAcquisition.toFixed(2).replace('.', ',')} €`
                      : 'Prix non renseigné'}
                  </td>
                  <td className="py-gutter-md px-gutter-md">
                    <span
                      className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                        ex.statutExemplaire === 'DISPONIBLE'
                          ? 'bg-success-soft text-on-success-soft'
                          : ex.statutExemplaire === 'EMPRUNTE'
                            ? 'bg-info-soft text-on-info-soft'
                            : ex.statutExemplaire === 'RESERVE'
                              ? 'bg-accent-soft text-on-accent-soft'
                              : 'bg-neutral-soft text-on-neutral-soft'
                      }`}
                    >
                      {ex.statutExemplaire}
                    </span>
                  </td>
                  <td className="py-gutter-md px-gutter-md text-right">
                    {role === 'BIBLIOTHECAIRE' && ex.statutExemplaire === 'DISPONIBLE' && ex.etat !== 'DETERIORE' ? (
                      <button
                        type="button"
                        onClick={() => onBorrowCopy(ex.codeBarres)}
                        className="font-label text-label-sm text-primary hover:underline"
                      >
                        Emprunter
                      </button>
                    ) : ex.dateRetourPrevue ? (
                      <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">
                        Retour le {new Date(ex.dateRetourPrevue).toLocaleDateString('fr-FR')}
                      </span>
                    ) : (
                      <span className="font-label text-label-sm text-on-neutral-soft">Indisponible</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reserve Modal */}
      {reserveModalOpen && (
        <ModalShell title="Réserver cet ouvrage" onClose={() => setReserveModalOpen(false)} size="max-w-md">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary">Réserver cet ouvrage</h2>
              <button type="button" onClick={() => setReserveModalOpen(false)} className="w-9 h-9 rounded-DEFAULT border border-outline flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </header>
            <form className="flex flex-col gap-gutter-md" onSubmit={handleReserve}>
              <p className="font-body text-body-md text-on-neutral-soft">
                Ouvrage : <strong className="text-primary">{ouvrage.titre}</strong>
              </p>
              {role === 'ADHERENT' ? (
                <p className="font-body text-body-md text-on-neutral-soft">La réservation sera associée à votre compte.</p>
              ) : (
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">Adhérent demandeur *</span>
                  <select
                    required
                    value={selectedAdherentId}
                    onChange={(e) => setSelectedAdherentId(e.target.value)}
                    className="h-11 px-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface"
                  >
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
              )}
              <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                <button type="button" onClick={() => setReserveModalOpen(false)} className="px-gutter-md h-10 rounded-md border border-outline-strong font-label text-label-lg">
                  Annuler
                </button>
                <button type="submit" className="px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg">
                  Confirmer la réservation
                </button>
              </div>
            </form>
        </ModalShell>
      )}

      {/* Edit Modal */}
      {editModalOpen && (
        <ModalShell title="Modifier la fiche ouvrage" onClose={() => setEditModalOpen(false)} size="max-w-lg">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary">Modifier la fiche ouvrage</h2>
              <button type="button" onClick={() => setEditModalOpen(false)} className="w-9 h-9 rounded-DEFAULT border border-outline flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </header>
            <form className="flex flex-col gap-gutter-md" onSubmit={handleUpdate}>
              <CoverUploadField file={editCoverFile} currentUrl={ouvrage.couvertureUrl} title={editTitre} onChange={setEditCoverFile} />
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Titre *</span>
                <input type="text" required value={editTitre} onChange={(e) => setEditTitre(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Sous-titre</span>
                <input type="text" value={editSousTitre} onChange={(e) => setEditSousTitre(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Résumé</span>
                <textarea rows={3} value={editResume} onChange={(e) => setEditResume(e.target.value)} className="p-gutter-md rounded-DEFAULT border border-outline-strong" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Durée d’emprunt (1 à 30 jours)</span>
                <input
                  type="number"
                  required
                  min={1}
                  max={30}
                  value={editDureeEmpruntJours}
                  onChange={(e) => setEditDureeEmpruntJours(Math.max(1, Math.min(30, Number(e.target.value))))}
                  className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong"
                />
              </label>
              <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                <button type="button" onClick={() => setEditModalOpen(false)} className="px-gutter-md h-10 rounded-md border border-outline-strong font-label text-label-lg">
                  Annuler
                </button>
                <button type="submit" className="px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg">
                  Enregistrer
                </button>
              </div>
            </form>
        </ModalShell>
      )}
    </>
  )
}
