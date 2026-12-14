import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Search, UserPlus, X, Eye, Edit2, Trash2, AlertTriangle } from 'lucide-react'
import { apiGet, apiPost, apiPut, apiDelete } from '../api'
import type { Auteur, AuteurDetail, SessionUser } from '../types'

interface AuteursPageProps {
  role: SessionUser['role']
  onVoirOuvrages: (auteurNomComplet: string) => void
}

const ROLE_TEXT: Record<string, string> = {
  AUTEUR: 'Auteur',
  COAUTEUR: 'Coauteur',
  TRADUCTEUR: 'Traducteur',
  DIRECTEUR: 'Directeur',
}

export function AuteursPage({ role, onVoirOuvrages }: AuteursPageProps) {
  const [auteurs, setAuteurs] = useState<Auteur[]>([])
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [selectedAuteur, setSelectedAuteur] = useState<AuteurDetail | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deleteAuthorId, setDeleteAuthorId] = useState<number | null>(null)
  const [deleteAuthorName, setDeleteAuthorName] = useState('')

  const [nom, setNom] = useState('')
  const [prenom, setPrenom] = useState('')
  const [nationalite, setNationalite] = useState('Française')
  const [anneeNaissance, setAnneeNaissance] = useState('')
  const [anneeDeces, setAnneeDeces] = useState('')
  const [biographie, setBiographie] = useState('')

  const load = useCallback(() => {
    apiGet<Auteur[]>('/api/auteurs').then((a) => setAuteurs(a ?? [])).catch((e: Error) => setError(e.message))
  }, [])

  useEffect(load, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return auteurs
    return auteurs.filter((a) =>
      `${a.nomAuteur} ${a.prenomAuteur} ${a.nationalite} ${a.biographie}`.toLowerCase().includes(q),
    )
  }, [auteurs, query])

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await apiPost('/api/auteurs', {
        nomAuteur: nom,
        prenomAuteur: prenom,
        nationalite,
        anneeNaissance: anneeNaissance ? Number(anneeNaissance) : null,
        anneeDeces: anneeDeces ? Number(anneeDeces) : null,
        biographie,
      })
      setNom('')
      setPrenom('')
      setAnneeNaissance('')
      setAnneeDeces('')
      setBiographie('')
      setModalOpen(false)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function handleEdit(e: FormEvent) {
    e.preventDefault()
    if (editingId === null) return
    setError(null)
    try {
      await apiPut(`/api/auteurs/${editingId}`, {
        nomAuteur: nom,
        prenomAuteur: prenom,
        nationalite,
        anneeNaissance: anneeNaissance ? Number(anneeNaissance) : null,
        anneeDeces: anneeDeces ? Number(anneeDeces) : null,
        biographie,
      })
      setIsEditing(false)
      setEditingId(null)
      setModalOpen(false)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  function openEditModal(auteur: Auteur) {
    setEditingId(auteur.id)
    setNom(auteur.nomAuteur)
    setPrenom(auteur.prenomAuteur)
    setNationalite(auteur.nationalite)
    setAnneeNaissance(auteur.anneeNaissance?.toString() ?? '')
    setAnneeDeces(auteur.anneeDeces?.toString() ?? '')
    setBiographie(auteur.biographie)
    setIsEditing(true)
    setModalOpen(true)
  }

  function openDetailModal(auteur: Auteur) {
    apiGet<AuteurDetail>(`/api/auteurs/${auteur.id}`)
      .then((detail) => {
        setSelectedAuteur(detail)
        setDetailOpen(true)
      })
      .catch((e: Error) => setError(e.message))
  }

  function openDeleteConfirm(auteur: Auteur) {
    setDeleteAuthorId(auteur.id)
    setDeleteAuthorName(`${auteur.nomAuteur} ${auteur.prenomAuteur}`)
    setDeleteConfirmOpen(true)
  }

  async function handleDelete() {
    if (deleteAuthorId === null) return
    setError(null)
    try {
      await apiDelete(`/api/auteurs/${deleteAuthorId}`)
      setDeleteConfirmOpen(false)
      setDeleteAuthorId(null)
      setDeleteAuthorName('')
      load()
    } catch (err) {
      setError((err as Error).message)
      setDeleteConfirmOpen(false)
    }
  }

  function resetForm() {
    setNom('')
    setPrenom('')
    setAnneeNaissance('')
    setAnneeDeces('')
    setBiographie('')
    setIsEditing(false)
    setEditingId(null)
  }

  return (
    <>
      <section className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="relative min-w-[280px] flex-1 flex items-center">
          <span aria-hidden="true" className="absolute left-3 text-on-neutral-soft pointer-events-none flex items-center">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un auteur par nom, prénom ou nationalité..."
            className="w-full h-11 pl-10 pr-gutter-md rounded-DEFAULT border border-outline-strong bg-surface font-body text-body-md focus:border-accent focus:outline-none"
          />
        </div>
        {role !== 'ADHERENT' && <button
          type="button"
          onClick={() => { resetForm(); setModalOpen(true); }}
          className="inline-flex items-center gap-gutter-sm px-gutter-md h-11 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Ajouter un auteur</span>
        </button>}
      </section>

      {error && (
        <div className="p-gutter-sm px-gutter-md rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md">
          {error}
        </div>
      )}

      <section className="bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Auteur (AUTEUR)</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Nationalité</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Dates</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Ouvrages &amp; Rôles (ECRIRE)</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-background">
                  <td className="py-gutter-md px-gutter-md">
                    <div className="flex flex-col">
                      <span className="font-label text-label-lg text-primary">
                        {a.nomAuteur} {a.prenomAuteur}
                      </span>
                      <span className="font-body text-body-md text-on-neutral-soft">{a.biographie}</span>
                    </div>
                  </td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-surface">{a.nationalite}</td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft tabular-nums">
                    {a.anneeNaissance ? `${a.anneeNaissance} – ${a.anneeDeces ?? ''}` : '—'}
                  </td>
                  <td className="py-gutter-md px-gutter-md">
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-accent-soft text-on-accent-soft font-label text-label-sm tabular-nums">
                      {a.nbOuvrages} ouvrage(s)
                      {a.roles.length > 0 ? ` (${a.roles.map((r) => ROLE_TEXT[r] ?? r).join(', ')})` : ''}
                    </span>
                  </td>
                  <td className="py-gutter-md px-gutter-md text-right">
                    <div className="flex items-center justify-end gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => openDetailModal(a)}
                        className="p-2 rounded-DEFAULT hover:bg-background transition-colors"
                        title="Voir détails"
                      >
                        <Eye className="w-4 h-4 text-on-neutral-soft" />
                      </button>
                      {role !== 'ADHERENT' && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(a)}
                            className="p-2 rounded-DEFAULT hover:bg-background transition-colors"
                            title="Modifier"
                          >
                            <Edit2 className="w-4 h-4 text-on-neutral-soft" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteConfirm(a)}
                            className="p-2 rounded-DEFAULT hover:bg-background transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4 text-on-neutral-soft" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onVoirOuvrages(a.nomAuteur)}
                        className="font-label text-label-sm text-primary hover:underline"
                      >
                        Voir ouvrages
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && role !== 'ADHERENT' && (
        <div className="fixed inset-0 z-50 bg-primary-dark/50 flex items-center justify-center p-gutter-md">
          <div className="bg-surface border border-outline rounded-lg w-full max-w-lg p-gutter-xl shadow-lg flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary">
                {isEditing ? 'Modifier l\'auteur' : 'Nouvel auteur (AUTEUR)'}
              </h2>
              <button type="button" onClick={() => { setModalOpen(false); resetForm(); }} className="w-9 h-9 rounded-DEFAULT border border-outline flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </header>
            <form className="flex flex-col gap-gutter-md" onSubmit={isEditing ? handleEdit : handleAdd}>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Nom *</span>
                  <input type="text" required value={nom} onChange={(e) => setNom(e.target.value)} placeholder="DUPONT" className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Prénom</span>
                  <input type="text" value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Jean" className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Nationalité</span>
                  <input type="text" value={nationalite} onChange={(e) => setNationalite(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Année de naissance</span>
                  <input type="number" value={anneeNaissance} onChange={(e) => setAnneeNaissance(e.target.value)} placeholder="1975" className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Année de décès</span>
                  <input type="number" value={anneeDeces} onChange={(e) => setAnneeDeces(e.target.value)} placeholder="2020" className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
              </div>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Biographie</span>
                <textarea rows={3} value={biographie} onChange={(e) => setBiographie(e.target.value)} className="p-gutter-md rounded-DEFAULT border border-outline-strong" />
              </label>
              <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                <button type="button" onClick={() => { setModalOpen(false); resetForm(); }} className="px-gutter-md h-10 rounded-md border border-outline-strong font-label text-label-lg">
                  Annuler
                </button>
                <button type="submit" className="px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg">
                  {isEditing ? 'Enregistrer' : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailOpen && selectedAuteur && (
        <div className="fixed inset-0 z-50 bg-primary-dark/50 flex items-center justify-center p-gutter-md">
          <div className="bg-surface border border-outline rounded-lg w-full max-w-2xl p-gutter-xl shadow-lg flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary">Détails de l'auteur</h2>
              <button type="button" onClick={() => setDetailOpen(false)} className="w-9 h-9 rounded-DEFAULT border border-outline flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </header>
            <div className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-2 gap-gutter-md">
                <div>
                  <span className="font-label text-label-sm text-on-neutral-soft">Nom</span>
                  <p className="font-body text-body-lg text-primary">{selectedAuteur.nomAuteur}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-on-neutral-soft">Prénom</span>
                  <p className="font-body text-body-lg text-primary">{selectedAuteur.prenomAuteur}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-on-neutral-soft">Nationalité</span>
                  <p className="font-body text-body-lg text-on-surface">{selectedAuteur.nationalite}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-on-neutral-soft">Dates</span>
                  <p className="font-body text-body-lg text-on-surface">
                    {selectedAuteur.anneeNaissance ? `${selectedAuteur.anneeNaissance} – ${selectedAuteur.anneeDeces ?? ''}` : '—'}
                  </p>
                </div>
              </div>
              <div>
                <span className="font-label text-label-sm text-on-neutral-soft">Biographie</span>
                <p className="font-body text-body-md text-on-surface whitespace-pre-wrap mt-gutter-xs">{selectedAuteur.biographie || '—'}</p>
              </div>
              <div>
                <span className="font-label text-label-sm text-on-neutral-soft">Ouvrages ({selectedAuteur.ouvrages.length})</span>
                {selectedAuteur.ouvrages.length > 0 ? (
                  <div className="mt-gutter-sm space-y-gutter-sm max-h-60 overflow-y-auto">
                    {selectedAuteur.ouvrages.map((ouvrage) => (
                      <div key={ouvrage.id} className="bg-background border border-outline rounded-md p-gutter-sm">
                        <div className="flex flex-wrap items-center gap-gutter-sm">
                          <span className="font-label text-label-md text-primary">{ouvrage.titre}</span>
                          {ouvrage.sousTitre && <span className="font-body text-body-md text-on-neutral-soft">: {ouvrage.sousTitre}</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-gutter-sm mt-gutter-xs text-on-neutral-soft font-body text-body-sm">
                          <span>ISBN: {ouvrage.isbn}</span>
                          {ouvrage.anneePublication && <span>• {ouvrage.anneePublication}</span>}
                          {ouvrage.editeur && <span>• {ouvrage.editeur}</span>}
                          <span className="px-gutter-xs py-gutter-xs rounded-full bg-accent-soft text-on-accent-soft font-label text-label-xs">
                            {ROLE_TEXT[ouvrage.roleAuteur] ?? ouvrage.roleAuteur}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-md text-on-neutral-soft mt-gutter-xs">Aucun ouvrage</p>
                )}
              </div>
              {role !== 'ADHERENT' && (
                <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                  <button
                    type="button"
                    onClick={() => { setDetailOpen(false); openEditModal(selectedAuteur as unknown as Auteur); }}
                    className="px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg"
                  >
                    Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDetailOpen(false); openDeleteConfirm(selectedAuteur as unknown as Auteur); }}
                    className="px-gutter-md h-10 rounded-md border border-danger text-danger font-label text-label-lg hover:bg-danger-soft"
                  >
                    Supprimer
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-primary-dark/50 flex items-center justify-center p-gutter-md">
          <div className="bg-surface border border-outline rounded-lg w-full max-w-md p-gutter-xl shadow-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary">Confirmer la suppression</h2>
            </header>
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm p-gutter-md bg-warning-soft border border-warning rounded-md">
                <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0" />
                <span className="font-body text-body-md text-on-warning">Cette action est irréversible.</span>
              </div>
              <p className="font-body text-body-md text-on-surface">
                Voulez-vous vraiment supprimer l'auteur <strong className="text-primary">{deleteAuthorName}</strong> ?
              </p>
              <p className="font-body text-body-sm text-on-neutral-soft">
                Tous les ouvrages dont il est le seul auteur seront également supprimés.
              </p>
              <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                <button type="button" onClick={() => { setDeleteConfirmOpen(false); setDeleteAuthorId(null); setDeleteAuthorName(''); }} className="px-gutter-md h-10 rounded-md border border-outline-strong font-label text-label-lg">
                  Annuler
                </button>
                <button type="button" onClick={handleDelete} className="px-gutter-md h-10 rounded-md bg-danger text-on-danger font-label text-label-lg">
                  Supprimer définitivement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}