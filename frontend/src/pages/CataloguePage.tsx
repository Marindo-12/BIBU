import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { CheckCircle2, Clock, Eye, LayoutGrid, List, Plus, Search, X } from 'lucide-react'
import { apiGet, apiPost } from '../api'
import { BookCover } from '../components/BookCover'
import type { Auteur, Ouvrage, SessionUser } from '../types'

interface CataloguePageProps {
  role: SessionUser['role']
  initialQuery?: string
  onOpenOuvrage: (id: number) => void
}

export function CataloguePage({ role, initialQuery = '', onOpenOuvrage }: CataloguePageProps) {
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [auteurs, setAuteurs] = useState<Auteur[]>([])
  const [query, setQuery] = useState(initialQuery)
  const [domaine, setDomaine] = useState('ALL')
  const [auteurFilter, setAuteurFilter] = useState('ALL')
  const [langue, setLangue] = useState('ALL')
  const [dispo, setDispo] = useState('ALL')
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table')
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [titre, setTitre] = useState('')
  const [isbn, setIsbn] = useState('')
  const [classification, setClassification] = useState('')
  const [newDomaine, setNewDomaine] = useState('')
  const [newLangue, setNewLangue] = useState('Français')
  const [idAuteur, setIdAuteur] = useState('')

  const load = useCallback(() => {
    Promise.all([apiGet<Ouvrage[]>('/api/ouvrages'), apiGet<Auteur[]>('/api/auteurs')])
      .then(([o, a]) => {
        setOuvrages(o ?? [])
        setAuteurs(a ?? [])
      })
      .catch((e: Error) => setError(e.message))
  }, [])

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

  async function createOuvrage(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await apiPost('/api/ouvrages', {
        titre,
        isbn,
        classification,
        domaine: newDomaine,
        langue: newLangue,
        idAuteur: idAuteur ? Number(idAuteur) : undefined,
      })
      setTitre('')
      setIsbn('')
      setClassification('')
      setNewDomaine('')
      setIdAuteur('')
      setModalOpen(false)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <>
      {/* Search & Action Header */}
      <section className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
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
            </div>
            {role !== 'ADHERENT' && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-gutter-sm px-gutter-md h-11 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90 transition-colors duration-state-change"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Ajouter un ouvrage</span>
              </button>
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
        <div className="p-gutter-sm px-gutter-md rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md">
          {error}
        </div>
      )}

      {viewMode === 'table' ? (
        <section className="bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline">
                <tr>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Ouvrage</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Auteur(s)</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">ISBN &amp; Classification</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Domaine</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Disponibilité</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-background transition-colors duration-state-change">
                    <td className="py-gutter-md px-gutter-md">
                      <div className="flex items-center gap-gutter-md">
                        <BookCover
                          src={o.couvertureUrl}
                          alt={`Couverture ${o.titre}`}
                          className="w-10 h-14 object-cover rounded-sm border border-outline shrink-0"
                        />
                        <div className="flex flex-col">
                          <button
                            type="button"
                            onClick={() => onOpenOuvrage(o.id)}
                            className="font-label text-label-lg text-primary hover:underline text-left"
                          >
                            {o.titre}
                          </button>
                          <span className="font-label text-label-sm text-on-neutral-soft">
                            {o.editeur} • {o.edition} ({o.anneePublication}) • {o.langue}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-surface">{o.auteursLabel}</td>
                    <td className="py-gutter-md px-gutter-md">
                      <div className="flex flex-col">
                        <span className="font-body text-body-md text-on-surface tabular-nums">{o.isbn}</span>
                        <span className="font-label text-label-sm text-on-neutral-soft">{o.classification}</span>
                      </div>
                    </td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft">{o.domaine}</td>
                    <td className="py-gutter-md px-gutter-md">
                      <div className="flex flex-col gap-gutter-xs items-start">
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
                    <td className="py-gutter-md px-gutter-md text-right">
                      <button
                        type="button"
                        onClick={() => onOpenOuvrage(o.id)}
                        className="inline-flex items-center gap-gutter-xs px-gutter-sm h-9 rounded-DEFAULT border border-outline-strong bg-surface text-primary font-label text-label-sm hover:bg-surface-container-low"
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" /> Voir les exemplaires
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <footer className="px-gutter-lg py-gutter-md border-t border-outline flex items-center justify-between bg-surface">
            <span className="font-label text-label-md text-on-neutral-soft tabular-nums">
              Affichage de {filtered.length} sur {ouvrages.length} ouvrages
            </span>
          </footer>
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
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
              <div className="flex items-center justify-between pt-gutter-sm border-t border-outline">
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                    o.disponibles > 0 ? 'bg-success-soft text-on-success-soft' : 'bg-warning-soft text-on-warning-soft'
                  }`}
                >
                  {o.disponibles} / {o.total} disponibles
                </span>
                <button type="button" onClick={() => onOpenOuvrage(o.id)} className="font-label text-label-sm text-primary hover:underline">
                  Détails
                </button>
              </div>
            </article>
          ))}
        </section>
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