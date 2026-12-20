import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Barcode, Camera, ChevronDown, Pencil, Plus, Search, X } from 'lucide-react'
import { ApiError, apiGet, apiPatch, apiPost } from '../api'
import { AnimatedErrorToast } from '../components/AnimatedErrorToast'
import { BookCover } from '../components/BookCover'
import { ModalShell } from '../components/ModalShell'
import type { Exemplaire, Ouvrage } from '../types'

type Etat = Exemplaire['etat']
type Statut = Exemplaire['statutExemplaire']

const ETAT_LABELS: Record<Etat, string> = { NEUF: 'Neuf', BON: 'Bon', ABIME: 'Abîmé', DETERIORE: 'Détérioré' }
const STATUT_LABELS: Record<Statut, string> = { DISPONIBLE: 'Disponible', EMPRUNTE: 'Emprunté', RESERVE: 'Réservé', PERDU: 'Perdu', RETIRE: 'Retiré' }

const STATUT_STYLE: Record<Statut, string> = {
  DISPONIBLE: 'bg-success-soft text-on-success-soft',
  EMPRUNTE: 'bg-info-soft text-on-info-soft',
  RESERVE: 'bg-accent-soft text-on-accent-soft',
  PERDU: 'bg-danger-soft text-on-danger-soft',
  RETIRE: 'bg-surface-container-low text-on-neutral-soft',
}
const ETAT_STYLE: Record<Etat, string> = {
  NEUF: 'text-on-surface',
  BON: 'text-on-surface',
  ABIME: 'text-warning',
  DETERIORE: 'text-danger',
}

const FIELD = 'h-10 w-full rounded-lg border border-outline-strong bg-surface px-3 text-sm text-on-surface placeholder:text-on-neutral-soft outline-none transition-colors hover:border-on-neutral-soft focus:border-accent focus:ring-1 focus:ring-accent'
const CARD = 'rounded-2xl border border-outline bg-surface shadow-sm'
const BTN = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors'

interface Row { ex: Exemplaire; ouvrage?: Ouvrage }

/* ---------- Petits composants ---------- */

function StatusBadge({ statut }: { statut: Statut }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUT_STYLE[statut]}`}>{STATUT_LABELS[statut]}</span>
}

function Modal({ title, onClose, children, size = 'max-w-lg' }: { title: string; onClose: () => void; children: ReactNode; size?: string }) {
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

function OuvrageMini({ ouvrage, fallback }: { ouvrage?: Ouvrage; fallback?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <BookCover src={ouvrage?.couvertureUrl} alt="" className="h-12 w-9 shrink-0 rounded-md border border-outline object-cover" />
      <span className="min-w-0 text-start">
        <span className="block truncate text-sm font-semibold text-on-surface">{ouvrage?.titre ?? fallback ?? 'Ouvrage inconnu'}</span>
        {ouvrage?.auteursLabel && <span className="block truncate text-xs text-on-neutral-soft">{ouvrage.auteursLabel}</span>}
      </span>
    </span>
  )
}

/* Sélecteur d'ouvrage avec recherche, couverture et nombre d'exemplaires */
function OuvragePicker({ ouvrages, counts, value, onChange }: { ouvrages: Ouvrage[]; counts: Map<number, number>; value: Ouvrage | null; onChange: (o: Ouvrage | null) => void }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const list = useMemo(() => {
    const q = search.trim().toLowerCase()
    return ouvrages.filter((o) => !q || `${o.titre} ${o.auteursLabel} ${o.isbn}`.toLowerCase().includes(q)).slice(0, 50)
  }, [ouvrages, search])

  const pick = (o: Ouvrage | null) => { onChange(o); setOpen(false); setSearch('') }

  return (
    <div className="relative min-w-[240px] max-w-[320px] flex-1">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`${FIELD} flex h-11 items-center justify-between gap-2 text-start`}>
        <span className="truncate">{value ? value.titre : 'Tous les ouvrages'}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-on-neutral-soft" aria-hidden="true" />
      </button>

      {open && (
        <>
          <button type="button" aria-label="Fermer" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute start-0 top-full z-40 mt-2 w-[min(380px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-outline bg-surface shadow-xl">
            <div className="relative border-b border-outline p-2">
              <Search className="pointer-events-none absolute start-5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" aria-hidden="true" />
              <input autoFocus type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Titre, auteur ou ISBN…" aria-label="Rechercher un ouvrage" className={`${FIELD} ps-9`} />
            </div>
            <ul className="max-h-80 overflow-y-auto p-1.5">
              <li>
                <button type="button" onClick={() => pick(null)} className={`flex h-10 w-full items-center rounded-xl px-3 text-sm font-medium hover:bg-surface-container-low ${!value ? 'bg-accent-soft text-on-accent-soft' : 'text-on-surface'}`}>
                  Tous les ouvrages
                </button>
              </li>
              {list.map((o) => (
                <li key={o.id}>
                  <button type="button" onClick={() => pick(o)} className={`flex w-full items-center justify-between gap-3 rounded-xl p-2 hover:bg-surface-container-low ${value?.id === o.id ? 'bg-accent-soft' : ''}`}>
                    <OuvrageMini ouvrage={o} />
                    <span className="shrink-0 rounded-full bg-surface-container-low px-2 py-0.5 text-xs font-semibold tabular-nums text-on-neutral-soft">{counts.get(o.id) ?? 0}</span>
                  </button>
                </li>
              ))}
              {list.length === 0 && <li className="px-3 py-6 text-center text-sm text-on-neutral-soft">Aucun ouvrage trouvé.</li>}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}

/* ---------- Page ---------- */

export function ExemplairesPage() {
  const [exemplaires, setExemplaires] = useState<Exemplaire[]>([])
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Ouvrage | null>(null)
  const [etatFilter, setEtatFilter] = useState('ALL')
  const [statutFilter, setStatutFilter] = useState('ALL')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [editItem, setEditItem] = useState<Row | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [codeError, setCodeError] = useState<string | null>(null)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const toastId = useRef(0)
  const codeInputRef = useRef<HTMLInputElement>(null)
  const scanRegionId = 'copy-barcode-scan-region'
  const [scanOpen, setScanOpen] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [newOuvrageId, setNewOuvrageId] = useState('')
  const [newCode, setNewCode] = useState('')
  const [newRayon, setNewRayon] = useState('')
  const [newEtat, setNewEtat] = useState<Etat>('NEUF')
  const [newPrix, setNewPrix] = useState('45.00')

  const [editRayon, setEditRayon] = useState('')
  const [editEtat, setEditEtat] = useState<Etat>('BON')
  const [editStatut, setEditStatut] = useState<Statut>('DISPONIBLE')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [exemplairesData, ouvragesData] = await Promise.all([
        apiGet<Exemplaire[]>('/api/exemplaires'),
        apiGet<Ouvrage[]>('/api/ouvrages'),
      ])
      setExemplaires(Array.isArray(exemplairesData) ? exemplairesData : [])
      setOuvrages(Array.isArray(ouvragesData) ? ouvragesData : [])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    if (!scanOpen) return
    let cancelled = false
    let scanner: import('html5-qrcode').Html5Qrcode | null = null
    void (async () => {
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode')
        if (cancelled) return
        scanner = new Html5Qrcode(scanRegionId, {
          verbose: false,
          useBarCodeDetectorIfSupported: false,
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.QR_CODE,
          ],
        })
        const target = document.getElementById(scanRegionId)
        if (target) {
          target.innerHTML = ''
          target.style.width = '100%'
          target.style.minHeight = '220px'
        }
        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 280, height: 120 },
          },
          (text) => {
            setNewCode(text.trim())
            setCodeError(null)
            setScanOpen(false)
          },
          () => undefined,
        )
      } catch {
        setScanError('Caméra inaccessible. Vérifiez l’autorisation de caméra et ouvrez cette page en HTTPS (ou sur localhost). Vous pouvez aussi saisir le numéro manuellement.')
      }
    })()
    return () => {
      cancelled = true
      if (scanner?.isScanning) void scanner.stop().catch(() => undefined)
    }
  }, [scanOpen])

  // Associe chaque exemplaire à son ouvrage (par idOuvrage si l'API le renvoie, sinon par titre)
  const rows = useMemo<Row[]>(() => {
    const byId = new Map(ouvrages.map((o) => [o.id, o]))
    const byTitle = new Map(ouvrages.map((o) => [o.titre, o]))
    return exemplaires.map((ex) => {
      const id = (ex as Exemplaire & { idOuvrage?: number }).idOuvrage
      return { ex, ouvrage: (id !== undefined ? byId.get(id) : undefined) ?? (ex.titreOuvrage ? byTitle.get(ex.titreOuvrage) : undefined) }
    })
  }, [exemplaires, ouvrages])

  const countsByOuvrage = useMemo(() => {
    const m = new Map<number, number>()
    rows.forEach((r) => r.ouvrage && m.set(r.ouvrage.id, (m.get(r.ouvrage.id) ?? 0) + 1))
    return m
  }, [rows])

  // Tous les filtres sauf le statut : sert aux compteurs des pastilles de statut
  const base = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter(({ ex, ouvrage }) => {
      if (selected && ouvrage?.id !== selected.id) return false
      if (q && !`${ex.codeBarres} ${ex.rayon} ${ex.titreOuvrage ?? ''}`.toLowerCase().includes(q)) return false
      if (etatFilter !== 'ALL' && ex.etat !== etatFilter) return false
      return true
    })
  }, [rows, query, selected, etatFilter])

  const filtered = useMemo(
    () => base.filter(({ ex }) => statutFilter === 'ALL' || ex.statutExemplaire === statutFilter),
    [base, statutFilter],
  )

  const statutCounts = useMemo(() => {
    const m = {} as Record<Statut, number>
    ;(Object.keys(STATUT_LABELS) as Statut[]).forEach((s) => { m[s] = base.filter((r) => r.ex.statutExemplaire === s).length })
    return m
  }, [base])

  const hasFilters = query.trim() !== '' || selected !== null || etatFilter !== 'ALL' || statutFilter !== 'ALL'
  const resetFilters = () => { setQuery(''); setSelected(null); setEtatFilter('ALL'); setStatutFilter('ALL') }

  const selectedRows = selected ? rows.filter((r) => r.ouvrage?.id === selected.id) : []
  const addOuvrage = ouvrages.find((o) => String(o.id) === newOuvrageId)

  function openAdd() {
    setCodeError(null)
    if (selected) setNewOuvrageId(String(selected.id))
    setAddModalOpen(true)
  }

  const closeToast = useCallback(() => setToast(null), [])

  function showActionError(value: unknown) {
    const apiError = value instanceof ApiError ? value : null
    const message = apiError?.status === 403
      ? 'Votre compte ne dispose pas du droit de gérer le catalogue. Demandez cet accès à un administrateur.'
      : value instanceof Error ? value.message : 'Une erreur est survenue pendant l’enregistrement.'
    if (apiError?.status === 409 && /code.?barres/i.test(apiError.message)) {
      setCodeError(apiError.message)
      codeInputRef.current?.focus()
    }
    toastId.current += 1
    setToast({ id: toastId.current, message })
  }

  function openEdit(row: Row) {
    setEditItem(row)
    setEditRayon(row.ex.rayon)
    setEditEtat(row.ex.etat)
    setEditStatut(row.ex.statutExemplaire)
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    setCodeError(null)
    try {
      await apiPost('/api/exemplaires', {
        idOuvrage: Number(newOuvrageId),
        codeBarres: newCode.trim(),
        rayon: newRayon,
        etat: newEtat,
        prixAcquisition: Number(newPrix),
      })
      setNewCode('')
      setNewRayon('')
      setAddModalOpen(false)
      load()
    } catch (err) {
      showActionError(err)
    }
  }

  async function handleEdit(e: FormEvent) {
    e.preventDefault()
    if (!editItem) return
    setError(null)
    try {
      await apiPatch(`/api/exemplaires/${editItem.ex.id}`, { rayon: editRayon, etat: editEtat, statutExemplaire: editStatut })
      setEditItem(null)
      load()
    } catch (err) {
      showActionError(err)
    }
  }

  const etatOptions = (Object.keys(ETAT_LABELS) as Etat[]).map((k) => <option key={k} value={k}>{ETAT_LABELS[k]}</option>)
  const statutOptions = (Object.keys(STATUT_LABELS) as Statut[]).map((k) => <option key={k} value={k}>{STATUT_LABELS[k]}</option>)

  return (
    <>
      {toast && <AnimatedErrorToast key={toast.id} message={toast.message} onClose={closeToast} />}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">Exemplaires</h1>
          <p className="mt-1 text-sm text-on-neutral-soft tabular-nums">
            {filtered.length === exemplaires.length ? `${exemplaires.length} exemplaire(s)` : `${filtered.length} sur ${exemplaires.length} exemplaire(s)`}
          </p>
        </div>
        <button type="button" onClick={openAdd} className={`${BTN} bg-accent text-on-accent hover:opacity-90`}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter un exemplaire
        </button>
      </header>

      {/* Recherche, ouvrage et filtres */}
      <section className={`${CARD} space-y-3 p-4`}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Barcode className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" aria-hidden="true" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Scanner ou saisir un code-barres, un rayon…" aria-label="Rechercher un exemplaire" className={`${FIELD} h-11 ps-10`} />
          </div>
          <OuvragePicker ouvrages={ouvrages} counts={countsByOuvrage} value={selected} onChange={setSelected} />
          <select aria-label="État physique" value={etatFilter} onChange={(e) => setEtatFilter(e.target.value)} className={`${FIELD} h-11 w-auto min-w-[150px]`}>
            <option value="ALL">Tous les états</option>
            {etatOptions}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Statut" className="flex flex-wrap gap-1.5">
            {(['ALL', ...Object.keys(STATUT_LABELS)] as (Statut | 'ALL')[]).map((s) => {
              const count = s === 'ALL' ? base.length : statutCounts[s]
              const active = statutFilter === s
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatutFilter(s)}
                  className={`inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors ${active ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-outline text-on-neutral-soft hover:text-on-surface'}`}
                >
                  {s === 'ALL' ? 'Tous' : STATUT_LABELS[s]}
                  <span className="tabular-nums opacity-70">{count}</span>
                </button>
              )
            })}
          </div>
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="ms-auto inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-accent hover:bg-accent-soft">
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Réinitialiser
            </button>
          )}
        </div>
      </section>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-danger-soft px-4 py-3 text-sm text-on-danger-soft">
          <span>{error}</span>
          <button type="button" onClick={() => void load()} disabled={loading} className="font-semibold underline disabled:opacity-50">Réessayer</button>
        </div>
      )}

      {/* Fiche de l'ouvrage sélectionné : tous ses exemplaires et leurs codes */}
      {selected && (
        <section className={`${CARD} flex flex-col gap-5 p-5 sm:flex-row`}>
          <BookCover src={selected.couvertureUrl} alt={`Couverture ${selected.titre}`} className="h-40 w-28 shrink-0 self-start rounded-xl border border-outline object-cover shadow-sm" />
          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-headline text-headline-sm text-primary">{selected.titre}</h2>
                <p className="mt-1 text-sm text-on-neutral-soft">
                  {[selected.auteursLabel, selected.domaine, selected.isbn && `ISBN ${selected.isbn}`].filter(Boolean).join(' · ')}
                </p>
              </div>
              <button type="button" onClick={openAdd} className={`${BTN} border border-outline-strong bg-surface text-primary hover:bg-surface-container-low`}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter une copie
              </button>
            </div>

            <p className="text-sm text-on-surface tabular-nums">
              <strong>{selectedRows.length}</strong> exemplaire(s) · <strong>{selectedRows.filter((r) => r.ex.statutExemplaire === 'DISPONIBLE').length}</strong> disponible(s)
            </p>

            {selectedRows.length > 0 ? (
              <ul className="flex flex-wrap gap-2" aria-label="Codes des exemplaires">
                {selectedRows.map((row) => (
                  <li key={row.ex.id}>
                    <button
                      type="button"
                      onClick={() => openEdit(row)}
                      title="Modifier cet exemplaire"
                      className="inline-flex items-center gap-2 rounded-xl border border-outline bg-background px-3 py-2 text-start transition-colors hover:border-accent"
                    >
                      <span className="font-label text-sm font-semibold tabular-nums text-primary">{row.ex.codeBarres}</span>
                      <StatusBadge statut={row.ex.statutExemplaire} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-on-neutral-soft">Cet ouvrage n’a encore aucun exemplaire.</p>
            )}
          </div>
        </section>
      )}

      {/* Tableau */}
      <section className={`${CARD} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-start">
            <thead className="bg-surface-container-low">
              <tr className="text-xs font-semibold uppercase tracking-wide text-on-neutral-soft">
                <th scope="col" className="px-5 py-3 text-start">Code-barres</th>
                <th scope="col" className="px-4 py-3 text-start">Ouvrage</th>
                <th scope="col" className="px-4 py-3 text-start">Rayon</th>
                <th scope="col" className="px-4 py-3 text-start">État</th>
                <th scope="col" className="px-4 py-3 text-start">Acquisition</th>
                <th scope="col" className="px-4 py-3 text-start">Statut</th>
                <th scope="col" className="px-5 py-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {!loading && filtered.map((row) => {
                const { ex, ouvrage } = row
                return (
                  <tr key={ex.id} className="transition-colors hover:bg-surface-container-low">
                    <td className="px-5 py-3 font-label text-sm font-semibold tabular-nums text-primary">{ex.codeBarres}</td>
                    <td className="px-4 py-3">
                      {ouvrage ? (
                        <button type="button" onClick={() => setSelected(ouvrage)} title="Voir tous les exemplaires de cet ouvrage" className="max-w-[300px] hover:opacity-80">
                          <OuvrageMini ouvrage={ouvrage} />
                        </button>
                      ) : (
                        <OuvrageMini fallback={ex.titreOuvrage} />
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-on-neutral-soft">{ex.rayon}</td>
                    <td className={`px-4 py-3 text-sm font-medium ${ETAT_STYLE[ex.etat]}`}>{ETAT_LABELS[ex.etat]}</td>
                    <td className="px-4 py-3 text-xs text-on-neutral-soft tabular-nums">
                      <p>{ex.dateAcquisition ? new Date(`${ex.dateAcquisition}T00:00:00`).toLocaleDateString('fr-FR') : 'Date inconnue'}</p>
                      <p className="mt-0.5">
                        {typeof ex.prixAcquisition === 'number' && Number.isFinite(ex.prixAcquisition)
                          ? `${ex.prixAcquisition.toFixed(2).replace('.', ',')} €`
                          : 'Prix non renseigné'}
                      </p>
                    </td>
                    <td className="px-4 py-3"><StatusBadge statut={ex.statutExemplaire} /></td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end">
                        <button type="button" onClick={() => openEdit(row)} aria-label={`Modifier ${ex.codeBarres}`} title="Modifier" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline bg-surface text-primary hover:bg-surface-container-low">
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {loading && <p role="status" className="px-6 py-14 text-center text-sm text-on-neutral-soft">Chargement des exemplaires…</p>}
        {!loading && filtered.length === 0 && (
          <p className="px-6 py-14 text-center text-sm text-on-neutral-soft">
            {error ? 'Les exemplaires ne sont pas disponibles.' : exemplaires.length === 0 ? 'Aucun exemplaire enregistré pour le moment.' : 'Aucun exemplaire ne correspond à ces filtres.'}
          </p>
        )}
      </section>

      {addModalOpen && (
        <Modal title="Nouvel exemplaire" onClose={() => setAddModalOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={handleAdd}>
            <Field label="Ouvrage associé *">
              <div className="flex items-center gap-3">
                <BookCover src={addOuvrage?.couvertureUrl} alt="" className="h-14 w-10 shrink-0 rounded-md border border-outline object-cover" />
                <select required value={newOuvrageId} onChange={(e) => setNewOuvrageId(e.target.value)} className={FIELD}>
                  <option value="">Sélectionner un ouvrage</option>
                  {ouvrages.map((o) => <option key={o.id} value={o.id}>{o.titre}</option>)}
                </select>
              </div>
            </Field>
            <Field label="Code-barres unique *">
              <div className="flex gap-2">
              <input
                type="text"
                required
                ref={codeInputRef}
                value={newCode}
                aria-invalid={Boolean(codeError)}
                aria-describedby={codeError ? 'exemplaire-code-error' : undefined}
                onChange={(e) => { setNewCode(e.target.value); setCodeError(null) }}
                placeholder="Scanner ou saisir le numéro de série"
                className={`${FIELD} flex-1 ${codeError ? 'border-danger text-danger focus:border-danger focus:ring-danger' : ''}`}
              />
              <button type="button" onClick={() => { setScanError(null); setScanOpen(true) }} className={`${BTN} shrink-0 border border-outline-strong bg-surface px-3 text-primary hover:bg-surface-container-low`} aria-label="Scanner le code-barres avec le téléphone">
                <Camera className="h-4 w-4" aria-hidden="true" /><span className="hidden sm:inline">Scanner</span>
              </button>
              </div>
              {codeError && <span id="exemplaire-code-error" role="alert" className="text-sm font-medium text-danger">{codeError}</span>}
            </Field>
            {scanOpen && (
              <div className="rounded-xl border border-outline bg-surface-container-low p-3">
                <div id={scanRegionId} className="mx-auto w-full max-w-md overflow-hidden rounded-lg [&_video]:mx-auto [&_video]:block [&_video]:h-auto [&_video]:w-full [&_video]:object-cover" />
                <p className="mt-2 text-xs text-on-neutral-soft">Pointez la caméra du téléphone vers le code-barres ou numéro de série.</p>
                {scanError && <p role="alert" className="mt-2 text-sm text-danger">{scanError}</p>}
                <button type="button" onClick={() => setScanOpen(false)} className="mt-2 text-sm font-semibold text-accent">Fermer le scanner</button>
              </div>
            )}
            <Field label="Rayon physique *">
              <input type="text" required value={newRayon} onChange={(e) => setNewRayon(e.target.value)} placeholder="Sciences — B2" className={FIELD} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="État physique">
                <select value={newEtat} onChange={(e) => setNewEtat(e.target.value as Etat)} className={FIELD}>{etatOptions}</select>
              </Field>
              <Field label="Prix d’acquisition (€)">
                <input type="number" step="0.01" value={newPrix} onChange={(e) => setNewPrix(e.target.value)} className={FIELD} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 border-t border-outline pt-4">
              <button type="button" onClick={() => setAddModalOpen(false)} className={`${BTN} border border-outline-strong text-primary hover:bg-surface-container-low`}>Annuler</button>
              <button type="submit" className={`${BTN} bg-accent text-on-accent hover:opacity-90`}>Enregistrer</button>
            </div>
          </form>
        </Modal>
      )}

      {editItem && (
        <Modal title={`Modifier ${editItem.ex.codeBarres}`} size="max-w-md" onClose={() => setEditItem(null)}>
          <div className="rounded-xl bg-surface-container-low p-3"><OuvrageMini ouvrage={editItem.ouvrage} fallback={editItem.ex.titreOuvrage} /></div>
          <form className="flex flex-col gap-4" onSubmit={handleEdit}>
            <Field label="Rayon">
              <input type="text" required value={editRayon} onChange={(e) => setEditRayon(e.target.value)} className={FIELD} />
            </Field>
            <Field label="État physique">
              <select value={editEtat} onChange={(e) => setEditEtat(e.target.value as Etat)} className={FIELD}>{etatOptions}</select>
            </Field>
            <Field label="Statut">
              <select value={editStatut} onChange={(e) => setEditStatut(e.target.value as Statut)} className={FIELD}>{statutOptions}</select>
            </Field>
            <div className="flex justify-end gap-2 border-t border-outline pt-4">
              <button type="button" onClick={() => setEditItem(null)} className={`${BTN} border border-outline-strong text-primary hover:bg-surface-container-low`}>Annuler</button>
              <button type="submit" className={`${BTN} bg-accent text-on-accent hover:opacity-90`}>Enregistrer</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
