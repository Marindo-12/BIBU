import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { AlertCircle, BookCheck, BookPlus, CheckCircle2, Download, Search, UserRound } from 'lucide-react'
import { apiGet, apiPatch, apiPost, apiDownloadPdf } from '../api'
import type { Adherent, EmpruntRecord, Exemplaire, Ouvrage, ReservationRecord } from '../types'

interface EmpruntsRetoursPageProps {
  initialCodeBarres?: string
  onRefreshShell: () => void
}

type Mode = 'PRET' | 'RETOUR'
type Filter = 'ALL' | 'EN_COURS' | 'RETARD' | 'RETOURNE'
type LoanSort = 'RECENT' | 'ANCIEN'
type Feedback = { ok: boolean; text: string } | null

const fmtDate = (iso: string, opts?: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString('fr-FR', opts)

const focusCls = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent'
const inputCls = `h-11 px-gutter-md rounded-DEFAULT border border-outline-strong bg-surface font-body text-body-md tabular-nums ${focusCls}`
const primaryBtnCls = `inline-flex items-center justify-center gap-gutter-sm px-gutter-lg h-11 rounded-md font-label text-label-lg disabled:opacity-40 disabled:cursor-not-allowed ${focusCls}`
const thCls = 'py-gutter-sm px-gutter-md font-label text-label-md text-primary'
const tdCls = 'py-gutter-md px-gutter-md font-body text-body-md tabular-nums'

function FeedbackBanner({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null
  const Icon = feedback.ok ? CheckCircle2 : AlertCircle
  return (
    <div
      role={feedback.ok ? 'status' : 'alert'}
      className={`p-gutter-sm rounded-DEFAULT font-label text-label-md flex items-center gap-gutter-sm ${
        feedback.ok ? 'bg-success-soft text-on-success-soft' : 'bg-danger-soft text-on-danger-soft'
      }`}
    >
      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{feedback.text}</span>
    </div>
  )
}

export function EmpruntsRetoursPage({ initialCodeBarres = '', onRefreshShell }: EmpruntsRetoursPageProps) {
  const [mode, setMode] = useState<Mode>('PRET')
  const [adherents, setAdherents] = useState<Adherent[]>([])
  const [emprunts, setEmprunts] = useState<EmpruntRecord[]>([])
  const [selectedAdherentId, setSelectedAdherentId] = useState('')
  const [codeBarres, setCodeBarres] = useState(initialCodeBarres)
  const [returnCode, setReturnCode] = useState('')
  const [filter, setFilter] = useState<Filter>('ALL')
  const [loanSort, setLoanSort] = useState<LoanSort>('RECENT')
  const [search, setSearch] = useState('')
  const [loanFeedback, setLoanFeedback] = useState<Feedback>(null)
  const [returnFeedback, setReturnFeedback] = useState<Feedback>(null)
  const [tableFeedback, setTableFeedback] = useState<Feedback>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [adherentSearch, setAdherentSearch] = useState('')
  const [ouvrageSearch, setOuvrageSearch] = useState('')
  const [selectedOuvrageId, setSelectedOuvrageId] = useState('')
  const [exemplaires, setExemplaires] = useState<Exemplaire[]>([])
  const [reservations, setReservations] = useState<ReservationRecord[]>([])

  const load = useCallback(() => {
    Promise.all([
      apiGet<Adherent[]>('/api/adherents'),
      apiGet<EmpruntRecord[]>('/api/emprunts'),
      apiGet<Ouvrage[]>('/api/ouvrages'),
      apiGet<Exemplaire[]>('/api/exemplaires'),
      apiGet<ReservationRecord[]>('/api/reservations'),
    ])
      .then(([a, e, o, ex, r]) => {
        setLoadError(null)
        setAdherents(a ?? [])
        setEmprunts(e ?? [])
        setOuvrages(o ?? [])
        setExemplaires(ex ?? [])
        setReservations(r ?? [])
        setNowMs(Date.now())
        setSelectedAdherentId((prev) => prev || (a?.[0] ? String(a[0].id) : ''))
      })
      .catch((error: Error) => setLoadError(error.message))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const refresh = () => {
    load()
    onRefreshShell()
  }

  const selectedAdherent = adherents.find((a) => String(a.id) === selectedAdherentId) ?? null
  const reservationsAdherent = reservations.filter((reservation) =>
    reservation.idAdherent === selectedAdherent?.id
    && (reservation.statutReservation === 'DISPONIBLE'
      || reservation.statutReservation === 'EN_ATTENTE'),
  )
  const reservationValide = reservationsAdherent.find((reservation) =>
    reservation.statutReservation === 'DISPONIBLE'
    &&
    reservation.dateExpiration
    && new Date(reservation.dateExpiration).getTime() > Date.now(),
  )
  const reservationExpiree = reservationsAdherent.find((reservation) =>
    reservation.statutReservation === 'DISPONIBLE'
    &&
    reservation.dateExpiration
    && new Date(reservation.dateExpiration).getTime() <= Date.now(),
  )
  const adherentsFiltres = useMemo(() => {
    const q = adherentSearch.trim().toLowerCase()
    return adherents.filter((adherent) =>
      !q || `${adherent.numeroInscription} ${adherent.prenom} ${adherent.nom}`
        .toLowerCase()
        .includes(q),
    )
  }, [adherents, adherentSearch])

  const selectedOuvrage = ouvrages.find((ouvrage) => String(ouvrage.id) === selectedOuvrageId) ?? null
  const attenteSelectionnee = reservationsAdherent.find((reservation) =>
    reservation.statutReservation === 'EN_ATTENTE'
    && reservation.idOuvrage === selectedOuvrage?.id,
  )
  const codeOuvrage = selectedOuvrage
  const reservationSelectionnee = reservations.find((reservation) =>
    reservation.statutReservation === 'DISPONIBLE'
    && reservation.idAdherent === selectedAdherent?.id
    && reservation.idOuvrage === selectedOuvrage?.id
    && reservation.dateExpiration
    && new Date(reservation.dateExpiration).getTime() > Date.now(),
  )
  const exemplairesDisponibles = exemplaires.filter((exemplaire) =>
    exemplaire.idOuvrage === selectedOuvrage?.id
    && (exemplaire.statutExemplaire === 'DISPONIBLE'
      || (exemplaire.statutExemplaire === 'RESERVE'
        && reservationSelectionnee?.codeBarresAttribue?.toUpperCase() === exemplaire.codeBarres.toUpperCase())),
  )
  const ouvragesFiltres = useMemo(() => {
    const q = ouvrageSearch.trim().toLowerCase()
    return ouvrages.filter((ouvrage) =>
      !q || `${ouvrage.titre} ${ouvrage.auteursLabel} ${ouvrage.isbn} ${ouvrage.domaine}`
        .toLowerCase()
        .includes(q),
    )
  }, [ouvrages, ouvrageSearch])
  const dureeEmpruntAffichee = codeOuvrage?.dureeEmpruntJours
    ?? selectedAdherent?.dureeEmpruntJours
    ?? 0

  useEffect(() => {
    if (selectedAdherent && reservationValide) {
      setSelectedOuvrageId(String(reservationValide.idOuvrage))
      setOuvrageSearch(reservationValide.titreOuvrage)
      return
    }
    if (selectedAdherent) {
      setSelectedOuvrageId('')
      setCodeBarres('')
    }
  }, [selectedAdherent, reservationValide])

  useEffect(() => {
    if (!selectedOuvrage) {
      setCodeBarres('')
      return
    }
    const reservedCode = reservationSelectionnee?.codeBarresAttribue?.toUpperCase()
    const reservedCopy = reservedCode
      ? exemplaires.find((exemplaire) => exemplaire.codeBarres.toUpperCase() === reservedCode)
      : null
    const copy = reservedCopy
      ?? exemplairesDisponibles.find((exemplaire) => exemplaire.statutExemplaire === 'DISPONIBLE')
    setCodeBarres(copy?.codeBarres ?? '')
  }, [reservationSelectionnee, selectedOuvrage, exemplairesDisponibles])

  const counts: Record<Filter, number> = {
    ALL: emprunts.length,
    EN_COURS: emprunts.filter((e) => e.statut === 'EN_COURS').length,
    RETARD: emprunts.filter((e) => e.estEnRetard).length,
    RETOURNE: emprunts.filter((e) => e.statut === 'RETOURNE').length,
  }

  const returnCodeTrim = returnCode.trim().toUpperCase()
  const returnPreview = returnCodeTrim
    ? emprunts.find((e) => e.codeBarres.toUpperCase() === returnCodeTrim && e.statut === 'EN_COURS') ?? null
    : null

  const visibleEmprunts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return emprunts.filter((e) => {
      if (filter === 'EN_COURS' && e.statut !== 'EN_COURS') return false
      if (filter === 'RETARD' && !e.estEnRetard) return false
      if (filter === 'RETOURNE' && e.statut !== 'RETOURNE') return false
      return !q || [e.adherentNom, e.titreOuvrage, e.codeBarres, e.codeCertificat].some((v) => v.toLowerCase().includes(q))
    }).sort((a, b) => {
      const delta = new Date(b.dateEmprunt).getTime() - new Date(a.dateEmprunt).getTime()
      return loanSort === 'RECENT' ? delta : -delta
    })
  }, [emprunts, filter, search, loanSort])

  const quotaFull = !!selectedAdherent && selectedAdherent.nbEmpruntsActifs >= selectedAdherent.quotaEmprunt
  let loanBlockReason: string | null = null
  if (!selectedAdherent) {
    loanBlockReason = 'Choisissez un adhérent.'
  } else if (reservationExpiree) {
    loanBlockReason = 'La réservation est expirée : aucun emprunt ne peut être créé.'
  } else if (reservationValide && selectedOuvrage?.id !== reservationValide.idOuvrage) {
    loanBlockReason = 'Cet adhérent a déjà une réservation valide : sélectionnez l’ouvrage réservé.'
  } else if (attenteSelectionnee) {
    loanBlockReason = 'Cet ouvrage est en file d’attente pour cet adhérent : aucun emprunt direct ne peut être enregistré.'
  } else if (!selectedOuvrage) {
    loanBlockReason = 'Choisissez l’ouvrage réservé.'
  } else if (!codeBarres.trim()) {
    loanBlockReason = 'Aucun exemplaire disponible pour cet ouvrage.'
  }

  async function handleLoanSubmit(e: FormEvent) {
    e.preventDefault()
    if (loanBlockReason) return
    setLoanFeedback(null)
    try {
      const res = await apiPost<{ dateRetourPrevue: string }>('/api/emprunts', {
        idAdherent: Number(selectedAdherentId),
        codeBarres,
      })
      if (res) {
        setLoanFeedback({ ok: true, text: `Emprunt enregistré. Retour prévu le ${fmtDate(res.dateRetourPrevue)}.` })
        setCodeBarres('')
        refresh()
      }
    } catch (err) {
      setLoanFeedback({ ok: false, text: (err as Error).message })
    }
  }

  async function handleReturnByCode(e: FormEvent) {
    e.preventDefault()
    if (!returnCodeTrim) return
    setReturnFeedback(null)
    try {
      const res = await apiPost<{ fifoNotifie?: string | null }>('/api/emprunts/retour-code', { codeBarres: returnCode })
      if (res) {
        setReturnFeedback({
          ok: true,
          text: res.fifoNotifie
            ? `Retour enregistré. L’exemplaire est réservé pour ${res.fifoNotifie} (file d’attente).`
            : 'Retour enregistré. L’exemplaire est remis en rayon.',
        })
        setReturnCode('')
        refresh()
      }
    } catch (err) {
      setReturnFeedback({ ok: false, text: (err as Error).message })
    }
  }

  async function handleReturnById(id: number) {
    setTableFeedback(null)
    try {
      const res = await apiPost<{ fifoNotifie?: string | null }>(`/api/emprunts/${id}/retour`)
      if (res) {
        setTableFeedback({
          ok: true,
          text: res.fifoNotifie ? `Retour enregistré. Réservation notifiée à ${res.fifoNotifie}.` : 'Retour enregistré.',
        })
        refresh()
      }
    } catch (err) {
      setTableFeedback({ ok: false, text: (err as Error).message })
    }
  }

  async function handleProlonger(id: number) {
    setTableFeedback(null)
    try {
      const res = await apiPatch<{ dateRetourPrevue: string }>(`/api/emprunts/${id}/prolonger`)
      if (res) {
        setTableFeedback({ ok: true, text: `Emprunt prolongé jusqu’au ${fmtDate(res.dateRetourPrevue)}.` })
        load()
      }
    } catch (err) {
      setTableFeedback({ ok: false, text: (err as Error).message })
    }
  }

  async function handleMarquerPerdu(id: number) {
    const observation = window.prompt(
      'Déclarez l’ouvrage comme perdu. Indiquez l’action effectuée auprès de l’adhérent.',
    )
    if (!observation?.trim()) return
    setTableFeedback(null)
    try {
      await apiPost(`/api/emprunts/${id}/perdu`, { observation: observation.trim() })
      setTableFeedback({ ok: true, text: 'Ouvrage marqué perdu. Le compte de l’adhérent doit être vérifié.' })
      refresh()
    } catch (err) {
      setTableFeedback({ ok: false, text: (err as Error).message })
    }
  }

  const modes = [
    { key: 'PRET' as const, label: 'Prêter', Icon: BookPlus },
    { key: 'RETOUR' as const, label: 'Retourner', Icon: BookCheck },
  ]
  const filters: { key: Filter; label: string }[] = [
    { key: 'ALL', label: 'Tous' },
    { key: 'EN_COURS', label: 'En cours' },
    { key: 'RETARD', label: 'En retard' },
    { key: 'RETOURNE', label: 'Retournés' },
  ]

  return (
    <>
      {loadError && (
        <div role="alert" className="p-gutter-sm px-gutter-md rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md">
          Impossible de charger les emprunts et les adhérents : {loadError}
        </div>
      )}

      {/* 1. Un seul bloc d'action : on choisit Prêter ou Retourner */}
      <section aria-label="Enregistrer un prêt ou un retour" className="bg-surface border border-outline rounded-md shadow-sm">
        <div className="flex gap-gutter-lg px-gutter-lg border-b border-outline">
          {modes.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
              className={`inline-flex items-center gap-gutter-sm py-gutter-md border-b-2 -mb-px font-headline text-headline-sm ${focusCls} ${
                mode === key ? 'border-primary text-primary' : 'border-transparent text-on-neutral-soft'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>

        {mode === 'PRET' ? (
          <form onSubmit={handleLoanSubmit} className="p-gutter-lg flex flex-col gap-gutter-md">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg">
              <section className="rounded-DEFAULT border border-outline p-gutter-md">
                <div className="flex items-center gap-gutter-sm mb-gutter-md">
                  <UserRound className="h-5 w-5 text-primary" />
                  <div>
                    <h3 className="font-label text-label-lg text-primary">1. Choisir l’adhérent</h3>
                    <p className="text-label-sm text-on-neutral-soft">Recherche par nom, prénom ou numéro.</p>
                  </div>
                </div>
                <label className="relative block">
                  <Search className="absolute left-gutter-sm top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" />
                  <input
                    type="search"
                    value={adherentSearch}
                    onChange={(event) => setAdherentSearch(event.target.value)}
                    placeholder="Rechercher un adhérent…"
                    className={`${inputCls} w-full pl-9`}
                  />
                </label>
                <div className="mt-gutter-sm max-h-52 overflow-y-auto rounded-DEFAULT border border-outline divide-y divide-outline">
                  {adherentsFiltres.map((adherent) => (
                    <button
                      type="button"
                      key={adherent.id}
                      onClick={() => {
                        setSelectedAdherentId(String(adherent.id))
                        setSelectedOuvrageId('')
                        setCodeBarres('')
                      }}
                      className={`flex w-full items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm text-left ${selectedAdherentId === String(adherent.id) ? 'bg-accent-soft text-on-accent-soft' : 'hover:bg-surface-container-low'}`}
                    >
                      <span>
                        <span className="block font-label text-label-md">{adherent.prenom} {adherent.nom}</span>
                        <span className="block text-label-sm text-on-neutral-soft">{adherent.numeroInscription}</span>
                      </span>
                      {selectedAdherentId === String(adherent.id) && <CheckCircle2 className="h-4 w-4" />}
                    </button>
                  ))}
                  {adherentsFiltres.length === 0 && <p className="p-gutter-md text-center text-label-sm text-on-neutral-soft">Aucun adhérent trouvé.</p>}
                </div>
                {selectedAdherent && (
                  reservationValide ? (
                    <div className="mt-gutter-sm rounded-DEFAULT border border-success bg-success-soft p-gutter-sm text-on-success-soft">
                      Réservation valide : <strong>{reservationValide.titreOuvrage}</strong>
                      {reservationValide.dateExpiration
                        ? ` · expire le ${new Date(reservationValide.dateExpiration).toLocaleString('fr-FR')}`
                        : ''}
                    </div>
                  ) : reservationExpiree ? (
                    <div className="mt-gutter-sm rounded-DEFAULT border border-danger bg-danger-soft p-gutter-sm text-on-danger-soft">
                      Cette réservation a expiré depuis le {new Date(reservationExpiree.dateExpiration!).toLocaleString('fr-FR')}. Aucun emprunt ne peut être créé avec cette réservation.
                    </div>
                  ) : attenteSelectionnee ? (
                    <div className="mt-gutter-sm rounded-DEFAULT border border-warning bg-warning-soft p-gutter-sm text-on-warning-soft">
                      Cet ouvrage est en attente pour cet adhérent. Aucun emprunt direct ne peut être enregistré tant qu’un exemplaire n’est pas attribué.
                    </div>
                  ) : reservationsAdherent.some((reservation) => reservation.statutReservation === 'EN_ATTENTE') ? (
                    <div className="mt-gutter-sm rounded-DEFAULT border border-outline bg-surface-container-low p-gutter-sm text-on-neutral-soft">
                      Cet adhérent attend un autre ouvrage. Un prêt direct reste possible pour un ouvrage disponible.
                    </div>
                  ) : (
                    <div className="mt-gutter-sm rounded-DEFAULT border border-outline bg-surface-container-low p-gutter-sm text-on-neutral-soft">
                      Aucune réservation active. Il s’agit d’un prêt direct au guichet.
                    </div>
                  )
                )}
              </section>

              <section className="rounded-DEFAULT border border-outline p-gutter-md">
                <div className="flex items-center gap-gutter-sm mb-gutter-md">
                  <BookPlus className="h-5 w-5 text-primary" />
                  <div>
                    <h3 className="font-label text-label-lg text-primary">2. Choisir l’ouvrage</h3>
                    <p className="text-label-sm text-on-neutral-soft">Prêt direct : exemplaires disponibles. Réservation : copie attribuée à l’adhérent.</p>
                  </div>
                </div>
                <label className="relative block">
                  <Search className="absolute left-gutter-sm top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" />
                  <input
                    type="search"
                    value={ouvrageSearch}
                    onChange={(event) => setOuvrageSearch(event.target.value)}
                    placeholder="Titre, auteur, ISBN ou domaine…"
                    className={`${inputCls} w-full pl-9`}
                  />
                </label>
                <div className="mt-gutter-sm max-h-52 overflow-y-auto rounded-DEFAULT border border-outline divide-y divide-outline">
                  {ouvragesFiltres.filter((ouvrage) => ouvrage.disponibles > 0).map((ouvrage) => (
                    <button
                      type="button"
                      key={ouvrage.id}
                      onClick={() => setSelectedOuvrageId(String(ouvrage.id))}
                      className={`flex w-full items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm text-left ${selectedOuvrageId === String(ouvrage.id) ? 'bg-accent-soft text-on-accent-soft' : 'hover:bg-surface-container-low'}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-label text-label-md">{ouvrage.titre}</span>
                        <span className="block truncate text-label-sm text-on-neutral-soft">{ouvrage.auteursLabel || ouvrage.editeur} · {ouvrage.disponibles} disponible(s)</span>
                      </span>
                      {selectedOuvrageId === String(ouvrage.id) && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                    </button>
                  ))}
                  {ouvragesFiltres.filter((ouvrage) => ouvrage.disponibles > 0).length === 0 && <p className="p-gutter-md text-center text-label-sm text-on-neutral-soft">Aucun ouvrage disponible trouvé.</p>}
                </div>
              </section>
            </div>

            {selectedAdherent && selectedOuvrage && codeBarres && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md rounded-DEFAULT border border-accent bg-accent-soft p-gutter-md text-on-accent-soft">
                <div>
                  <span className="block text-label-sm opacity-75">Adhérent</span>
                  <strong className="font-label text-label-md">{selectedAdherent.prenom} {selectedAdherent.nom}</strong>
                </div>
                <div>
                  <span className="block text-label-sm opacity-75">Ouvrage</span>
                  <strong className="block truncate font-label text-label-md">{selectedOuvrage.titre}</strong>
                </div>
                <div>
                  <span className="block text-label-sm opacity-75">Code-barres automatique</span>
                  <strong className="font-mono text-label-lg">{codeBarres}</strong>
                </div>
              </div>
            )}

            {selectedAdherent && (
              <dl className="flex flex-wrap gap-x-gutter-lg gap-y-gutter-sm p-gutter-md rounded-DEFAULT bg-surface-container-low font-label text-label-md tabular-nums">
                {[
                  ['Statut', selectedAdherent.estBloque ? 'Bloqué' : 'Actif', selectedAdherent.estBloque],
                  ['Catégorie', selectedAdherent.categorieNom, false],
                  ['Emprunts actifs', `${selectedAdherent.nbEmpruntsActifs} sur ${selectedAdherent.quotaEmprunt}`, quotaFull],
                  ['Retour prévu', `${new Date(nowMs + dureeEmpruntAffichee * 86400000).toLocaleDateString('fr-FR')} (${dureeEmpruntAffichee} j)`, false],
                ].map(([term, value, alert]) => (
                  <div key={String(term)} className="flex gap-gutter-xs">
                    <dt className="text-on-neutral-soft">{term} :</dt>
                    <dd className={alert ? 'text-danger' : 'text-on-surface'}>{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <FeedbackBanner feedback={loanFeedback} />

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <p className="font-label text-label-md text-on-neutral-soft" aria-live="polite">
                {loanBlockReason ?? 'Tout est prêt.'}
              </p>
              <button type="submit" disabled={!!loanBlockReason} className={`${primaryBtnCls} bg-accent text-on-accent hover:opacity-90`}>
                <BookPlus className="w-4 h-4" aria-hidden="true" /> Valider l’emprunt
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleReturnByCode} className="p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col sm:flex-row sm:items-end gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs flex-1">
                <span className="font-label text-label-md text-on-surface">Code-barres de l’exemplaire rendu</span>
                <input type="text" autoFocus value={returnCode} onChange={(e) => setReturnCode(e.target.value)} placeholder="EX-2023-0412" className={inputCls} />
              </label>
              <button type="submit" disabled={!returnCodeTrim} className={`${primaryBtnCls} bg-primary text-on-primary hover:bg-primary-hover`}>
                <BookCheck className="w-4 h-4" aria-hidden="true" /> Confirmer le retour
              </button>
            </div>

            {returnPreview ? (
              <div className={`p-gutter-md rounded-DEFAULT flex flex-col gap-gutter-xs ${returnPreview.estEnRetard ? 'bg-danger-soft text-on-danger-soft' : 'bg-info-soft text-on-info-soft'}`}>
                <span className="font-label text-label-lg">{returnPreview.titreOuvrage}</span>
                <span className="font-body text-body-md">
                  {returnPreview.adherentNom}, retour prévu le {fmtDate(returnPreview.dateRetourPrevue)}.{' '}
                  {returnPreview.estEnRetard ? `${returnPreview.joursRetard} j de retard.` : 'Dans les délais.'}
                </span>
              </div>
            ) : (
              <p className="font-label text-label-md text-on-neutral-soft" aria-live="polite">
                {returnCodeTrim ? 'Aucun emprunt en cours pour ce code-barres.' : 'Le retard et les réservations sont gérés automatiquement.'}
              </p>
            )}

            <FeedbackBanner feedback={returnFeedback} />
          </form>
        )}
      </section>

      {/* 2. Registre : filtres, recherche, liste */}
      <section className="bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
        <header className="p-gutter-lg border-b border-outline flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-primary">Registre des emprunts</h2>
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div role="group" aria-label="Filtrer par statut" className="flex flex-wrap gap-gutter-xs">
              {filters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={`h-9 px-gutter-md rounded-full border font-label text-label-md tabular-nums ${focusCls} ${
                    filter === f.key ? 'bg-primary text-on-primary border-primary' : 'bg-surface border-outline-strong text-on-surface'
                  }`}
                >
                  {f.label} ({counts[f.key]})
                </button>
              ))}
            </div>
            <label className="relative w-full sm:w-72">
              <span className="sr-only">Rechercher un emprunt</span>
              <Search className="w-4 h-4 absolute left-gutter-sm top-1/2 -translate-y-1/2 text-on-neutral-soft" aria-hidden="true" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Adhérent, titre ou code-barres" className={`${inputCls} w-full pl-9`} />
            </label>
            <label className="flex items-center gap-gutter-xs text-label-sm text-on-neutral-soft">
              <span>Tri</span>
              <select
                value={loanSort}
                onChange={(event) => setLoanSort(event.target.value as LoanSort)}
                aria-label="Trier les emprunts"
                className={`${inputCls} w-full sm:w-44`}
              >
                <option value="RECENT">Plus récents</option>
                <option value="ANCIEN">Plus anciens</option>
              </select>
            </label>
          </div>
          <FeedbackBanner feedback={tableFeedback} />
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                {['Adhérent', 'Ouvrage', 'Certificat', 'Emprunté le', 'Retour prévu', 'Renouvel.', 'Statut'].map((h) => (
                  <th key={h} scope="col" className={thCls}>{h}</th>
                ))}
                <th scope="col" className={`${thCls} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {visibleEmprunts.length === 0 && (
                <tr>
                  <td colSpan={8} className={`${tdCls} text-center text-on-neutral-soft`}>Aucun emprunt ne correspond à votre sélection.</td>
                </tr>
              )}
              {visibleEmprunts.map((e) => {
                const returned = e.statut === 'RETOURNE'
                const lost = e.statut === 'PERDU'
                const maxed = e.nombreRenouvellements >= e.maxRenouvellements
                const tone = returned
                  ? 'bg-success-soft text-on-success-soft'
                  : lost
                    ? 'bg-danger-soft text-on-danger-soft'
                    : e.estEnRetard
                      ? 'bg-danger-soft text-on-danger-soft'
                      : 'bg-info-soft text-on-info-soft'
                return (
                  <tr key={e.id} className="hover:bg-background">
                    <td className={`${tdCls} text-on-surface`}>{e.adherentNom}</td>
                    <td className={tdCls}>
                      <span className="block text-on-surface">{e.titreOuvrage}</span>
                      <span className="block font-label text-label-sm text-on-neutral-soft">{e.codeBarres}</span>
                    </td>
                    <td className={`${tdCls} font-mono text-label-sm font-bold text-primary`}>{e.codeCertificat}</td>
                    <td className={`${tdCls} text-on-neutral-soft`}>{fmtDate(e.dateEmprunt)}</td>
                    <td className={`${tdCls} ${e.estEnRetard ? 'text-danger' : 'text-on-surface'}`}>{fmtDate(e.dateRetourPrevue)}</td>
                    <td className={`${tdCls} text-on-neutral-soft`}>{e.nombreRenouvellements} / {e.maxRenouvellements}</td>
                    <td className={tdCls}>
                      <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${tone}`}>
                        {returned
                          ? 'Retourné'
                          : lost
                            ? 'Marqué perdu'
                            : e.estEnRetard
                              ? `En retard (${e.joursRetard} j)`
                              : e.joursAvantRetour <= 5
                                ? `À rendre dans ${e.joursAvantRetour} j`
                                : 'En cours'}
                      </span>
                    </td>
                    <td className={`${tdCls} text-right`}>
                      <button
                        type="button"
                        onClick={() => void apiDownloadPdf(
                          `/api/emprunts/${e.id}/certificat?copie=BIBLIOTHECAIRE`,
                          `emprunt-${e.codeCertificat}-bibliothecaire.pdf`,
                        )}
                        className="mr-gutter-xs inline-flex h-8 items-center gap-gutter-xs rounded-DEFAULT border border-outline-strong px-gutter-sm font-label text-label-sm text-primary"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </button>
                      {returned ? (
                        <span className="font-label text-label-sm text-on-neutral-soft">
                          Rendu le {e.dateRetourEffective ? fmtDate(e.dateRetourEffective, { day: '2-digit', month: '2-digit' }) : '—'}
                        </span>
                      ) : lost ? (
                        <span className="font-label text-label-sm text-danger">Dossier perdu</span>
                      ) : (
                        <div className="inline-flex gap-gutter-xs">
                          {!e.estEnRetard && (
                            <button
                              type="button"
                              disabled={maxed}
                              title={maxed ? 'Nombre maximal de renouvellements atteint' : undefined}
                              onClick={() => handleProlonger(e.id)}
                              className={`px-gutter-sm h-8 rounded-DEFAULT border border-outline-strong bg-surface text-primary font-label text-label-sm disabled:opacity-40 disabled:cursor-not-allowed ${focusCls}`}
                            >
                              Prolonger
                            </button>
                          )}
                          <button type="button" onClick={() => handleReturnById(e.id)} className={`px-gutter-sm h-8 rounded-DEFAULT bg-accent text-on-accent font-label text-label-sm ${focusCls}`}>
                            Retourner
                          </button>
                          {e.estEnRetard && (
                            <button type="button" onClick={() => handleMarquerPerdu(e.id)} className={`px-gutter-sm h-8 rounded-DEFAULT border border-danger text-danger font-label text-label-sm ${focusCls}`}>
                              Marquer perdu
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}