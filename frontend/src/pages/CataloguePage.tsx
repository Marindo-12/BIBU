
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileUp,
  LayoutGrid,
  LibraryBig,
  List,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  ArrowUpDown,
  SlidersHorizontal,
} from 'lucide-react'

import {
  apiDelete,
  apiGet,
  apiPost,
  apiUploadCover,
} from '../api'

import { BookCover } from '../components/BookCover'
import { ModalShell } from '../components/ModalShell'
import { CoverUploadField } from '../components/CoverUploadField'
import { ImportOuvragesModal } from '../components/ImportOuvragesModal'

import type { BookshelfBook } from '../components/ui/beui-bookshelf'
import type { Auteur, Ouvrage, SessionUser } from '../types'

// Chargement différé de l'étagère 3D
const Bookshelf = lazy(() =>
  import('../components/ui/beui-bookshelf').then(
    ({ Bookshelf: Component }) => ({ default: Component })
  )
)

// ======================================================
// TYPES
// ======================================================

interface CataloguePageProps {
  role: SessionUser['role']
  initialQuery?: string
  onOpenOuvrage: (id: number) => void
  onEditOuvrage?: (id: number) => void
}

type ViewMode = 'table' | 'cards' | 'shelf'

type SortField =
  | 'titre'
  | 'auteur'
  | 'annee'
  | 'disponibilite'
  | 'emprunts'

type SortDirection = 'asc' | 'desc'

interface CatalogueFilters {
  query: string
  letter: string
  domaine: string
  auteur: string
  langue: string
  disponibilite: string
  editeur: string
  annee: string
}

// ======================================================
// CONSTANTS
// ======================================================

const PAGE_SIZE = 12

const ALPHABET = [
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  '#',
]

const SHELF_COLORS = [
  '#1F4D7A',
  '#16845B',
  '#8B3A45',
  '#72543A',
  '#405B52',
  '#584A76',
  '#9A652E',
  '#315C79',
]

const VIEWS: {
  id: ViewMode
  label: string
  Icon: typeof List
}[] = [
  { id: 'table', label: 'Tableau', Icon: List },
  { id: 'cards', label: 'Cartes', Icon: LayoutGrid },
  { id: 'shelf', label: 'Étagère', Icon: LibraryBig },
]

const DEFAULT_FILTERS: CatalogueFilters = {
  query: '',
  letter: 'ALL',
  domaine: 'ALL',
  auteur: 'ALL',
  langue: 'ALL',
  disponibilite: 'ALL',
  editeur: 'ALL',
  annee: 'ALL',
}

// ======================================================
// STYLES
// ======================================================

const FIELD =
  'h-10 w-full rounded-lg border border-outline-strong bg-surface px-3 text-sm text-on-surface outline-none transition-colors focus:border-accent focus:ring-1 focus:ring-accent'

const CARD =
  'rounded-2xl border border-outline bg-surface shadow-sm'

const BTN =
  'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'

// ======================================================
// UTILITIES
// ======================================================

function normalize(value?: string | number | null): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .trim()
}

function getInitial(title: string): string {
  const first = normalize(title).charAt(0).toUpperCase()

  return /^[A-Z]$/.test(first) ? first : '#'
}

function getAuthorName(author: Auteur): string {
  return `${author.prenomAuteur ?? ''} ${author.nomAuteur ?? ''}`.trim()
}

function getSortValue(
  ouvrage: Ouvrage,
  field: SortField
): string | number {
  switch (field) {
    case 'titre':
      return normalize(ouvrage.titre)

    case 'auteur':
      return normalize(ouvrage.auteursLabel)

    case 'annee':
      return Number(ouvrage.anneePublication) || 0

    case 'disponibilite':
      return ouvrage.disponibles

    case 'emprunts':
      return ouvrage.nbEmprunts

    default:
      return ''
  }
}

function toShelfBook(ouvrage: Ouvrage): BookshelfBook {
  const seed = `${ouvrage.domaine ?? ''}${ouvrage.id}`

  const colorIndex = [...seed].reduce(
    (sum, char) => sum + char.charCodeAt(0),
    0
  ) % SHELF_COLORS.length

  return {
    id: String(ouvrage.id),
    title: ouvrage.titre,
    author: ouvrage.auteursLabel || undefined,
    color: SHELF_COLORS[colorIndex],
    coverImage: ouvrage.couvertureUrl || undefined,
    thickness: 34 + (ouvrage.id % 5) * 4,
  }
}

// ======================================================
// SMALL COMPONENTS
// ======================================================

function IconButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string
  onClick: () => void
  danger?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline transition-colors ${
        danger
          ? 'text-danger hover:bg-danger-soft'
          : 'text-primary hover:bg-surface-container-low'
      }`}
    >
      {children}
    </button>
  )
}

function Field({
  label,
  children,
  wide,
}: {
  label: string
  children: ReactNode
  wide?: boolean
}) {
  return (
    <label
      className={`flex flex-col gap-1.5 ${
        wide ? 'sm:col-span-2' : ''
      }`}
    >
      <span className="text-sm font-medium text-on-surface">
        {label}
      </span>
      {children}
    </label>
  )
}

function Availability({ ouvrage }: { ouvrage: Ouvrage }) {
  const available = ouvrage.disponibles > 0

  const percentage =
    ouvrage.total > 0
      ? Math.min(
          100,
          Math.round((ouvrage.disponibles / ouvrage.total) * 100)
        )
      : 0

  return (
    <div className="flex min-w-[140px] flex-col gap-1.5">
      <span
        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
          available
            ? 'bg-success-soft text-on-success-soft'
            : 'bg-warning-soft text-on-warning-soft'
        }`}
      >
        {available ? (
          <CheckCircle2 className="h-3.5 w-3.5" />
        ) : (
          <Clock className="h-3.5 w-3.5" />
        )}

        {ouvrage.disponibles} / {ouvrage.total} disponibles
      </span>

      <div className="h-1.5 overflow-hidden rounded-full bg-surface-container-low">
        <div
          className={`h-full rounded-full ${
            available ? 'bg-success' : 'bg-warning'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {!available && ouvrage.nbReservationsActives > 0 && (
        <span className="text-xs text-on-neutral-soft">
          {ouvrage.nbReservationsActives} réservation(s) en attente
        </span>
      )}
    </div>
  )
}

function EmptyState({
  isEmpty,
  reset,
}: {
  isEmpty: boolean
  reset: () => void
}) {
  return (
    <div className="px-6 py-16 text-center">
      <LibraryBig className="mx-auto mb-3 h-10 w-10 text-on-neutral-soft" />

      <p className="font-semibold text-on-surface">
        {isEmpty
          ? 'Le catalogue est encore vide.'
          : 'Aucun ouvrage trouvé.'}
      </p>

      <p className="mt-1 text-sm text-on-neutral-soft">
        {isEmpty
          ? 'Ajoutez votre premier ouvrage pour commencer.'
          : 'Essayez de modifier vos critères de recherche.'}
      </p>

      {!isEmpty && (
        <button
          type="button"
          onClick={reset}
          className="mt-4 text-sm font-semibold text-accent hover:underline"
        >
          Réinitialiser les filtres
        </button>
      )}
    </div>
  )
}

function Modal({
  title,
  onClose,
  children,
  size = 'max-w-2xl',
  alert = false,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  size?: string
  alert?: boolean
}) {
  return (
    <ModalShell
      title={title}
      onClose={onClose}
      role={alert ? 'alertdialog' : 'dialog'}
      size={size}
    >
      <header className="flex items-center justify-between gap-4">
        <h2 className="font-headline text-headline-sm text-primary">
          {title}
        </h2>

        <IconButton label="Fermer" onClick={onClose}>
          <X className="h-4 w-4" />
        </IconButton>
      </header>

      {children}
    </ModalShell>
  )
}

// ======================================================
// MAIN PAGE
// ======================================================

export function CataloguePage({
  role,
  initialQuery = '',
  onOpenOuvrage,
  onEditOuvrage,
}: CataloguePageProps) {

  // ----------------------------------------------------
  // DATA
  // ----------------------------------------------------

  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [auteurs, setAuteurs] = useState<Auteur[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // ----------------------------------------------------
  // FILTERS
  // ----------------------------------------------------

  const [filters, setFilters] = useState<CatalogueFilters>({
    ...DEFAULT_FILTERS,
    query: initialQuery,
  })

  const [showAdvancedFilters, setShowAdvancedFilters] =
    useState(false)

  // ----------------------------------------------------
  // DISPLAY
  // ----------------------------------------------------

  const [viewMode, setViewMode] = useState<ViewMode>('table')

  const [sortField, setSortField] =
    useState<SortField>('titre')

  const [sortDirection, setSortDirection] =
    useState<SortDirection>('asc')

  const [shelfPage, setShelfPage] = useState(0)

  const [selectedShelfId, setSelectedShelfId] =
    useState<string | null>(null)

  // ----------------------------------------------------
  // MODALS
  // ----------------------------------------------------

  const [modalOpen, setModalOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)

  const [ouvrageToDelete, setOuvrageToDelete] =
    useState<Ouvrage | null>(null)

  const [deleting, setDeleting] = useState(false)
  const [saving, setSaving] = useState(false)

  const [deleteError, setDeleteError] =
    useState<string | null>(null)

  // ----------------------------------------------------
  // CREATE FORM
  // ----------------------------------------------------

  const [titre, setTitre] = useState('')
  const [isbn, setIsbn] = useState('')
  const [classification, setClassification] = useState('')
  const [newDomaine, setNewDomaine] = useState('')
  const [newLangue, setNewLangue] = useState('Français')
  const [idAuteur, setIdAuteur] = useState('')
  const [dureeEmpruntJours, setDureeEmpruntJours] = useState(14)
  const [coverFile, setCoverFile] = useState<File | null>(null)

  const staff = role !== 'ADHERENT'

  // ====================================================
  // API
  // ====================================================

  const loadCatalogue = useCallback(async () => {
    try {
      const [ouvragesData, auteursData] = await Promise.all([
        apiGet<Ouvrage[]>('/api/ouvrages'),
        apiGet<Auteur[]>('/api/auteurs'),
      ])

      setOuvrages(ouvragesData ?? [])
      setAuteurs(auteursData ?? [])
      setError(null)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger le catalogue.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  const refresh = useCallback(() => {
    setLoading(true)
    void loadCatalogue()
  }, [loadCatalogue])

  useEffect(() => {
    void loadCatalogue()
  }, [loadCatalogue])

  // ====================================================
  // FILTER HELPERS
  // ====================================================

  const updateFilter = useCallback(
    <K extends keyof CatalogueFilters>(
      key: K,
      value: CatalogueFilters[K]
    ) => {
      setFilters(previous => ({
        ...previous,
        [key]: value,
      }))
    },
    []
  )

  const resetFilters = useCallback(() => {
    setFilters({
      ...DEFAULT_FILTERS,
      query: initialQuery,
    })
  }, [initialQuery])

  // ====================================================
  // DYNAMIC FILTER OPTIONS
  // ====================================================

  const filterOptions = useMemo(() => {
    const unique = (values: (string | number | null | undefined)[]) =>
      [...new Set(
        values
          .map(value => String(value ?? '').trim())
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b, 'fr'))

    return {
      domaines: unique(ouvrages.map(o => o.domaine)),
      langues: unique(ouvrages.map(o => o.langue)),
      editeurs: unique(ouvrages.map(o => o.editeur)),
      annees: unique(ouvrages.map(o => o.anneePublication))
        .sort((a, b) => Number(b) - Number(a)),
      auteurs: auteurs
        .map(getAuthorName)
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, 'fr')),
    }
  }, [ouvrages, auteurs])

  // ====================================================
  // MAIN FILTERING LOGIC
  // ====================================================

  const filteredOuvrages = useMemo(() => {
    const search = normalize(filters.query)

    return ouvrages.filter(ouvrage => {

      // 1. Global search
      if (search) {
        const searchableContent = [
          ouvrage.titre,
          ouvrage.sousTitre,
          ouvrage.auteursLabel,
          ouvrage.isbn,
          ouvrage.classification,
          ouvrage.domaine,
          ouvrage.langue,
          ouvrage.editeur,
          ouvrage.anneePublication,
        ]
          .map(normalize)
          .join(' ')

        if (!searchableContent.includes(search)) {
          return false
        }
      }

      // 2. Alphabetical filter (title)
      if (
        filters.letter !== 'ALL' &&
        getInitial(ouvrage.titre) !== filters.letter
      ) {
        return false
      }

      // 3. Domain
      if (
        filters.domaine !== 'ALL' &&
        ouvrage.domaine !== filters.domaine
      ) {
        return false
      }

      // 4. Author
      if (
        filters.auteur !== 'ALL' &&
        !normalize(ouvrage.auteursLabel).includes(
          normalize(filters.auteur)
        )
      ) {
        return false
      }

      // 5. Language
      if (
        filters.langue !== 'ALL' &&
        ouvrage.langue !== filters.langue
      ) {
        return false
      }

      // 6. Availability
      if (
        filters.disponibilite === 'DISPO' &&
        ouvrage.disponibles <= 0
      ) {
        return false
      }

      if (
        filters.disponibilite === 'INDISPO' &&
        ouvrage.disponibles > 0
      ) {
        return false
      }

      // 7. Publisher
      if (
        filters.editeur !== 'ALL' &&
        ouvrage.editeur !== filters.editeur
      ) {
        return false
      }

      // 8. Publication year
      if (
        filters.annee !== 'ALL' &&
        String(ouvrage.anneePublication ?? '') !== filters.annee
      ) {
        return false
      }

      return true
    })
  }, [ouvrages, filters])

  // ====================================================
  // SORTING
  // ====================================================

  const sortedOuvrages = useMemo(() => {
    return [...filteredOuvrages].sort((a, b) => {
      const left = getSortValue(a, sortField)
      const right = getSortValue(b, sortField)

      let result = 0

      if (typeof left === 'number' && typeof right === 'number') {
        result = left - right
      } else {
        result = String(left).localeCompare(
          String(right),
          'fr',
          { sensitivity: 'base' }
        )
      }

      return sortDirection === 'asc' ? result : -result
    })
  }, [filteredOuvrages, sortField, sortDirection])

  // ====================================================
  // ALPHABET COUNTS
  // ====================================================

  const letterCounts = useMemo(() => {
    const counts: Record<string, number> = {}

    for (const ouvrage of ouvrages) {
      const letter = getInitial(ouvrage.titre)
      counts[letter] = (counts[letter] ?? 0) + 1
    }

    return counts
  }, [ouvrages])

  // ====================================================
  // SHELF
  // ====================================================

  const shelfPageCount = Math.max(
    1,
    Math.ceil(sortedOuvrages.length / PAGE_SIZE)
  )

  const shelfOuvrages = sortedOuvrages.slice(
    shelfPage * PAGE_SIZE,
    (shelfPage + 1) * PAGE_SIZE
  )

  const shelfBooks = useMemo(
    () => shelfOuvrages.map(toShelfBook),
    [shelfOuvrages]
  )

  const selectedShelfBook = shelfOuvrages.find(
    ouvrage => String(ouvrage.id) === selectedShelfId
  )

  useEffect(() => {
    setShelfPage(0)
    setSelectedShelfId(null)
  }, [sortedOuvrages])

  // ====================================================
  // CREATE
  // ====================================================

  function resetCreateForm() {
    setTitre('')
    setIsbn('')
    setClassification('')
    setNewDomaine('')
    setNewLangue('Français')
    setIdAuteur('')
    setDureeEmpruntJours(14)
    setCoverFile(null)
  }

  async function createOuvrage(event: FormEvent) {
    event.preventDefault()

    setSaving(true)
    setError(null)

    try {
      const couvertureUrl = coverFile
        ? (await apiUploadCover(coverFile)).url
        : null

      await apiPost('/api/ouvrages', {
        titre: titre.trim(),
        isbn: isbn.trim(),
        classification: classification.trim(),
        domaine: newDomaine.trim(),
        langue: newLangue,
        idAuteur: idAuteur ? Number(idAuteur) : undefined,
        couvertureUrl,
        dureeEmpruntJours,
      })

      resetCreateForm()
      setModalOpen(false)
      refresh()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible d’enregistrer cet ouvrage.'
      )
    } finally {
      setSaving(false)
    }
  }

  // ====================================================
  // DELETE
  // ====================================================

  async function deleteOuvrage() {
    if (!ouvrageToDelete) return

    setDeleting(true)
    setDeleteError(null)

    try {
      await apiDelete(`/api/ouvrages/${ouvrageToDelete.id}`)

      setOuvrageToDelete(null)
      refresh()
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'Impossible de supprimer cet ouvrage.'
      )
    } finally {
      setDeleting(false)
    }
  }

  // ====================================================
  // RENDER HELPERS
  // ====================================================

  function renderActions(ouvrage: Ouvrage) {
    return (
      <div className="flex items-center gap-1.5">
        <IconButton
          label={`Consulter ${ouvrage.titre}`}
          onClick={() => onOpenOuvrage(ouvrage.id)}
        >
          <Eye className="h-4 w-4" />
        </IconButton>

        {staff && (
          <>
            <IconButton
              label={`Modifier ${ouvrage.titre}`}
              onClick={() => onEditOuvrage?.(ouvrage.id)}
            >
              <Pencil className="h-4 w-4" />
            </IconButton>

            <IconButton
              label={`Supprimer ${ouvrage.titre}`}
              danger
              onClick={() => {
                setDeleteError(null)
                setOuvrageToDelete(ouvrage)
              }}
            >
              <Trash2 className="h-4 w-4" />
            </IconButton>
          </>
        )}
      </div>
    )
  }

  // ====================================================
  // TABLE VIEW
  // ====================================================

  function renderTable() {
    return (
      <section className={`${CARD} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-start">
            <thead className="bg-surface-container-low">
              <tr className="text-xs font-semibold uppercase tracking-wide text-on-neutral-soft">
                <th className="px-5 py-4 text-start">Ouvrage</th>
                <th className="px-4 py-4 text-start">Références</th>
                <th className="px-4 py-4 text-start">Domaine</th>
                <th className="px-4 py-4 text-start">Disponibilité</th>
                <th className="px-5 py-4 text-end">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-outline">
              {sortedOuvrages.map(ouvrage => (
                <tr
                  key={ouvrage.id}
                  className="transition-colors hover:bg-surface-container-low"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <BookCover
                        src={ouvrage.couvertureUrl}
                        alt={`Couverture ${ouvrage.titre}`}
                        className="h-16 w-12 shrink-0 rounded-md border border-outline object-cover"
                      />

                      <div className="min-w-0 max-w-[280px]">
                        <button
                          type="button"
                          onClick={() => onOpenOuvrage(ouvrage.id)}
                          className="line-clamp-2 text-start text-sm font-semibold text-primary hover:underline"
                        >
                          {ouvrage.titre}
                        </button>

                        <p className="mt-1 text-xs text-on-neutral-soft">
                          {ouvrage.auteursLabel || 'Auteur non renseigné'}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3 text-xs text-on-neutral-soft">
                    <p>
                      <span className="text-on-surface">ISBN :</span>{' '}
                      {ouvrage.isbn || '—'}
                    </p>

                    <p className="mt-1">
                      {[
                        ouvrage.editeur,
                        ouvrage.anneePublication,
                        ouvrage.langue,
                      ]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </p>

                    <p className="mt-1">
                      <span className="text-on-surface">Cote :</span>{' '}
                      {ouvrage.classification || '—'}
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    <span className="rounded-full bg-surface-container-low px-2.5 py-1 text-xs font-medium">
                      {ouvrage.domaine || 'Non renseigné'}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <Availability ouvrage={ouvrage} />
                    <p className="mt-2 text-xs text-on-neutral-soft">
                      {ouvrage.nbEmprunts} emprunt{ouvrage.nbEmprunts === 1 ? '' : 's'}
                    </p>
                  </td>

                  <td className="px-5 py-3">
                    <div className="flex justify-end">
                      {renderActions(ouvrage)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    )
  }

  // ====================================================
  // GRID VIEW
  // ====================================================

  function renderGrid() {
    return (
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {sortedOuvrages.map(ouvrage => (
          <article
            key={ouvrage.id}
            className={`${CARD} group flex flex-col overflow-hidden transition-shadow hover:shadow-md`}
          >
            <button
              type="button"
              onClick={() => onOpenOuvrage(ouvrage.id)}
              className="relative block"
              aria-label={`Consulter ${ouvrage.titre}`}
            >
              <BookCover
                src={ouvrage.couvertureUrl}
                alt={`Couverture ${ouvrage.titre}`}
                className="aspect-[4/3] w-full border-b border-outline object-cover"
              />

              {ouvrage.domaine && (
                <span className="absolute start-3 top-3 rounded-full bg-surface px-2.5 py-1 text-xs font-medium shadow-sm">
                  {ouvrage.domaine}
                </span>
              )}
            </button>

            <div className="flex flex-1 flex-col gap-3 p-4">
              <div className="flex-1">
                <button
                  type="button"
                  onClick={() => onOpenOuvrage(ouvrage.id)}
                  className="line-clamp-2 text-start font-title text-title-md text-primary hover:underline"
                >
                  {ouvrage.titre}
                </button>

                <p className="mt-1 text-sm text-on-neutral-soft">
                  {ouvrage.auteursLabel || 'Auteur non renseigné'}
                </p>

                <p className="mt-1 text-xs text-on-neutral-soft">
                  {[ouvrage.editeur, ouvrage.anneePublication]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>

              <Availability ouvrage={ouvrage} />
              <p className="text-xs text-on-neutral-soft">
                {ouvrage.nbEmprunts} emprunt{ouvrage.nbEmprunts === 1 ? '' : 's'}
              </p>

              <div className="border-t border-outline pt-3">
                {renderActions(ouvrage)}
              </div>
            </div>
          </article>
        ))}
      </section>
    )
  }

  // ====================================================
  // 3D SHELF VIEW
  // ====================================================

  function renderShelf() {
    return (
      <section className={`${CARD} overflow-hidden`}>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline p-5">
          <div>
            <h2 className="font-headline text-headline-sm text-primary">
              Étagère des ouvrages
            </h2>

            <p className="text-sm text-on-neutral-soft">
              Sélectionnez un ouvrage pour consulter ses informations.
            </p>
          </div>

          {shelfPageCount > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={shelfPage === 0}
                onClick={() => {
                  setShelfPage(page => page - 1)
                  setSelectedShelfId(null)
                }}
                className={`${BTN} border border-outline text-primary`}
              >
                Précédente
              </button>

              <span className="text-xs tabular-nums text-on-neutral-soft">
                {shelfPage + 1} / {shelfPageCount}
              </span>

              <button
                type="button"
                disabled={shelfPage >= shelfPageCount - 1}
                onClick={() => {
                  setShelfPage(page => page + 1)
                  setSelectedShelfId(null)
                }}
                className={`${BTN} border border-outline text-primary`}
              >
                Suivante
              </button>
            </div>
          )}
        </header>

        <div className="overflow-x-auto px-4 pt-4">
          <Suspense
            fallback={
              <div className="flex h-[344px] items-center justify-center text-sm text-on-neutral-soft">
                Chargement de l'étagère...
              </div>
            }
          >
            <Bookshelf
              books={shelfBooks}
              value={selectedShelfId}
              onValueChange={setSelectedShelfId}
              height={280}
              labels={{
                label: 'Étagère des ouvrages',
                book: '{title}',
                bookWithAuthor: '{title}, de {author}',
              }}
              className="min-w-[420px]"
            />
          </Suspense>
        </div>

        <div
          className="border-t border-outline bg-surface-container-low px-5 py-4"
          aria-live="polite"
        >
          {selectedShelfBook ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="truncate font-headline text-headline-sm text-primary">
                  {selectedShelfBook.titre}
                </h3>

                <p className="mt-1 text-sm text-on-neutral-soft">
                  {selectedShelfBook.auteursLabel || 'Auteur non renseigné'}
                  {' · '}
                  {selectedShelfBook.domaine || 'Domaine non renseigné'}
                  {' · '}
                  {selectedShelfBook.disponibles} / {selectedShelfBook.total} disponibles
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenOuvrage(selectedShelfBook.id)}
                className={`${BTN} bg-primary text-on-primary`}
              >
                Consulter la fiche
              </button>
            </div>
          ) : (
            <p className="text-sm text-on-neutral-soft">
              Choisissez un ouvrage pour afficher ses informations.
            </p>
          )}
        </div>
      </section>
    )
  }

  // ====================================================
  // PAGE RENDER
  // ====================================================

  return (
    <div className="space-y-5">

      {/* HEADER */}

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">
            Catalogue
          </h1>

          <p className="mt-1 text-sm text-on-neutral-soft">
            Explorez et découvrez les ressources de la bibliothèque.
          </p>
        </div>

        {staff && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className={`${BTN} border border-outline-strong text-primary hover:bg-surface-container-low`}
            >
              <FileUp className="h-4 w-4" />
              Importer
            </button>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className={`${BTN} bg-accent text-on-accent hover:opacity-90`}
            >
              <Plus className="h-4 w-4" />
              Ajouter un ouvrage
            </button>
          </div>
        )}
      </header>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-danger-soft px-4 py-3 text-sm text-on-danger-soft"
        >
          <span>{error}</span>

          <button
            type="button"
            onClick={refresh}
            className="font-semibold underline"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* UNIFIED FILTER TOOLBAR */}

      <section className={`${CARD} space-y-4 p-4`}>

        {/* SEARCH + VIEW */}

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" />

            <input
              type="search"
              value={filters.query}
              onChange={e => updateFilter('query', e.target.value)}
              placeholder="Rechercher un titre, auteur, ISBN, éditeur..."
              aria-label="Rechercher dans le catalogue"
              className={`${FIELD} h-11 ps-10`}
            />
          </div>

          <div
            role="group"
            aria-label="Mode d'affichage"
            className="inline-flex rounded-xl bg-surface-container-low p-1"
          >
            {VIEWS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={viewMode === id}
                onClick={() => setViewMode(id)}
                className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${
                  viewMode === id
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-on-neutral-soft hover:text-on-surface'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ALPHABETICAL FILTER */}

        
{/* ALPHABETICAL FILTER + FILTER POPOVER */}

<div className="border-t border-outline pt-3">
  <div className="mb-2 flex items-center justify-between">
    <span className="text-xs font-semibold text-on-neutral-soft">
      INDEX ALPHABÉTIQUE
    </span>

    <button
      type="button"
      onClick={() => setShowAdvancedFilters(value => !value)}
      aria-label="Afficher les filtres du catalogue"
      aria-expanded={showAdvancedFilters}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline text-primary transition-colors hover:bg-surface-container-low"
    >
      <SlidersHorizontal className="h-4 w-4" />

      {[
        filters.domaine,
        filters.auteur,
        filters.langue,
        filters.disponibilite,
        filters.editeur,
        filters.annee,
      ].filter(value => value !== 'ALL').length > 0 && (
        <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-on-accent">
          {[
            filters.domaine,
            filters.auteur,
            filters.langue,
            filters.disponibilite,
            filters.editeur,
            filters.annee,
          ].filter(value => value !== 'ALL').length}
        </span>
      )}
    </button>
  </div>

  <div className="flex flex-wrap items-center gap-1">
    <button
      type="button"
      onClick={() => updateFilter('letter', 'ALL')}
      aria-pressed={filters.letter === 'ALL'}
      className={`h-9 rounded-lg px-3 text-xs font-semibold ${
        filters.letter === 'ALL'
          ? 'bg-primary text-on-primary'
          : 'text-on-neutral-soft hover:bg-surface-container-low'
      }`}
    >
      TOUS
    </button>

    {ALPHABET.map(letter => {
      const active = filters.letter === letter
      const count = letterCounts[letter] ?? 0

      return (
        <button
          key={letter}
          type="button"
          disabled={count === 0}
          onClick={() => updateFilter('letter', letter)}
          aria-pressed={active}
          className={`h-9 min-w-7 rounded-lg px-1.5 text-xs font-semibold transition-colors ${
            active
              ? 'bg-accent text-on-accent'
              : count > 0
                ? 'text-on-surface hover:bg-surface-container-low'
                : 'cursor-not-allowed text-on-neutral-soft opacity-30'
          }`}
        >
          {letter}
        </button>
      )
    })}
  </div>

  {/* FILTER PANEL */}

  {showAdvancedFilters && (
    <div className="mt-3 rounded-xl border border-outline bg-surface p-4 shadow-lg">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-primary">
            Filtres du catalogue
          </h3>
          <p className="text-xs text-on-neutral-soft">
            Combinez plusieurs critères de recherche.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdvancedFilters(false)}
          className="rounded-lg p-2 hover:bg-surface-container-low"
          aria-label="Fermer les filtres"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Domaine">
          <select
            value={filters.domaine}
            onChange={e => updateFilter('domaine', e.target.value)}
            className={FIELD}
          >
            <option value="ALL">Tous les domaines</option>
            {filterOptions.domaines.map(value => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </Field>

        <Field label="Auteur">
          <select
            value={filters.auteur}
            onChange={e => updateFilter('auteur', e.target.value)}
            className={FIELD}
          >
            <option value="ALL">Tous les auteurs</option>
            {filterOptions.auteurs.map(value => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </Field>

        <Field label="Langue">
          <select
            value={filters.langue}
            onChange={e => updateFilter('langue', e.target.value)}
            className={FIELD}
          >
            <option value="ALL">Toutes les langues</option>
            {filterOptions.langues.map(value => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </Field>

        <Field label="Disponibilité">
          <select
            value={filters.disponibilite}
            onChange={e => updateFilter('disponibilite', e.target.value)}
            className={FIELD}
          >
            <option value="ALL">Toutes disponibilités</option>
            <option value="DISPO">Disponibles</option>
            <option value="INDISPO">Indisponibles</option>
          </select>
        </Field>

        <Field label="Éditeur">
          <select
            value={filters.editeur}
            onChange={e => updateFilter('editeur', e.target.value)}
            className={FIELD}
          >
            <option value="ALL">Tous les éditeurs</option>
            {filterOptions.editeurs.map(value => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </Field>

        <Field label="Année de publication">
          <select
            value={filters.annee}
            onChange={e => updateFilter('annee', e.target.value)}
            className={FIELD}
          >
            <option value="ALL">Toutes les années</option>
            {filterOptions.annees.map(value => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-outline pt-3">
        <button
          type="button"
          onClick={resetFilters}
          className="text-sm font-semibold text-on-neutral-soft hover:text-primary"
        >
          Réinitialiser
        </button>

        <button
          type="button"
          onClick={() => setShowAdvancedFilters(false)}
          className={`${BTN} bg-primary text-on-primary`}
        >
          Afficher {filteredOuvrages.length} résultat(s)
        </button>
      </div>
    </div>
  )}
</div>


        {/* ADVANCED FILTERS */}

        {showAdvancedFilters && (
          <div className="grid grid-cols-1 gap-3 border-t border-outline pt-4 sm:grid-cols-3">

            <Field label="Éditeur">
              <select
                value={filters.editeur}
                onChange={e => updateFilter('editeur', e.target.value)}
                className={FIELD}
              >
                <option value="ALL">Tous les éditeurs</option>
                {filterOptions.editeurs.map(value => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </Field>

            <Field label="Année de publication">
              <select
                value={filters.annee}
                onChange={e => updateFilter('annee', e.target.value)}
                className={FIELD}
              >
                <option value="ALL">Toutes les années</option>
                {filterOptions.annees.map(value => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </Field>

            <Field label="Trier par">
              <select
                value={sortField}
                onChange={e => {
                  const field = e.target.value as SortField
                  setSortField(field)
                  if (field === 'emprunts') setSortDirection('desc')
                }}
                className={FIELD}
              >
                <option value="titre">Titre</option>
                <option value="auteur">Auteur</option>
                <option value="annee">Année</option>
                <option value="disponibilite">Disponibilité</option>
                <option value="emprunts">Nombre d’emprunts</option>
              </select>
            </Field>
          </div>
        )}

        {/* ACTIVE FILTER SUMMARY + SORT */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline pt-3">
          <p className="text-sm text-on-neutral-soft">
            <strong className="text-on-surface">
              {sortedOuvrages.length}
            </strong>{' '}
            ouvrage(s) trouvé(s)
            {sortedOuvrages.length !== ouvrages.length && (
              <> sur {ouvrages.length}</>
            )}
          </p>

          <button
            type="button"
            onClick={() =>
              setSortDirection(direction =>
                direction === 'asc' ? 'desc' : 'asc'
              )
            }
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-on-neutral-soft hover:bg-surface-container-low"
          >
            <ArrowUpDown className="h-4 w-4" />
            {sortDirection === 'asc' ? 'Ordre croissant' : 'Ordre décroissant'}
          </button>
        </div>
      </section>

      {/* LOADING */}

      {loading && ouvrages.length === 0 ? (
        <div
          role="status"
          className={`${CARD} flex min-h-48 items-center justify-center gap-3 text-on-neutral-soft`}
        >
          <LoaderCircle className="h-5 w-5 animate-spin" />
          Chargement du catalogue...
        </div>
      ) : sortedOuvrages.length === 0 ? (
        <section className={CARD}>
          <EmptyState
            isEmpty={ouvrages.length === 0}
            reset={resetFilters}
          />
        </section>
      ) : (
        <>
          {/* ONE VIEW AT A TIME */}

          {viewMode === 'table' && renderTable()}

          {viewMode === 'cards' && renderGrid()}

          {viewMode === 'shelf' && renderShelf()}

          {loading && (
            <p className="text-center text-xs text-on-neutral-soft">
              Actualisation du catalogue...
            </p>
          )}
        </>
      )}

      {/* IMPORT MODAL */}

      {importOpen && staff && (
        <ImportOuvragesModal
          existingOuvrages={ouvrages}
          onClose={() => setImportOpen(false)}
          onImported={refresh}
          role={role}
        />
      )}

      {/* DELETE MODAL */}

      {ouvrageToDelete && (
        <Modal
          title="Supprimer cet ouvrage ?"
          alert
          size="max-w-md"
          onClose={() => !deleting && setOuvrageToDelete(null)}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />

            <p className="text-sm text-on-neutral-soft">
              « {ouvrageToDelete.titre} » sera supprimé s'il ne possède
              aucun exemplaire ni réservation.
            </p>
          </div>

          {deleteError && (
            <p role="alert" className="mt-3 rounded-lg bg-danger-soft p-3 text-sm text-on-danger-soft">
              {deleteError}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setOuvrageToDelete(null)}
              className={`${BTN} border border-outline-strong text-primary`}
            >
              Annuler
            </button>

            <button
              type="button"
              disabled={deleting}
              onClick={() => void deleteOuvrage()}
              className={`${BTN} bg-danger text-on-danger`}
            >
              {deleting && (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              )}
              {deleting ? 'Suppression...' : 'Supprimer'}
            </button>
          </div>
        </Modal>
      )}

      {/* CREATE MODAL */}

      {modalOpen && staff && (
        <Modal
          title="Ajouter un ouvrage"
          onClose={() => !saving && setModalOpen(false)}
        >
          <form
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            onSubmit={createOuvrage}
          >
            <div className="sm:col-span-2">
              <CoverUploadField
                file={coverFile}
                title={titre || 'Nouvel ouvrage'}
                onChange={setCoverFile}
              />
            </div>

            <Field label="Titre principal *" wide>
              <input
                required
                value={titre}
                onChange={e => setTitre(e.target.value)}
                placeholder="Ex. Architecture des systèmes distribués"
                className={FIELD}
              />
            </Field>

            <Field label="ISBN">
              <input
                value={isbn}
                onChange={e => setIsbn(e.target.value)}
                placeholder="978-2-10-000000-0"
                className={FIELD}
              />
            </Field>

            <Field label="Classification">
              <input
                value={classification}
                onChange={e => setClassification(e.target.value)}
                placeholder="005.4"
                className={FIELD}
              />
            </Field>

            <Field label="Domaine">
              <input
                value={newDomaine}
                onChange={e => setNewDomaine(e.target.value)}
                placeholder="Informatique"
                className={FIELD}
              />
            </Field>

            <Field label="Langue">
              <select
                value={newLangue}
                onChange={e => setNewLangue(e.target.value)}
                className={FIELD}
              >
                <option>Français</option>
                <option>Anglais</option>
                <option>Arabe</option>
                <option>Espagnol</option>
                <option>Autre</option>
              </select>
            </Field>

            <Field label="Durée d’emprunt (1 à 30 jours)">
              <input
                type="number"
                required
                min={1}
                max={30}
                value={dureeEmpruntJours}
                onChange={e => setDureeEmpruntJours(Math.max(1, Math.min(30, Number(e.target.value))))}
                className={FIELD}
              />
            </Field>

            <Field label="Auteur principal" wide>
              <select
                value={idAuteur}
                onChange={e => setIdAuteur(e.target.value)}
                className={FIELD}
              >
                <option value="">Sélectionner un auteur (optionnel)</option>

                {auteurs.map(author => (
                  <option key={author.id} value={author.id}>
                    {getAuthorName(author)}
                  </option>
                ))}
              </select>
            </Field>

            <div className="flex justify-end gap-2 border-t border-outline pt-4 sm:col-span-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className={`${BTN} border border-outline-strong text-primary`}
              >
                Annuler
              </button>

              <button
                type="submit"
                disabled={saving || !titre.trim()}
                className={`${BTN} bg-accent text-on-accent`}
              >
                {saving && (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                )}
                {saving ? 'Enregistrement...' : 'Enregistrer l’ouvrage'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
