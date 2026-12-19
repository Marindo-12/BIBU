import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { AlertCircle, BookCheck, BookPlus, CheckCircle2, Search } from 'lucide-react'
import { apiGet, apiPatch, apiPost } from '../api'
import type { Adherent, EmpruntRecord } from '../types'

interface EmpruntsRetoursPageProps {
  initialCodeBarres?: string
  onRefreshShell: () => void
}

type Filter = 'ALL' | 'EN_COURS' | 'RETARD' | 'RETOURNE'
type Feedback = { ok: boolean; text: string } | null

const fmtDate = (iso: string, opts?: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString('fr-FR', opts)

function FeedbackBanner({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null
  return (
    <div
      role={feedback.ok ? 'status' : 'alert'}
      className={`p-gutter-sm rounded-DEFAULT font-label text-label-md flex items-center gap-gutter-sm ${
        feedback.ok ? 'bg-success-soft text-on-success-soft' : 'bg-danger-soft text-on-danger-soft'
      }`}
    >
      {feedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
      <span>{feedback.text}</span>
    </div>
  )
}

function PanelHeader({ icon, tone, title, hint }: { icon: ReactNode; tone: string; title: string; hint: string }) {
  return (
    <header className="flex items-center gap-gutter-sm border-b border-outline pb-gutter-sm">
      <span className={`w-9 h-9 rounded-DEFAULT flex items-center justify-center ${tone}`}>{icon}</span>
      <div>
        <h2 className="font-headline text-headline-sm text-primary">{title}</h2>
        <p className="font-label text-label-md text-on-neutral-soft">{hint}</p>
      </div>
    </header>
  )
}

export function EmpruntsRetoursPage({ initialCodeBarres = '', onRefreshShell }: EmpruntsRetoursPageProps) {
  const [adherents, setAdherents] = useState<Adherent[]>([])
  const [emprunts, setEmprunts] = useState<EmpruntRecord[]>([])
  const [selectedAdherentId, setSelectedAdherentId] = useState('')
  const [codeBarres, setCodeBarres] = useState(initialCodeBarres)
  const [returnCode, setReturnCode] = useState('')
  const [filter, setFilter] = useState<Filter>('ALL')
  const [search, setSearch] = useState('')
  const [loanFeedback, setLoanFeedback] = useState<Feedback>(null)
  const [returnFeedback, setReturnFeedback] = useState<Feedback>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  // Chargement unique : ne dépend plus de la saisie (évite un rechargement à chaque frappe).
  const load = useCallback(() => {
    Promise.all([apiGet<Adherent[]>('/api/adherents'), apiGet<EmpruntRecord[]>('/api/emprunts')])
      .then(([a, e]) => {
        setLoadError(null)
        setAdherents(a ?? [])
        setEmprunts(e ?? [])
        setNowMs(Date.now())
        setSelectedAdherentId((prev) => prev || (a?.[0] ? String(a[0].id) : ''))
      })
      .catch((error: Error) => setLoadError(error.message))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const selectedAdherent = useMemo(
    () => adherents.find((a) => String(a.id) === selectedAdherentId) ?? null,
    [adherents, selectedAdherentId],
  )

  const counts = useMemo(
    () => ({
      ALL: emprunts.length,
      EN_COURS: emprunts.filter((e) => e.statut === 'EN_COURS').length,
      RETARD: emprunts.filter((e) => e.estEnRetard).length,
      RETOURNE: emprunts.filter((e) => e.statut === 'RETOURNE').length,
    }),
    [emprunts],
  )

  const returnCodeTrim = returnCode.trim().toUpperCase()
  const returnLoanPreview = useMemo(
    () =>
      returnCodeTrim
        ? emprunts.find((e) => e.codeBarres.toUpperCase() === returnCodeTrim && e.statut === 'EN_COURS') ?? null
        : null,
    [emprunts, returnCodeTrim],
  )

  const visibleEmprunts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return emprunts.filter((e) => {
      if (filter === 'EN_COURS' && e.statut !== 'EN_COURS') return false
      if (filter === 'RETARD' && !e.estEnRetard) return false
      if (filter === 'RETOURNE' && e.statut !== 'RETOURNE') return false
      if (!q) return true
      return [e.adherentNom, e.titreOuvrage, e.codeBarres].some((v) => v.toLowerCase().includes(q))
    })
  }, [emprunts, filter, search])

  // Règles d'affichage du bouton « Valider »
  const quotaFull = !!selectedAdherent && selectedAdherent.nbEmpruntsActifs >= selectedAdherent.quotaEmprunt
  const loanBlockReason = !selectedAdherent
    ? 'Choisissez un adhérent.'
    : selectedAdherent.estBloque
      ? 'Cet adhérent est bloqué : il ne peut pas emprunter.'
      : quotaFull
        ? 'Le quota d’emprunts de cet adhérent est atteint.'
        : !codeBarres.trim()
          ? 'Scannez ou saisissez le code-barres de l’exemplaire.'
          : null

  const quotaPct = selectedAdherent
    ? Math.min(100, Math.round((selectedAdherent.nbEmpruntsActifs / Math.max(1, selectedAdherent.quotaEmprunt)) * 100))
    : 0
  const expectedReturnDate = selectedAdherent
    ? new Date(nowMs + selectedAdherent.dureeEmpruntJours * 86400000).toLocaleDateString('fr-FR')
    : '—'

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
        load()
        onRefreshShell()
      }
    } catch (err) {
      setLoanFeedback({ ok: false, text: (err as Error).message })
    }
  }

  async function handleReturnByCode(e?: FormEvent) {
    e?.preventDefault()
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
        load()
        onRefreshShell()
      }
    } catch (err) {
      setReturnFeedback({ ok: false, text: (err as Error).message })
    }
  }

  async function handleReturnById(id: number) {
    setReturnFeedback(null)
    try {
      const res = await apiPost<{ fifoNotifie?: string | null }>(`/api/emprunts/${id}/retour`)
      if (res) {
        setReturnFeedback({
          ok: true,
          text: res.fifoNotifie
            ? `Retour enregistré. Réservation notifiée à ${res.fifoNotifie}.`
            : 'Retour enregistré.',
        })
        load()
        onRefreshShell()
      }
    } catch (err) {
      setReturnFeedback({ ok: false, text: (err as Error).message })
    }
  }

  async function handleProlonger(id: number) {
    setLoanFeedback(null)
    try {
      const res = await apiPatch<{ dateRetourPrevue: string }>(`/api/emprunts/${id}/prolonger`)
      if (res) {
        setLoanFeedback({ ok: true, text: `Emprunt prolongé jusqu’au ${fmtDate(res.dateRetourPrevue)}.` })
        load()
      }
    } catch (err) {
      setLoanFeedback({ ok: false, text: (err as Error).message })
    }
  }

  const stats: { key: Filter; label: string; tone: string }[] = [
    { key: 'ALL', label: 'Tous les emprunts', tone: 'text-primary' },
    { key: 'EN_COURS', label: 'En cours', tone: 'text-primary' },
    { key: 'RETARD', label: 'En retard', tone: 'text-danger' },
    { key: 'RETOURNE', label: 'Retournés', tone: 'text-primary' },
  ]

  const inputCls =
    'h-11 px-gutter-md rounded-DEFAULT border border-outline-strong bg-surface font-body text-body-md tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent'

  return (
    <>
      {loadError && (
        <div role="alert" className="p-gutter-sm px-gutter-md rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md">
          Impossible de charger les emprunts et les adhérents : {loadError}
        </div>
      )}

      {/* 1. Vue d'ensemble : 4 chiffres, cliquables pour filtrer le registre */}
      <section aria-label="Vue d’ensemble" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {stats.map((s) => {
          const active = filter === s.key
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(s.key)}
              className={`text-left rounded-md border p-gutter-md bg-surface flex flex-col gap-gutter-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                active ? 'border-primary shadow-sm' : 'border-outline'
              }`}
            >
              <span className="font-label text-label-md text-on-neutral-soft">{s.label}</span>
              <span className={`font-headline text-headline-md tabular-nums ${s.key === 'RETARD' && counts.RETARD === 0 ? 'text-on-surface' : s.tone}`}>
                {counts[s.key]}
              </span>
            </button>
          )
        })}
      </section>

      {/* 2. Actions : prêter à gauche, retourner à droite */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <article className="lg:col-span-7 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <PanelHeader
            icon={<BookPlus className="w-4 h-4" />}
            tone="bg-accent-soft text-on-accent-soft"
            title="Prêter un exemplaire"
            hint="Choisissez l’adhérent, scannez le code-barres, validez."
          />

          <form onSubmit={handleLoanSubmit} className="flex flex-col gap-gutter-md">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Adhérent</span>
                <select
                  required
                  value={selectedAdherentId}
                  onChange={(e) => setSelectedAdherentId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">Choisir un adhérent</option>
                  {adherents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.numeroInscription} — {a.prenom} {a.nom}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Code-barres de l’exemplaire</span>
                <input
                  type="text"
                  required
                  value={codeBarres}
                  onChange={(e) => setCodeBarres(e.target.value)}
                  placeholder="EX-2022-0401"
                  className={inputCls}
                />
              </label>
            </div>

            {selectedAdherent && (
              <div className="bg-surface-container-low border border-outline rounded-DEFAULT p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                        selectedAdherent.estBloque ? 'bg-danger-soft text-on-danger-soft' : 'bg-success-soft text-on-success-soft'
                      }`}
                    >
                      {selectedAdherent.estBloque ? 'Bloqué' : 'Actif'}
                    </span>
                    <span className="font-label text-label-md text-on-surface">{selectedAdherent.categorieNom}</span>
                  </div>
                  <span className="font-label text-label-md text-primary tabular-nums">
                    Retour prévu le <strong>{expectedReturnDate}</strong> ({selectedAdherent.dureeEmpruntJours} j)
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex justify-between font-label text-label-md text-on-neutral-soft tabular-nums">
                    <span>Emprunts actifs</span>
                    <span>
                      {selectedAdherent.nbEmpruntsActifs} / {selectedAdherent.quotaEmprunt}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={selectedAdherent.quotaEmprunt}
                    aria-valuenow={selectedAdherent.nbEmpruntsActifs}
                    aria-label="Quota d’emprunts"
                    className="h-2 rounded-full bg-outline overflow-hidden"
                  >
                    <div className={`h-full ${quotaFull ? 'bg-danger' : 'bg-accent'}`} style={{ width: `${quotaPct}%` }} />
                  </div>
                </div>
              </div>
            )}

            <FeedbackBanner feedback={loanFeedback} />

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <p className="font-label text-label-md text-on-neutral-soft" aria-live="polite">
                {loanBlockReason ?? 'Tout est prêt.'}
              </p>
              <button
                type="submit"
                disabled={!!loanBlockReason}
                className="inline-flex items-center gap-gutter-sm px-gutter-lg h-11 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <BookPlus className="w-4 h-4" aria-hidden="true" /> Valider l’emprunt
              </button>
            </div>
          </form>
        </article>

        <article className="lg:col-span-5 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <PanelHeader
            icon={<BookCheck className="w-4 h-4" />}
            tone="bg-info-soft text-on-info-soft"
            title="Retourner un exemplaire"
            hint="Scannez le code-barres : le retard et les réservations sont gérés automatiquement."
          />

          <form onSubmit={handleReturnByCode} className="flex flex-col gap-gutter-md flex-1 justify-between">
            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Code-barres de retour</span>
                <input
                  type="text"
                  value={returnCode}
                  onChange={(e) => setReturnCode(e.target.value)}
                  placeholder="EX-2023-0412"
                  className={inputCls}
                />
              </label>

              {returnLoanPreview && (
                <div
                  className={`p-gutter-md rounded-DEFAULT flex flex-col gap-gutter-xs ${
                    returnLoanPreview.estEnRetard ? 'bg-danger-soft text-on-danger-soft' : 'bg-info-soft text-on-info-soft'
                  }`}
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-lg">{returnLoanPreview.titreOuvrage}</span>
                    <span className="font-label text-label-sm tabular-nums shrink-0">
                      {returnLoanPreview.estEnRetard ? `${returnLoanPreview.joursRetard} j de retard` : 'Dans les délais'}
                    </span>
                  </div>
                  <span className="font-body text-body-md">
                    {returnLoanPreview.adherentNom}, retour prévu le {fmtDate(returnLoanPreview.dateRetourPrevue)}
                  </span>
                </div>
              )}

              {returnCodeTrim && !returnLoanPreview && (
                <p className="font-label text-label-md text-on-neutral-soft">
                  Aucun emprunt en cours pour ce code-barres.
                </p>
              )}

              <FeedbackBanner feedback={returnFeedback} />
            </div>

            <button
              type="submit"
              disabled={!returnCodeTrim}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md h-11 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <BookCheck className="w-4 h-4" aria-hidden="true" /> Confirmer le retour
            </button>
          </form>
        </article>
      </section>

      {/* 3. Registre : recherche + liste filtrée par les cartes du haut */}
      <section className="bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
        <header className="p-gutter-lg border-b border-outline flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-primary">Registre des emprunts</h2>
            <p className="font-label text-label-md text-on-neutral-soft">
              {visibleEmprunts.length} résultat{visibleEmprunts.length > 1 ? 's' : ''}
              {counts.RETARD > 0 && filter !== 'RETARD' && (
                <>
                  {' '}
                  •{' '}
                  <button type="button" onClick={() => setFilter('RETARD')} className="text-danger underline">
                    {counts.RETARD} en retard
                  </button>
                </>
              )}
            </p>
          </div>
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Rechercher un emprunt</span>
            <Search className="w-4 h-4 absolute left-gutter-sm top-1/2 -translate-y-1/2 text-on-neutral-soft" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Adhérent, titre ou code-barres"
              className={`${inputCls} w-full pl-9`}
            />
          </label>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                {['Adhérent', 'Ouvrage', 'Emprunté le', 'Retour prévu', 'Renouvel.', 'Statut'].map((h) => (
                  <th key={h} scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">
                    {h}
                  </th>
                ))}
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {visibleEmprunts.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-gutter-lg px-gutter-md text-center font-body text-body-md text-on-neutral-soft">
                    Aucun emprunt ne correspond à votre sélection.
                  </td>
                </tr>
              )}
              {visibleEmprunts.map((e) => {
                const returned = e.statut === 'RETOURNE'
                const maxed = e.nombreRenouvellements >= e.maxRenouvellements
                return (
                  <tr key={e.id} className={`hover:bg-background border-l-4 ${e.estEnRetard ? 'border-danger' : 'border-transparent'}`}>
                    <td className="py-gutter-md px-gutter-md font-label text-label-lg text-on-surface">{e.adherentNom}</td>
                    <td className="py-gutter-md px-gutter-md">
                      <div className="flex flex-col">
                        <span className="font-body text-body-md text-on-surface">{e.titreOuvrage}</span>
                        <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">{e.codeBarres}</span>
                      </div>
                    </td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft tabular-nums">
                      {fmtDate(e.dateEmprunt)}
                    </td>
                    <td className={`py-gutter-md px-gutter-md font-body text-body-md tabular-nums ${e.estEnRetard ? 'text-danger' : 'text-on-surface'}`}>
                      {fmtDate(e.dateRetourPrevue)}
                    </td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft tabular-nums">
                      {e.nombreRenouvellements} / {e.maxRenouvellements}
                    </td>
                    <td className="py-gutter-md px-gutter-md">
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${
                          returned
                            ? 'bg-success-soft text-on-success-soft'
                            : e.estEnRetard
                              ? 'bg-danger-soft text-on-danger-soft'
                              : 'bg-info-soft text-on-info-soft'
                        }`}
                      >
                        {returned ? 'Retourné' : e.estEnRetard ? `En retard (${e.joursRetard} j)` : 'En cours'}
                      </span>
                    </td>
                    <td className="py-gutter-md px-gutter-md text-right">
                      {returned ? (
                        <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">
                          Rendu le {e.dateRetourEffective ? fmtDate(e.dateRetourEffective, { day: '2-digit', month: '2-digit' }) : '—'}
                        </span>
                      ) : (
                        <div className="inline-flex items-center gap-gutter-xs">
                          {!e.estEnRetard && (
                            <button
                              type="button"
                              disabled={maxed}
                              title={maxed ? 'Nombre maximal de renouvellements atteint' : undefined}
                              onClick={() => handleProlonger(e.id)}
                              className="px-gutter-sm h-8 rounded-DEFAULT border border-outline-strong bg-surface text-primary font-label text-label-sm disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Prolonger
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleReturnById(e.id)}
                            className="px-gutter-sm h-8 rounded-DEFAULT bg-accent text-on-accent font-label text-label-sm"
                          >
                            Retourner
                          </button>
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