import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { AlertCircle, BookCheck, BookPlus, Check, CheckCircle2 } from 'lucide-react'
import { apiGet, apiPatch, apiPost } from '../api'
import type { Adherent, EmpruntRecord } from '../types'

interface EmpruntsRetoursPageProps {
  initialCodeBarres?: string
  onRefreshShell: () => void
}

export function EmpruntsRetoursPage({ initialCodeBarres = '', onRefreshShell }: EmpruntsRetoursPageProps) {
  const [adherents, setAdherents] = useState<Adherent[]>([])
  const [emprunts, setEmprunts] = useState<EmpruntRecord[]>([])
  const [selectedAdherentId, setSelectedAdherentId] = useState('')
  const [codeBarres, setCodeBarres] = useState(initialCodeBarres)
  const [returnCode, setReturnCode] = useState('')
  const [filterTab, setFilterTab] = useState<'ALL' | 'EN_COURS' | 'RETARD' | 'RETOURNE'>('ALL')
  const [loanFeedback, setLoanFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [returnFeedback, setReturnFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const load = useCallback(() => {
    Promise.all([apiGet<Adherent[]>('/api/adherents'), apiGet<EmpruntRecord[]>('/api/emprunts')])
      .then(([a, e]) => {
        setLoadError(null)
        setAdherents(a ?? [])
        setEmprunts(e ?? [])
        setNowMs(Date.now())
        if (!selectedAdherentId) {
          if (a?.[0]) setSelectedAdherentId(String(a[0].id))
        }
        const firstOverdue = e?.find((l) => l.estEnRetard)
        if (firstOverdue && !returnCode) setReturnCode(firstOverdue.codeBarres)
      })
      .catch((error: Error) => setLoadError(error.message))
  }, [selectedAdherentId, returnCode])

  useEffect(load, [load])

  const selectedAdherent = useMemo(
    () => adherents.find((a) => String(a.id) === selectedAdherentId) ?? null,
    [adherents, selectedAdherentId],
  )

  const returnLoanPreview = useMemo(() => {
    const c = returnCode.trim().toUpperCase()
    if (!c) return null
    return emprunts.find((e) => e.codeBarres.toUpperCase() === c && e.statut === 'EN_COURS') ?? null
  }, [emprunts, returnCode])

  const filteredEmprunts = useMemo(() => {
    if (filterTab === 'EN_COURS') return emprunts.filter((e) => e.statut === 'EN_COURS')
    if (filterTab === 'RETARD') return emprunts.filter((e) => e.estEnRetard)
    if (filterTab === 'RETOURNE') return emprunts.filter((e) => e.statut === 'RETOURNE')
    return emprunts
  }, [emprunts, filterTab])

  async function handleLoanSubmit(e: FormEvent) {
    e.preventDefault()
    setLoanFeedback(null)
    try {
      const res = await apiPost<{ dateRetourPrevue: string }>('/api/emprunts', {
        idAdherent: Number(selectedAdherentId),
        codeBarres,
      })
      if (res) {
        const dateStr = new Date(res.dateRetourPrevue).toLocaleDateString('fr-FR')
        setLoanFeedback({ ok: true, text: `L'emprunt a été enregistré. Date de retour prévue : ${dateStr}.` })
        setCodeBarres('')
        load()
        onRefreshShell()
      }
    } catch (err) {
      setLoanFeedback({ ok: false, text: (err as Error).message })
    }
  }

  async function handleReturnByCode() {
    setReturnFeedback(null)
    try {
      const res = await apiPost<{ fifoNotifie?: string | null }>('/api/emprunts/retour-code', { codeBarres: returnCode })
      if (res) {
        setReturnFeedback({
          ok: true,
          text: res.fifoNotifie
            ? `Retour enregistré. Exemplaire réservé automatiquement pour ${res.fifoNotifie} (file FIFO).`
            : 'Retour effectif enregistré. Exemplaire remis en rayon.',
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
            ? `Retour enregistré. Réservation FIFO notifiée (${res.fifoNotifie}).`
            : 'Retour effectif enregistré.',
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
        setLoanFeedback({
          ok: true,
          text: `Emprunt prolongé jusqu'au ${new Date(res.dateRetourPrevue).toLocaleDateString('fr-FR')}.`,
        })
        load()
      }
    } catch (err) {
      setLoanFeedback({ ok: false, text: (err as Error).message })
    }
  }

  const overdueCount = emprunts.filter((e) => e.estEnRetard).length
  const expectedReturnDate = selectedAdherent
    ? new Date(nowMs + selectedAdherent.dureeEmpruntJours * 86400000).toLocaleDateString('fr-FR')
    : '—'

  return (
    <>
      {loadError && (
        <div className="p-gutter-sm px-gutter-md rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md" role="alert">
          Impossible de charger les emprunts et adhérents : {loadError}
        </div>
      )}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* New Loan Panel */}
        <article className="lg:col-span-7 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-9 h-9 rounded-DEFAULT bg-accent-soft text-on-accent-soft flex items-center justify-center">
                <BookPlus className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-headline text-headline-sm text-primary">Enregistrer un nouvel emprunt</h2>
                <p className="font-label text-label-md text-on-neutral-soft">
                  Contrôle automatique du statut actif (RG10) et du quota (RG29)
                </p>
              </div>
            </div>
          </header>

          <form onSubmit={handleLoanSubmit} className="flex flex-col gap-gutter-md">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Adhérent (N° inscription ou nom)</span>
                <select
                  required
                  value={selectedAdherentId}
                  onChange={(e) => setSelectedAdherentId(e.target.value)}
                  className="h-11 px-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface font-body text-body-md"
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
                <span className="font-label text-label-md text-on-surface">Code-barres exemplaire</span>
                <input
                  type="text"
                  required
                  value={codeBarres}
                  onChange={(e) => setCodeBarres(e.target.value)}
                  placeholder="EX-2022-0401"
                  className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong font-body text-body-md tabular-nums"
                />
              </label>
            </div>

            {selectedAdherent && (
              <div className="bg-surface-container-low border border-outline rounded-DEFAULT p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <span
                    className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                      selectedAdherent.estBloque
                        ? 'bg-danger-soft text-on-danger-soft'
                        : 'bg-success-soft text-on-success-soft'
                    }`}
                  >
                    {selectedAdherent.estBloque ? 'Adhérent bloqué' : 'Adhérent actif'}
                  </span>
                  <span className="font-label text-label-md text-on-surface">
                    Profil : <strong>{selectedAdherent.categorieNom}</strong>
                  </span>
                  <span className="font-label text-label-md text-on-neutral-soft tabular-nums">
                    Quota : {selectedAdherent.nbEmpruntsActifs} / {selectedAdherent.quotaEmprunt} emprunts actifs
                  </span>
                </div>
                <span className="font-label text-label-md text-primary tabular-nums">
                  Retour prévu : <strong>{expectedReturnDate}</strong> ({selectedAdherent.dureeEmpruntJours} jours)
                </span>
              </div>
            )}

            {loanFeedback && (
              <div
                className={`p-gutter-sm rounded-DEFAULT font-label text-label-md flex items-center gap-gutter-sm ${
                  loanFeedback.ok ? 'bg-success-soft text-on-success-soft' : 'bg-danger-soft text-on-danger-soft'
                }`}
              >
                {loanFeedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{loanFeedback.text}</span>
              </div>
            )}

            <div className="flex items-center justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-gutter-sm px-gutter-lg h-11 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90"
              >
                <Check className="w-4 h-4" aria-hidden="true" /> Valider l&apos;emprunt
              </button>
            </div>
          </form>
        </article>

        {/* Quick Return Panel */}
        <article className="lg:col-span-5 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <header className="flex items-center gap-gutter-sm border-b border-outline pb-gutter-sm">
              <span className="w-9 h-9 rounded-DEFAULT bg-info-soft text-on-info-soft flex items-center justify-center">
                <BookCheck className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-headline text-headline-sm text-primary">Retourner un exemplaire</h2>
                <p className="font-label text-label-md text-on-neutral-soft">Calcul du retard (RG48) &amp; déclenchement FIFO (RG35)</p>
              </div>
            </header>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">Scanner le code-barres de retour</span>
              <input
                type="text"
                value={returnCode}
                onChange={(e) => setReturnCode(e.target.value)}
                placeholder="EX-2023-0412"
                className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong font-body text-body-md tabular-nums"
              />
            </label>

            {returnLoanPreview && (
              <div
                className={`p-gutter-md rounded-DEFAULT flex flex-col gap-gutter-xs ${
                  returnLoanPreview.estEnRetard ? 'bg-danger-soft text-on-danger-soft' : 'bg-info-soft text-on-info-soft'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-lg">{returnLoanPreview.titreOuvrage}</span>
                  <span className="font-label text-label-sm tabular-nums">
                    {returnLoanPreview.estEnRetard ? `${returnLoanPreview.joursRetard} jours de retard` : 'Dans les délais'}
                  </span>
                </div>
                <span className="font-body text-body-md">
                  Emprunteur : {returnLoanPreview.adherentNom} • Prévu le{' '}
                  {new Date(returnLoanPreview.dateRetourPrevue).toLocaleDateString('fr-FR')}
                </span>
              </div>
            )}

            {returnFeedback && (
              <div
                className={`p-gutter-sm rounded-DEFAULT font-label text-label-md flex items-center gap-gutter-sm ${
                  returnFeedback.ok ? 'bg-success-soft text-on-success-soft' : 'bg-danger-soft text-on-danger-soft'
                }`}
              >
                {returnFeedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{returnFeedback.text}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!returnCode.trim()}
            onClick={handleReturnByCode}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md h-11 rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover"
          >
            <BookCheck className="w-4 h-4" aria-hidden="true" /> Confirmer le retour effectif
          </button>
        </article>
      </section>

      {/* Active & Overdue Loans Table */}
      <section className="bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
        <header className="p-gutter-lg border-b border-outline flex flex-wrap items-center justify-between gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-primary">Registre des emprunts (EMPRUNTER)</h2>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => setFilterTab('ALL')}
              className={`px-gutter-sm h-9 rounded-DEFAULT font-label text-label-sm ${
                filterTab === 'ALL' ? 'bg-primary text-on-primary' : 'border border-outline bg-surface text-on-surface'
              }`}
            >
              Tous ({emprunts.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('EN_COURS')}
              className={`px-gutter-sm h-9 rounded-DEFAULT font-label text-label-sm ${
                filterTab === 'EN_COURS' ? 'bg-primary text-on-primary' : 'border border-outline bg-surface text-on-surface'
              }`}
            >
              En cours
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('RETARD')}
              className={`px-gutter-sm h-9 rounded-DEFAULT font-label text-label-sm ${
                filterTab === 'RETARD' ? 'bg-danger text-on-danger' : 'border border-outline bg-surface text-danger'
              }`}
            >
              En retard ({overdueCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('RETOURNE')}
              className={`px-gutter-sm h-9 rounded-DEFAULT font-label text-label-sm ${
                filterTab === 'RETOURNE' ? 'bg-primary text-on-primary' : 'border border-outline bg-surface text-on-surface'
              }`}
            >
              Retournés
            </button>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Adhérent</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Exemplaire &amp; Ouvrage</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Date emprunt</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Retour prévu</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Renouvellements</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Statut</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {filteredEmprunts.map((e) => (
                <tr key={e.id} className="hover:bg-background">
                  <td className="py-gutter-md px-gutter-md font-label text-label-lg text-on-surface">{e.adherentNom}</td>
                  <td className="py-gutter-md px-gutter-md">
                    <div className="flex flex-col">
                      <span className="font-body text-body-md text-on-surface">{e.titreOuvrage}</span>
                      <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">{e.codeBarres}</span>
                    </div>
                  </td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft tabular-nums">
                    {new Date(e.dateEmprunt).toLocaleDateString('fr-FR')}
                  </td>
                  <td
                    className={`py-gutter-md px-gutter-md font-body text-body-md tabular-nums ${
                      e.estEnRetard ? 'text-danger' : 'text-on-surface'
                    }`}
                  >
                    {new Date(e.dateRetourPrevue).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft tabular-nums">
                    {e.nombreRenouvellements} / {e.maxRenouvellements}
                  </td>
                  <td className="py-gutter-md px-gutter-md">
                    {e.statut === 'RETOURNE' ? (
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-soft text-on-success-soft font-label text-label-sm">
                        Retourné
                      </span>
                    ) : e.estEnRetard ? (
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-danger-soft text-on-danger-soft font-label text-label-sm">
                        En retard ({e.joursRetard} j)
                      </span>
                    ) : (
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-info-soft text-on-info-soft font-label text-label-sm">
                        En cours
                      </span>
                    )}
                  </td>
                  <td className="py-gutter-md px-gutter-md text-right">
                    {e.statut === 'RETOURNE' ? (
                      <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">
                        Restitué {e.dateRetourEffective ? new Date(e.dateRetourEffective).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) : ''}
                      </span>
                    ) : e.estEnRetard ? (
                      <button
                        type="button"
                        onClick={() => handleReturnById(e.id)}
                        className="px-gutter-sm h-8 rounded-DEFAULT bg-accent text-on-accent font-label text-label-sm"
                      >
                        Retourner
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => handleProlonger(e.id)}
                          className="px-gutter-sm h-8 rounded-DEFAULT border border-outline-strong bg-surface text-primary font-label text-label-sm"
                        >
                          Prolonger
                        </button>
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
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}