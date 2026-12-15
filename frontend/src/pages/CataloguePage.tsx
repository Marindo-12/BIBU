import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  AlertTriangle, CheckCircle2, Clock, Eye, FileUp, LayoutGrid, LibraryBig, List, LoaderCircle,
  Pencil, Plus, Search, Trash2, X,
} from 'lucide-react'
import { apiDelete, apiGet, apiPost, apiUploadCover, resolveApiAssetUrl } from '../api'
import { BookCover } from '../components/BookCover'
import { CoverUploadField } from '../components/CoverUploadField'
import type { BookshelfBook } from '../components/ui/beui-bookshelf'
import { ImportOuvragesModal } from '../components/ImportOuvragesModal'
import type { Auteur, Ouvrage, SessionUser } from '../types'

const Bookshelf = lazy(() => import('../components/ui/beui-bookshelf').then(({ Bookshelf: Component }) => ({ default: Component })))

interface CataloguePageProps {
  role: SessionUser['role']
  initialQuery?: string
  onOpenOuvrage: (id: number) => void
  onEditOuvrage?: (id: number) => void
}

type ViewMode = 'table' | 'cards' | 'shelf'

const SHELF_COLORS = ['#1F4D7A', '#16845B', '#8B3A45', '#72543A', '#405B52', '#584A76', '#9A652E', '#315C79']
const SHELF_PAGE_SIZE = 12

const VIEWS: { id: ViewMode; label: string; Icon: typeof List }[] = [
  { id: 'table', label: 'Tableau', Icon: List },
  { id: 'cards', label: 'Cartes', Icon: LayoutGrid },
  { id: 'shelf', label: 'Étagère', Icon: LibraryBig },
]
const DISPO_OPTIONS = [
  { id: 'ALL', label: 'Tous' },
  { id: 'DISPO', label: 'Disponibles' },
  { id: 'INDISPO', label: 'En file d’attente' },
]

const FIELD = 'h-10 w-full rounded-lg border border-outline-strong bg-surface px-3 text-sm text-on-surface placeholder:text-on-neutral-soft outline-none transition-colors hover:border-on-neutral-soft focus:border-accent focus:ring-1 focus:ring-accent'
const CARD = 'rounded-2xl border border-outline bg-surface shadow-sm'
const BTN = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors'

function toShelfBook(ouvrage: Ouvrage): BookshelfBook {
  const colorSeed = `${ouvrage.domaine ?? ''}${ouvrage.id}`
  const colorIndex = [...colorSeed].reduce((sum, character) => sum + character.charCodeAt(0), 0) % SHELF_COLORS.length
  const author = ouvrage.auteursLabel?.split(/[,\u2022;]/)[0]?.trim()

  return {
    id: String(ouvrage.id),
    title: ouvrage.titre,
    author: author || undefined,
    color: SHELF_COLORS[colorIndex],
    coverImage: ouvrage.couvertureUrl ? resolveApiAssetUrl(ouvrage.couvertureUrl) : undefined,
    thickness: 34 + (ouvrage.id % 5) * 4,
  }
}

/* ---------- Petits composants ---------- */

function IconButton({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline bg-surface transition-colors ${danger ? 'text-danger hover:bg-danger-soft' : 'text-primary hover:bg-surface-container-low'}`}
    >
      {children}
    </button>
  )
}

function Availability({ o }: { o: Ouvrage }) {
  const ok = o.disponibles > 0
  const pct = o.total > 0 ? Math.round((o.disponibles / o.total) * 100) : 0

  return (
    <div className="flex min-w-[140px] flex-col gap-1.5">
      <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${ok ? 'bg-success-soft text-on-success-soft' : 'bg-warning-soft text-on-warning-soft'}`}>
        {ok ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Clock className="h-3.5 w-3.5" aria-hidden="true" />}
        {o.disponibles} / {o.total} disponibles
      </span>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-container-low" aria-hidden="true">
        <div className={`h-full rounded-full ${ok ? 'bg-success' : 'bg-warning'}`} style={{ width: `${pct}%` }} />
      </div>
      {!ok && o.nbReservationsActives > 0 && (
        <span className="text-xs text-on-neutral-soft">{o.nbReservationsActives} réservation(s) en file</span>
      )}
    </div>
  )
}

function Actions({ o, staff, onOpen, onEdit, onDelete }: { o: Ouvrage; staff: boolean; onOpen: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <IconButton label={`Consulter ${o.titre}`} onClick={onOpen}><Eye className="h-4 w-4" aria-hidden="true" /></IconButton>
      {staff && (
        <>
          <IconButton label={`Modifier ${o.titre}`} onClick={onEdit}><Pencil className="h-4 w-4" aria-hidden="true" /></IconButton>
          <IconButton label={`Supprimer ${o.titre}`} onClick={onDelete} danger><Trash2 className="h-4 w-4" aria-hidden="true" /></IconButton>
        </>
      )}
    </div>
  )
}

function Select({ label, value, onChange, allLabel, options }: { label: string; value: string; onChange: (v: string) => void; allLabel: string; options: [string, string][] }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={`${FIELD} w-auto min-w-[150px] max-w-[220px]`}>
      <option value="ALL">{allLabel}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )
}

function Empty({ catalogueEmpty }: { catalogueEmpty: boolean }) {
  return (
    <div className="px-6 py-16 text-center">
      <p className="text-base font-semibold text-on-surface">
        {catalogueEmpty ? 'Le catalogue est encore vide.' : 'Aucun ouvrage ne correspond à ces critères.'}
      </p>
      <p className="mt-1 text-sm text-on-neutral-soft">
        {catalogueEmpty ? 'Ajoutez un ouvrage ou importez un fichier JSON.' : 'Modifiez la recherche ou les filtres.'}
      </p>
    </div>
  )
}

function Modal({ title, onClose, children, alert, size = 'max-w-2xl' }: { title: string; onClose: () => void; children: ReactNode; alert?: boolean; size?: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div aria-hidden="true" className="absolute inset-0 bg-scrim" />
      <section
        role={alert ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-label={title}
        className={`relative flex max-h-[90vh] w-full ${size} flex-col gap-5 overflow-y-auto rounded-2xl border border-outline bg-surface p-6 shadow-2xl`}
      >
        <header className="flex items-center justify-between gap-4">
          <h2 className="font-headline text-headline-sm text-primary">{title}</h2>
          <IconButton label="Fermer" onClick={onClose}><X className="h-4 w-4" /></IconButton>
        </header>
        {children}
      </section>
    </div>
  )
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <label className={`flex flex-col gap-1.5 ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="text-sm font-medium text-on-surface">{label}</span>
      {children}
    </label>
  )
}

/* ---------- Page ---------- */

export function CataloguePage({ role, initialQuery = '', onOpenOuvrage, onEditOuvrage }: CataloguePageProps) {
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [auteurs, setAuteurs] = useState<Auteur[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState(initialQuery)
  const [domaine, setDomaine] = useState('ALL')
  const [auteurFilter, setAuteurFilter] = useState('ALL')
  const [langue, setLangue] = useState('ALL')
  const [dispo, setDispo] = useState('ALL')
  const [viewMode, setViewMode] = useState<ViewMode>('table')
  const [shelfPage, setShelfPage] = useState(0)
  const [selectedShelfId, setSelectedShelfId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [ouvrageToDelete, setOuvrageToDelete] = useState<Ouvrage | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [titre, setTitre] = useState('')
  const [isbn, setIsbn] = useState('')
  const [classification, setClassification] = useState('')
  const [newDomaine, setNewDomaine] = useState('')
  const [newLangue, setNewLangue] = useState('Français')
  const [idAuteur, setIdAuteur] = useState('')
  const [coverFile, setCoverFile] = useState<File | null>(null)

  const staff = role !== 'ADHERENT'

  const load = useCallback(() => {
    Promise.all([apiGet<Ouvrage[]>('/api/ouvrages'), apiGet<Auteur[]>('/api/auteurs')])
      .then(([o, a]) => {
        setOuvrages(o ?? [])
        setAuteurs(a ?? [])
        setError(null)
      })
      .catch((loadError: Error) => setError(loadError.message))
      .finally(() => setLoading(false))
  }, [])
  const refresh = useCallback(() => {
    setLoading(true)
    load()
  }, [load])

  useEffect(load, [load])

  const domaines = useMemo(() => Array.from(new Set(ouvrages.map((o) => o.domaine))).sort(), [ouvrages])
  const langues = useMemo(() => Array.from(new Set(ouvrages.map((o) => o.langue))).sort(), [ouvrages])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ouvrages.filter((o) => {
      if (q) {
        const hay = `${o.titre} ${o.sousTitre} ${o.auteursLabel} ${o.isbn} ${o.classification} ${o.domaine}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (domaine !== 'ALL' && o.domaine !== domaine) return false
      if (langue !== 'ALL' && o.langue !== langue) return false
      if (auteurFilter !== 'ALL' && !o.auteurs.some((a) => a.nomComplet === auteurFilter)) return false
      if (dispo === 'DISPO' && o.disponibles === 0) return false
      if (dispo === 'INDISPO' && o.disponibles > 0) return false
      return true
    })
  }, [ouvrages, query, domaine, auteurFilter, langue, dispo])

  useEffect(() => {
    setShelfPage(0)
    setSelectedShelfId(null)
  }, [filtered])

  const hasFilters = query.trim() !== '' || domaine !== 'ALL' || auteurFilter !== 'ALL' || langue !== 'ALL' || dispo !== 'ALL'
  function resetFilters() {
    setQuery('')
    setDomaine('ALL')
    setAuteurFilter('ALL')
    setLangue('ALL')
    setDispo('ALL')
  }

  const shelfPageCount = Math.max(1, Math.ceil(filtered.length / SHELF_PAGE_SIZE))
  const shelfOuvrages = filtered.slice(shelfPage * SHELF_PAGE_SIZE, (shelfPage + 1) * SHELF_PAGE_SIZE)
  const shelfBooks = shelfOuvrages.map(toShelfBook)
  const selectedShelfBook = shelfOuvrages.find((ouvrage) => String(ouvrage.id) === selectedShelfId)

  async function createOuvrage(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const couvertureUrl = coverFile ? (await apiUploadCover(coverFile)).url : null
      await apiPost('/api/ouvrages', {
        titre, isbn, classification, domaine: newDomaine, langue: newLangue,
        idAuteur: idAuteur ? Number(idAuteur) : undefined,
        couvertureUrl,
      })
      setTitre('')
      setIsbn('')
      setClassification('')
      setNewDomaine('')
      setIdAuteur('')
      setCoverFile(null)
      setModalOpen(false)
      refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’enregistrer cet ouvrage.')
    }
  }

  async function deleteOuvrage() {
    if (!ouvrageToDelete) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await apiDelete(`/api/ouvrages/${ouvrageToDelete.id}`)
      setOuvrageToDelete(null)
      refresh()
    } catch (deleteFailure) {
      setDeleteError(deleteFailure instanceof Error ? deleteFailure.message : 'Impossible de supprimer cet ouvrage.')
    } finally {
      setDeleting(false)
    }
  }

  const askDelete = (o: Ouvrage) => { setDeleteError(null); setOuvrageToDelete(o) }
  const actionsFor = (o: Ouvrage) => (
    <Actions o={o} staff={staff} onOpen={() => onOpenOuvrage(o.id)} onEdit={() => onEditOuvrage?.(o.id)} onDelete={() => askDelete(o)} />
  )

  return (
    <>
      {/* En-tête */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">Catalogue</h1>
          <p className="mt-1 text-sm text-on-neutral-soft tabular-nums">
            {filtered.length === ouvrages.length ? `${ouvrages.length} ouvrage(s)` : `${filtered.length} sur ${ouvrages.length} ouvrage(s)`}
          </p>
        </div>
        {staff && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setImportOpen(true)} className={`${BTN} border border-outline-strong bg-surface text-primary hover:bg-surface-container-low`}>
              <FileUp className="h-4 w-4" aria-hidden="true" /> Importer
            </button>
            <button type="button" onClick={() => setModalOpen(true)} className={`${BTN} bg-accent text-on-accent hover:opacity-90`}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter un ouvrage
            </button>
          </div>
        )}
      </header>

      {/* Barre de recherche et filtres */}
      <section className={`${CARD} space-y-3 p-4`}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Titre, auteur, ISBN, classification…"
              aria-label="Rechercher un ouvrage"
              className={`${FIELD} h-11 ps-10`}
            />
          </div>

          <div role="group" aria-label="Mode d’affichage" className="inline-flex rounded-xl bg-surface-container-low p-1">
            {VIEWS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={viewMode === id}
                onClick={() => setViewMode(id)}
                className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${viewMode === id ? 'bg-surface text-primary shadow-sm' : 'text-on-neutral-soft hover:text-on-surface'}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Disponibilité" className="inline-flex rounded-lg border border-outline p-0.5">
            {DISPO_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={dispo === opt.id}
                onClick={() => setDispo(opt.id)}
                className={`h-8 rounded-md px-3 text-xs font-semibold transition-colors ${dispo === opt.id ? 'bg-accent-soft text-on-accent-soft' : 'text-on-neutral-soft hover:text-on-surface'}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Select label="Filtrer par domaine" value={domaine} onChange={setDomaine} allLabel="Tous les domaines" options={domaines.map((d) => [d, d])} />
          <Select
            label="Filtrer par auteur" value={auteurFilter} onChange={setAuteurFilter} allLabel="Tous les auteurs"
            options={auteurs.map((a) => { const n = `${a.prenomAuteur} ${a.nomAuteur}`; return [n, n] })}
          />
          <Select label="Filtrer par langue" value={langue} onChange={setLangue} allLabel="Toutes les langues" options={langues.map((l) => [l, l])} />
          {hasFilters && (
            <button type="button" onClick={resetFilters} className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-accent hover:bg-accent-soft">
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Réinitialiser
            </button>
          )}
        </div>
      </section>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-danger-soft px-4 py-3 text-sm text-on-danger-soft">
          <span>{error}</span>
          <button type="button" onClick={refresh} className="font-semibold underline">Réessayer</button>
        </div>
      )}

      {/* Contenu */}
      {loading && ouvrages.length === 0 ? (
        <div role="status" className={`${CARD} flex min-h-48 items-center justify-center gap-3 text-on-neutral-soft`}>
          <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> Chargement du catalogue…
        </div>
      ) : viewMode === 'table' ? (
        <section className={`${CARD} overflow-hidden`}>
          <div className="max-h-[calc(100vh-24rem)] min-h-48 overflow-auto">
            <table className="w-full min-w-[920px] border-collapse text-start">
              <thead className="sticky top-0 z-10 bg-surface-container-low">
                <tr className="text-xs font-semibold uppercase tracking-wide text-on-neutral-soft">
                  <th scope="col" className="px-5 py-3 text-start">Ouvrage</th>
                  <th scope="col" className="px-4 py-3 text-start">Références</th>
                  <th scope="col" className="px-4 py-3 text-start">Domaine</th>
                  <th scope="col" className="px-4 py-3 text-start">Disponibilité</th>
                  <th scope="col" className="px-5 py-3 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {filtered.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-surface-container-low">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <BookCover src={o.couvertureUrl} alt={`Couverture ${o.titre}`} className="h-16 w-12 shrink-0 rounded-md border border-outline object-cover" />
                        <div className="min-w-0 max-w-[280px]">
                          <button type="button" onClick={() => onOpenOuvrage(o.id)} className="line-clamp-2 text-start text-sm font-semibold text-primary hover:underline">
                            {o.titre}
                          </button>
                          <p className="mt-0.5 line-clamp-1 text-xs text-on-neutral-soft">{o.auteursLabel || 'Auteur non renseigné'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-on-neutral-soft">
                      <p><span className="text-on-surface">ISBN</span> {o.isbn || '—'}</p>
                      <p className="mt-0.5">{[o.editeur, o.anneePublication, o.langue].filter(Boolean).join(' · ') || '—'}</p>
                      <p className="mt-0.5"><span className="text-on-surface">Cote</span> {o.classification || '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex max-w-[160px] truncate rounded-full bg-surface-container-low px-2.5 py-1 text-xs font-medium text-on-surface" title={o.domaine}>
                        {o.domaine || 'Non renseigné'}
                      </span>
                    </td>
                    <td className="px-4 py-3"><Availability o={o} /></td>
                    <td className="px-5 py-3"><div className="flex justify-end">{actionsFor(o)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && filtered.length === 0 && <Empty catalogueEmpty={ouvrages.length === 0} />}
          </div>
          {loading && <p className="border-t border-outline px-5 py-2 text-xs text-on-neutral-soft">Actualisation…</p>}
        </section>
      ) : viewMode === 'shelf' ? (
        <section className={`${CARD} overflow-hidden`}>
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline px-5 py-4">
            <div>
              <h2 className="font-headline text-headline-sm text-primary">Étagère des ouvrages</h2>
              <p className="text-sm text-on-neutral-soft">Sélectionnez un livre, ou parcourez-les avec les flèches du clavier.</p>
            </div>
            {shelfPageCount > 1 && (
              <div className="flex items-center gap-2">
                <button type="button" disabled={shelfPage === 0} onClick={() => { setShelfPage((p) => p - 1); setSelectedShelfId(null) }} className={`${BTN} h-9 border border-outline text-primary hover:bg-surface-container-low disabled:opacity-40`}>Précédente</button>
                <span className="text-xs tabular-nums text-on-neutral-soft">{shelfPage + 1} / {shelfPageCount}</span>
                <button type="button" disabled={shelfPage >= shelfPageCount - 1} onClick={() => { setShelfPage((p) => p + 1); setSelectedShelfId(null) }} className={`${BTN} h-9 border border-outline text-primary hover:bg-surface-container-low disabled:opacity-40`}>Suivante</button>
              </div>
            )}
          </header>

          {shelfBooks.length > 0 ? (
            <>
              <div className="overflow-x-auto px-4 pt-4">
                <Suspense fallback={<div role="status" className="flex h-[344px] items-center justify-center text-sm text-on-neutral-soft">Chargement de l’étagère…</div>}>
                  <Bookshelf
                    books={shelfBooks}
                    value={selectedShelfId}
                    onValueChange={setSelectedShelfId}
                    height={280}
                    labels={{ label: 'Étagère des ouvrages', book: '{title}', bookWithAuthor: '{title}, de {author}' }}
                    className="min-w-[420px]"
                  />
                </Suspense>
              </div>
              <div className="border-t border-outline bg-surface-container-low px-5 py-4" aria-live="polite">
                {selectedShelfBook ? (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="truncate font-headline text-headline-sm text-primary">{selectedShelfBook.titre}</h3>
                      <p className="mt-1 text-sm text-on-neutral-soft">
                        {selectedShelfBook.auteursLabel || 'Auteur non renseigné'} · {selectedShelfBook.domaine || 'Domaine non renseigné'} · {selectedShelfBook.disponibles} / {selectedShelfBook.total} disponibles
                      </p>
                    </div>
                    <button type="button" onClick={() => onOpenOuvrage(selectedShelfBook.id)} className={`${BTN} bg-primary text-on-primary hover:opacity-90`}>
                      Consulter la fiche
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-on-neutral-soft">Choisissez un livre pour afficher ses informations.</p>
                )}
              </div>
            </>
          ) : <Empty catalogueEmpty={ouvrages.length === 0} />}
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {!loading && filtered.length === 0 && <div className={`${CARD} col-span-full`}><Empty catalogueEmpty={ouvrages.length === 0} /></div>}
          {filtered.map((o) => (
            <article key={o.id} className={`${CARD} group flex flex-col overflow-hidden transition-shadow hover:shadow-md`}>
              <div className="relative">
                <BookCover src={o.couvertureUrl} alt={`Couverture ${o.titre}`} className="aspect-[4/3] w-full border-b border-outline object-cover" />
                {o.domaine && (
                  <span className="absolute start-3 top-3 max-w-[70%] truncate rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-on-surface shadow-sm">{o.domaine}</span>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onOpenOuvrage(o.id)} className="line-clamp-2 text-start font-title text-title-md text-primary hover:underline">{o.titre}</button>
                  <p className="mt-1 line-clamp-1 text-sm text-on-neutral-soft">{o.auteursLabel || 'Auteur non renseigné'}</p>
                </div>
                <Availability o={o} />
                <div className="border-t border-outline pt-3">{actionsFor(o)}</div>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Modales */}
      {importOpen && staff && (
        <ImportOuvragesModal existingOuvrages={ouvrages} onClose={() => setImportOpen(false)} onImported={refresh} />
      )}

      {ouvrageToDelete && (
        <Modal title="Supprimer cet ouvrage ?" alert size="max-w-md" onClose={() => setOuvrageToDelete(null)}>
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
            <p className="text-sm text-on-neutral-soft">
              « {ouvrageToDelete.titre} » sera supprimé s’il ne possède aucun exemplaire ni réservation.
            </p>
          </div>
          {deleteError && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm text-on-danger-soft">{deleteError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOuvrageToDelete(null)} disabled={deleting} className={`${BTN} border border-outline-strong text-primary hover:bg-surface-container-low`}>Annuler</button>
            <button type="button" onClick={() => void deleteOuvrage()} disabled={deleting} className={`${BTN} bg-danger text-on-danger hover:opacity-90 disabled:opacity-50`}>
              {deleting && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {deleting ? 'Suppression…' : 'Supprimer'}
            </button>
          </div>
        </Modal>
      )}

      {modalOpen && staff && (
        <Modal title="Nouvel ouvrage" onClose={() => setModalOpen(false)}>
          <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={createOuvrage}>
            <div className="sm:col-span-2"><CoverUploadField file={coverFile} title={titre || 'Nouvel ouvrage'} onChange={setCoverFile} /></div>
            <Field label="Titre principal *" wide>
              <input type="text" required value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ex. Architecture des systèmes distribués" className={FIELD} />
            </Field>
            <Field label="ISBN (unique)">
              <input type="text" value={isbn} onChange={(e) => setIsbn(e.target.value)} placeholder="978-2-10-000000-0" className={FIELD} />
            </Field>
            <Field label="Classification">
              <input type="text" value={classification} onChange={(e) => setClassification(e.target.value)} placeholder="005.4" className={FIELD} />
            </Field>
            <Field label="Domaine / Discipline">
              <input type="text" value={newDomaine} onChange={(e) => setNewDomaine(e.target.value)} placeholder="Informatique" className={FIELD} />
            </Field>
            <Field label="Langue">
              <input type="text" value={newLangue} onChange={(e) => setNewLangue(e.target.value)} className={FIELD} />
            </Field>
            <Field label="Auteur principal" wide>
              <select value={idAuteur} onChange={(e) => setIdAuteur(e.target.value)} className={FIELD}>
                <option value="">Sélectionner un auteur (optionnel)</option>
                {auteurs.map((a) => <option key={a.id} value={a.id}>{a.prenomAuteur} {a.nomAuteur}</option>)}
              </select>
            </Field>
            <div className="flex justify-end gap-2 border-t border-outline pt-4 sm:col-span-2">
              <button type="button" onClick={() => setModalOpen(false)} className={`${BTN} border border-outline-strong text-primary hover:bg-surface-container-low`}>Annuler</button>
              <button type="submit" className={`${BTN} bg-accent text-on-accent hover:opacity-90`}>Enregistrer l’ouvrage</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}