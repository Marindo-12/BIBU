import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileUp,
  LibraryBig,
  LayoutGrid,
  List,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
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

const SHELF_COLORS = ['#1F4D7A', '#16845B', '#8B3A45', '#72543A', '#405B52', '#584A76', '#9A652E', '#315C79']
const SHELF_PAGE_SIZE = 12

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

export function CataloguePage({ role, initialQuery = '', onOpenOuvrage, onEditOuvrage }: CataloguePageProps) {
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [auteurs, setAuteurs] = useState<Auteur[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState(initialQuery)
  const [domaine, setDomaine] = useState('ALL')
  const [auteurFilter, setAuteurFilter] = useState('ALL')
  const [langue, setLangue] = useState('ALL')
  const [dispo, setDispo] = useState('ALL')
  const [viewMode, setViewMode] = useState<'table' | 'cards' | 'shelf'>('table')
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

  const load = useCallback(() => {
    Promise.all([
      apiGet<Ouvrage[]>('/api/ouvrages'),
      apiGet<Auteur[]>('/api/auteurs'),
    ])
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
        titre,
        isbn,
        classification,
        domaine: newDomaine,
        langue: newLangue,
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
      setDeleteError(deleteFailure instanceof Error
        ? deleteFailure.message
        : 'Impossible de supprimer cet ouvrage.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <section className="space-y-gutter-md rounded-md border border-outline bg-surface p-gutter-lg shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div>
            <p className="font-label text-label-sm uppercase tracking-wide text-on-neutral-soft">Fonds documentaire</p>
            <h1 className="mt-1 font-headline text-headline-lg text-primary">Catalogue des ouvrages</h1>
            <p className="mt-1 text-body-sm text-on-neutral-soft">
              Recherchez, consultez et gérez les notices bibliographiques de la bibliothèque.
            </p>
          </div>
          <span className="rounded-full bg-surface-container-low px-gutter-md py-gutter-xs font-label text-label-sm text-on-neutral-soft">
            {ouvrages.length} ouvrage(s)
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="relative flex-1 min-w-[280px] flex items-center">
            <span aria-hidden="true" className="absolute left-3.5 text-on-neutral-soft pointer-events-none flex items-center">
              <Search className="w-5 h-5" />
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher par titre, sous-titre, auteur, ISBN ou classification..."
              className="w-full h-11 pl-11 pr-gutter-md rounded-DEFAULT border border-outline-strong bg-surface text-on-surface font-body text-body-md focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-gutter-sm">
            <div className="inline-flex rounded-DEFAULT border border-outline p-0.5 bg-surface-container-low">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-gutter-sm h-9 rounded-sm font-label text-label-sm inline-flex items-center gap-gutter-xs ${
                  viewMode === 'table' ? 'bg-surface text-primary shadow-sm' : 'text-on-neutral-soft'
                }`}
              >
                <List className="w-4 h-4" aria-hidden="true" /> Tableau
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-gutter-sm h-9 rounded-sm font-label text-label-sm inline-flex items-center gap-gutter-xs ${
                  viewMode === 'cards' ? 'bg-surface text-primary shadow-sm' : 'text-on-neutral-soft'
                }`}
              >
                <LayoutGrid className="w-4 h-4" aria-hidden="true" /> Cartes
              </button>
              <button
                type="button"
                onClick={() => setViewMode('shelf')}
                aria-pressed={viewMode === 'shelf'}
                className={`px-gutter-sm h-9 rounded-sm font-label text-label-sm inline-flex items-center gap-gutter-xs ${
                  viewMode === 'shelf' ? 'bg-surface text-primary shadow-sm' : 'text-on-neutral-soft'
                }`}
              >
                <LibraryBig className="w-4 h-4" aria-hidden="true" /> Étagère 3D
              </button>
            </div>
            {role !== 'ADHERENT' && (
              <>
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="inline-flex h-11 items-center gap-gutter-sm rounded-md border border-outline-strong bg-surface px-gutter-md font-label text-label-md text-primary hover:bg-surface-container-low"
                >
                  <FileUp className="h-4 w-4" aria-hidden="true" />
                  <span>Importer des ouvrages</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex h-11 items-center gap-gutter-sm rounded-md bg-accent px-gutter-md font-label text-label-md text-on-accent transition-colors duration-state-change hover:opacity-90"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Ajouter un ouvrage</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
          <select
            aria-label="Filtrer par domaine"
            value={domaine}
            onChange={(e) => setDomaine(e.target.value)}
            className="h-10 px-gutter-sm rounded-DEFAULT border border-outline bg-background text-on-surface font-body text-body-md focus:border-accent focus:outline-none"
          >
            <option value="ALL">Tous les domaines</option>
            {domaines.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select
            aria-label="Filtrer par auteur"
            value={auteurFilter}
            onChange={(e) => setAuteurFilter(e.target.value)}
            className="h-10 px-gutter-sm rounded-DEFAULT border border-outline bg-background text-on-surface font-body text-body-md focus:border-accent focus:outline-none"
          >
            <option value="ALL">Tous les auteurs</option>
            {auteurs.map((a) => {
              const nomComplet = `${a.prenomAuteur} ${a.nomAuteur}`
              return <option key={a.id} value={nomComplet}>{nomComplet}</option>
            })}
          </select>
          <select
            aria-label="Filtrer par langue"
            value={langue}
            onChange={(e) => setLangue(e.target.value)}
            className="h-10 px-gutter-sm rounded-DEFAULT border border-outline bg-background text-on-surface font-body text-body-md focus:border-accent focus:outline-none"
          >
            <option value="ALL">Toutes les langues</option>
            {langues.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select
            aria-label="Filtrer par disponibilité"
            value={dispo}
            onChange={(e) => setDispo(e.target.value)}
            className="h-10 px-gutter-sm rounded-DEFAULT border border-outline bg-background text-on-surface font-body text-body-md focus:border-accent focus:outline-none"
          >
            <option value="ALL">Toute disponibilité</option>
            <option value="DISPO">Disponible uniquement</option>
            <option value="INDISPO">Indisponible (file d&apos;attente)</option>
          </select>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-DEFAULT bg-danger/5 px-gutter-md py-gutter-sm text-label-md text-on-danger-soft">
          <span>{error}</span>
          <button type="button" onClick={refresh} className="font-label underline">
            Réessayer
          </button>
        </div>
      )}

      {loading && ouvrages.length === 0 ? (
        <div role="status" className="flex min-h-48 items-center justify-center gap-gutter-sm rounded-md border border-outline bg-surface text-on-neutral-soft">
          <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
          Chargement du catalogue…
        </div>
      ) : viewMode === 'table' ? (
        <section className="bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
          <div className="max-h-[calc(100vh-22rem)] min-h-48 overflow-auto">
            <table className="w-full min-w-[1180px] table-fixed border-collapse text-left">
              <thead className="sticky top-0 z-10 border-b border-outline bg-surface-container-low shadow-sm">
                <tr>
                  <th scope="col" className="w-[25%] px-gutter-md py-gutter-sm font-label text-label-sm text-primary">Ouvrage</th>
                  <th scope="col" className="w-[15%] px-gutter-md py-gutter-sm font-label text-label-sm text-primary">Auteur(s)</th>
                  <th scope="col" className="w-[27%] px-gutter-md py-gutter-sm font-label text-label-sm text-primary">Informations bibliographiques</th>
                  <th scope="col" className="w-[11%] px-gutter-md py-gutter-sm font-label text-label-sm text-primary">Domaine</th>
                  <th scope="col" className="w-[12%] px-gutter-md py-gutter-sm font-label text-label-sm text-primary">Disponibilité</th>
                  <th scope="col" className="w-[10%] px-gutter-sm py-gutter-sm text-right font-label text-label-sm text-primary">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {filtered.map((o) => (
                  <tr key={o.id} className="h-28 transition-colors duration-state-change hover:bg-surface-container-low/70">
                    <td className="h-28 px-gutter-md py-gutter-sm">
                      <div className="flex h-full items-center gap-gutter-sm">
                        <BookCover
                          src={o.couvertureUrl}
                          alt={`Couverture ${o.titre}`}
                          className="h-16 w-12 shrink-0 rounded-sm border border-outline object-cover"
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenOuvrage(o.id)}
                            className="line-clamp-2 text-left font-label text-label-md text-primary hover:underline"
                          >
                            {o.titre}
                          </button>
                          {o.sousTitre && <p className="mt-0.5 line-clamp-1 text-label-sm text-on-neutral-soft">{o.sousTitre}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="h-28 px-gutter-md py-gutter-sm">
                      <p className="line-clamp-3 text-body-sm text-on-surface" title={o.auteursLabel || 'Auteur non renseigné'}>
                        {o.auteursLabel || 'Auteur non renseigné'}
                      </p>
                    </td>
                    <td className="h-28 px-gutter-md py-gutter-sm">
                      <div className="space-y-0.5 overflow-hidden text-label-sm">
                        <p className="truncate text-on-surface" title={`ISBN : ${o.isbn || 'Non renseigné'}`}>
                          <span className="text-on-neutral-soft">ISBN</span> · {o.isbn || 'Non renseigné'}
                        </p>
                        <p className="truncate text-on-surface" title={`Éditeur : ${o.editeur || 'Non renseigné'}`}>
                          <span className="text-on-neutral-soft">Éditeur</span> · {o.editeur || 'Non renseigné'}
                        </p>
                        <p className="truncate text-on-surface">
                          <span className="text-on-neutral-soft">Année / langue</span> · {o.anneePublication || '—'} / {o.langue || '—'}
                        </p>
                        <p className="truncate text-on-surface" title={`Classification : ${o.classification || 'Non renseignée'}`}>
                          <span className="text-on-neutral-soft">Classification</span> · {o.classification || 'Non renseignée'}
                        </p>
                      </div>
                    </td>
                    <td className="h-28 px-gutter-md py-gutter-sm">
                      <span className="inline-flex max-w-full truncate rounded-full bg-surface-container-low px-gutter-sm py-gutter-xs text-label-sm text-on-surface" title={o.domaine || 'Non renseigné'}>
                        {o.domaine || 'Non renseigné'}
                      </span>
                    </td>
                    <td className="h-28 px-gutter-md py-gutter-sm">
                      <div className="flex flex-col items-start gap-gutter-xs">
                        <span
                          className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm tabular-nums ${
                            o.disponibles > 0 ? 'bg-success-soft text-on-success-soft' : 'bg-warning-soft text-on-warning-soft'
                          }`}
                        >
                          {o.disponibles > 0 ? (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {o.disponibles} / {o.total} disponibles
                        </span>
                        <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">
                          {o.disponibles > 0
                            ? `Taux : ${o.tauxDisponibilite.toString().replace('.', ',')} %`
                            : `${o.nbReservationsActives} réservation(s) en file`}
                        </span>
                      </div>
                    </td>
                    <td className="h-28 px-gutter-sm py-gutter-sm">
                      <div className="flex flex-wrap justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenOuvrage(o.id)}
                          aria-label={`Consulter ${o.titre}`}
                          title="Consulter"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-DEFAULT border border-outline bg-surface text-primary hover:bg-surface-container-low"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </button>
                        {role !== 'ADHERENT' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onEditOuvrage?.(o.id)}
                              aria-label={`Modifier ${o.titre}`}
                              title="Modifier"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-DEFAULT border border-outline bg-surface text-primary hover:bg-surface-container-low"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null)
                                setOuvrageToDelete(o)
                              }}
                              aria-label={`Supprimer ${o.titre}`}
                              title="Supprimer"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-DEFAULT border border-outline bg-surface text-danger hover:bg-danger/5"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="h-48 px-gutter-lg text-center">
                      <p className="font-label text-label-lg text-on-surface">
                        {ouvrages.length === 0 ? 'Le catalogue est encore vide.' : 'Aucun ouvrage ne correspond à ces critères.'}
                      </p>
                      <p className="mt-1 text-body-sm text-on-neutral-soft">
                        {ouvrages.length === 0 ? 'Ajoutez un ouvrage ou importez un fichier JSON.' : 'Modifiez la recherche ou les filtres.'}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <footer className="px-gutter-lg py-gutter-md border-t border-outline flex items-center justify-between bg-surface">
            <span className="font-label text-label-md text-on-neutral-soft tabular-nums">
              {filtered.length} résultat(s) sur {ouvrages.length} ouvrage(s)
            </span>
            {loading && <span className="text-label-sm text-on-neutral-soft">Actualisation…</span>}
          </footer>
        </section>
      ) : viewMode === 'shelf' ? (
        <section className="overflow-hidden rounded-md border border-outline bg-surface shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline px-gutter-lg py-gutter-md">
            <div>
              <h2 className="font-headline text-headline-sm text-primary">L&apos;&eacute;tag&egrave;re des ouvrages</h2>
              <p className="font-body text-body-sm text-on-neutral-soft">S&eacute;lectionnez un livre ou utilisez les fl&egrave;ches du clavier pour le parcourir.</p>
            </div>
            {shelfPageCount > 1 && (
              <div className="flex items-center gap-gutter-sm">
                <button type="button" disabled={shelfPage === 0} onClick={() => { setShelfPage((page) => page - 1); setSelectedShelfId(null) }} className="rounded-md border border-outline px-gutter-sm py-gutter-xs font-label text-label-sm text-primary hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-40">Pr&eacute;c&eacute;dente</button>
                <span className="font-label text-label-sm tabular-nums text-on-neutral-soft">&Eacute;tag&egrave;re {shelfPage + 1} / {shelfPageCount}</span>
                <button type="button" disabled={shelfPage >= shelfPageCount - 1} onClick={() => { setShelfPage((page) => page + 1); setSelectedShelfId(null) }} className="rounded-md border border-outline px-gutter-sm py-gutter-xs font-label text-label-sm text-primary hover:bg-surface-container-low disabled:cursor-not-allowed disabled:opacity-40">Suivante</button>
              </div>
            )}
          </header>

          {shelfBooks.length > 0 ? (
            <>
              <div className="overflow-x-auto px-gutter-md pt-gutter-md">
                <Suspense fallback={<div role="status" className="flex h-[344px] items-center justify-center text-body-sm text-on-neutral-soft">Chargement de l&apos;&eacute;tag&egrave;re&hellip;</div>}>
                  <Bookshelf
                    books={shelfBooks}
                    value={selectedShelfId}
                    onValueChange={setSelectedShelfId}
                    height={280}
                    labels={{
                      label: String.fromCharCode(201) + 'tag' + String.fromCharCode(232) + 're des ouvrages',
                      book: '{title}',
                      bookWithAuthor: '{title}, de {author}',
                    }}
                    className="min-w-[420px]"
                  />
                </Suspense>
              </div>
              <div className="border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-md" aria-live="polite">
                {selectedShelfBook ? (
                  <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                    <div className="min-w-0">
                      <h3 className="truncate font-headline text-headline-sm text-primary">{selectedShelfBook.titre}</h3>
                      <p className="mt-1 text-body-sm text-on-neutral-soft">
                        {selectedShelfBook.auteursLabel || 'Auteur non renseign' + String.fromCharCode(233)} &middot; {selectedShelfBook.domaine || 'Domaine non renseign' + String.fromCharCode(233)} &middot; {selectedShelfBook.disponibles} / {selectedShelfBook.total} exemplaires disponibles
                      </p>
                    </div>
                    <button type="button" onClick={() => onOpenOuvrage(selectedShelfBook.id)} className="shrink-0 rounded-md bg-primary px-gutter-md py-gutter-sm font-label text-label-md text-on-primary hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary">
                      Consulter la fiche
                    </button>
                  </div>
                ) : (
                  <p className="text-body-sm text-on-neutral-soft">Choisissez un livre pour afficher ses informations et sa disponibilit&eacute;.</p>
                )}
              </div>
            </>
          ) : (
            <div className="p-gutter-xl text-center">
              <p className="font-label text-label-lg text-on-surface">Aucun ouvrage &agrave; pr&eacute;senter.</p>
              <p className="mt-1 text-body-sm text-on-neutral-soft">Modifiez les filtres ou la recherche.</p>
            </div>
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 items-stretch gap-gutter-lg sm:grid-cols-2 lg:grid-cols-4">
          {!loading && filtered.length === 0 && (
            <div className="col-span-full rounded-md border border-outline bg-surface p-gutter-xl text-center">
              <p className="font-label text-label-lg text-on-surface">
                {ouvrages.length === 0 ? 'Le catalogue est encore vide.' : 'Aucun ouvrage ne correspond à ces critères.'}
              </p>
              <p className="mt-1 text-body-sm text-on-neutral-soft">Essayez une autre recherche ou modifiez les filtres.</p>
            </div>
          )}
          {filtered.map((o) => (
            <article
              key={o.id}
              className="bg-surface border border-outline rounded-md p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md h-full"
            >
              <div className="flex flex-col gap-gutter-sm">
                <BookCover
                  src={o.couvertureUrl}
                  alt={`Couverture ${o.titre}`}
                  className="w-full h-48 object-cover rounded-sm border border-outline"
                />
                <h3 className="font-title text-title-md text-primary">{o.titre}</h3>
                <p className="font-body text-body-md text-on-neutral-soft">{o.auteursLabel}</p>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline">
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                    o.disponibles > 0 ? 'bg-success-soft text-on-success-soft' : 'bg-warning-soft text-on-warning-soft'
                  }`}
                >
                  {o.disponibles} / {o.total} disponibles
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onOpenOuvrage(o.id)}
                    aria-label={`Consulter ${o.titre}`}
                    title="Consulter"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-DEFAULT border border-outline text-primary hover:bg-surface-container-low"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {role !== 'ADHERENT' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onEditOuvrage?.(o.id)}
                        aria-label={`Modifier ${o.titre}`}
                        title="Modifier"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-DEFAULT border border-outline text-primary hover:bg-surface-container-low"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null)
                          setOuvrageToDelete(o)
                        }}
                        aria-label={`Supprimer ${o.titre}`}
                        title="Supprimer"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-DEFAULT border border-outline text-danger hover:bg-danger/5"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {importOpen && role !== 'ADHERENT' && (
        <ImportOuvragesModal
          existingOuvrages={ouvrages}
          onClose={() => setImportOpen(false)}
          onImported={refresh}
        />
      )}

      {ouvrageToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary-dark/50 p-gutter-md">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-ouvrage-title"
            className="w-full max-w-md space-y-gutter-md rounded-lg border border-outline bg-surface p-gutter-lg shadow-xl"
          >
            <div className="flex items-start gap-gutter-sm">
              <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
              <div>
                <h2 id="delete-ouvrage-title" className="font-headline text-headline-sm text-primary">
                  Supprimer cet ouvrage ?
                </h2>
                <p className="mt-1 text-body-sm text-on-neutral-soft">
                  « {ouvrageToDelete.titre} » sera supprimé s’il ne possède aucun exemplaire ni réservation.
                </p>
              </div>
            </div>
            {deleteError && (
              <p role="alert" className="rounded-DEFAULT bg-danger/5 p-gutter-sm text-body-sm text-on-danger-soft">
                {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setOuvrageToDelete(null)}
                disabled={deleting}
                className="h-10 rounded-md border border-outline-strong px-gutter-md font-label text-label-md text-primary"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void deleteOuvrage()}
                disabled={deleting}
                className="inline-flex h-10 items-center gap-gutter-xs rounded-md bg-danger px-gutter-md font-label text-label-md text-on-danger disabled:opacity-50"
              >
                {deleting && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {deleting ? 'Suppression…' : 'Supprimer'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Add Book Modal */}
      {modalOpen && role !== 'ADHERENT' && (
        <div className="fixed inset-0 z-50 bg-primary-dark/50 flex items-center justify-center p-gutter-md">
          <div className="bg-surface border border-outline rounded-lg w-full max-w-2xl p-gutter-xl shadow-lg flex flex-col gap-gutter-lg">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
              <h2 className="font-headline text-headline-md text-primary">Nouvel ouvrage (OUVRAGE)</h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-DEFAULT border border-outline flex items-center justify-center text-on-neutral-soft hover:text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </header>
            <form className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md" onSubmit={createOuvrage}>
              <div className="sm:col-span-2"><CoverUploadField file={coverFile} title={titre || 'Nouvel ouvrage'} onChange={setCoverFile} /></div>
              <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Titre principal *</span>
                <input
                  type="text"
                  required
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  placeholder="Ex. Architecture des systèmes distribués"
                  className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">ISBN (unique)</span>
                <input
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="978-2-10-000000-0"
                  className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Classification</span>
                <input
                  type="text"
                  value={classification}
                  onChange={(e) => setClassification(e.target.value)}
                  placeholder="005.4"
                  className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Domaine / Discipline</span>
                <input
                  type="text"
                  value={newDomaine}
                  onChange={(e) => setNewDomaine(e.target.value)}
                  placeholder="Informatique"
                  className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Langue</span>
                <input
                  type="text"
                  value={newLangue}
                  onChange={(e) => setNewLangue(e.target.value)}
                  className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong"
                />
              </label>
              <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Auteur principal</span>
                <select
                  value={idAuteur}
                  onChange={(e) => setIdAuteur(e.target.value)}
                  className="h-11 px-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface"
                >
                  <option value="">Sélectionner un auteur (optionnel)</option>
                  {auteurs.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.prenomAuteur} {a.nomAuteur}
                    </option>
                  ))}
                </select>
              </label>
              <div className="sm:col-span-2 flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-gutter-md h-11 rounded-md bg-surface text-primary border border-outline-strong font-label text-label-lg"
                >
                  Annuler
                </button>
                <button type="submit" className="px-gutter-md h-11 rounded-md bg-accent text-on-accent font-label text-label-lg">
                  Enregistrer l&apos;ouvrage
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
