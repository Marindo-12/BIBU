import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Barcode, Plus, X } from 'lucide-react'
import { apiGet, apiPatch, apiPost } from '../api'
import type { Exemplaire, Ouvrage } from '../types'

const ETAT_LABELS: Record<Exemplaire['etat'], string> = {
  NEUF: 'Neuf',
  BON: 'Bon',
  ABIME: 'Abîmé',
  DETERIORE: 'Détérioré',
}

const STATUT_LABELS: Record<Exemplaire['statutExemplaire'], string> = {
  DISPONIBLE: 'Disponible',
  EMPRUNTE: 'Emprunté',
  RESERVE: 'Réservé',
  PERDU: 'Perdu',
  RETIRE: 'Retiré',
}

export function ExemplairesPage() {
  const [exemplaires, setExemplaires] = useState<Exemplaire[]>([])
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [query, setQuery] = useState('')
  const [etatFilter, setEtatFilter] = useState('ALL')
  const [statutFilter, setStatutFilter] = useState('ALL')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [editItem, setEditItem] = useState<Exemplaire | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [newOuvrageId, setNewOuvrageId] = useState('')
  const [newCode, setNewCode] = useState('')
  const [newRayon, setNewRayon] = useState('')
  const [newEtat, setNewEtat] = useState<Exemplaire['etat']>('NEUF')
  const [newPrix, setNewPrix] = useState('45.00')

  const [editRayon, setEditRayon] = useState('')
  const [editEtat, setEditEtat] = useState<Exemplaire['etat']>('BON')
  const [editStatut, setEditStatut] = useState<Exemplaire['statutExemplaire']>('DISPONIBLE')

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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exemplaires.filter((ex) => {
      if (q && !`${ex.codeBarres} ${ex.rayon} ${ex.titreOuvrage ?? ''}`.toLowerCase().includes(q)) return false
      if (etatFilter !== 'ALL' && ex.etat !== etatFilter) return false
      if (statutFilter !== 'ALL' && ex.statutExemplaire !== statutFilter) return false
      return true
    })
  }, [exemplaires, query, etatFilter, statutFilter])

  async function handleAdd(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await apiPost('/api/exemplaires', {
        idOuvrage: Number(newOuvrageId),
        codeBarres: newCode,
        rayon: newRayon,
        etat: newEtat,
        prixAcquisition: Number(newPrix),
      })
      setNewCode('')
      setNewRayon('')
      setAddModalOpen(false)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function handleEdit(e: FormEvent) {
    e.preventDefault()
    if (!editItem) return
    setError(null)
    try {
      await apiPatch(`/api/exemplaires/${editItem.id}`, {
        rayon: editRayon,
        etat: editEtat,
        statutExemplaire: editStatut,
      })
      setEditItem(null)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <>
      <section className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm flex-1">
          <div className="relative min-w-[260px] flex-1 flex items-center">
            <span aria-hidden="true" className="absolute left-3 text-on-neutral-soft pointer-events-none flex items-center">
              <Barcode className="w-4 h-4" />
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Scanner ou saisir un code-barres (EX-...) ou rayon..."
              className="w-full h-11 pl-10 pr-gutter-md rounded-DEFAULT border border-outline-strong bg-surface text-on-surface font-body text-body-md focus:border-accent focus:outline-none"
            />
          </div>
          <select
            aria-label="État physique"
            value={etatFilter}
            onChange={(e) => setEtatFilter(e.target.value)}
            className="h-11 px-gutter-sm rounded-DEFAULT border border-outline bg-background font-body text-body-md"
          >
            <option value="ALL">Tous les états physiques</option>
            <option value="NEUF">Neuf</option>
            <option value="BON">Bon</option>
            <option value="ABIME">Abîmé</option>
            <option value="DETERIORE">Détérioré</option>
          </select>
          <select
            aria-label="Statut exemplaire"
            value={statutFilter}
            onChange={(e) => setStatutFilter(e.target.value)}
            className="h-11 px-gutter-sm rounded-DEFAULT border border-outline bg-background font-body text-body-md"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="DISPONIBLE">Disponible</option>
            <option value="EMPRUNTE">Emprunté</option>
            <option value="RESERVE">Réservé</option>
            <option value="PERDU">Perdu</option>
            <option value="RETIRE">Retiré</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center gap-gutter-sm px-gutter-md h-11 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Ajouter un exemplaire</span>
        </button>
      </section>

      {error && (
        <div role="alert" className="p-gutter-sm px-gutter-md rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md flex flex-wrap items-center justify-between gap-gutter-sm">
          {error}
          <button type="button" onClick={() => void load()} disabled={loading} className="underline disabled:opacity-50">
            Réessayer
          </button>
        </div>
      )}

      <section className="bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline">
              <tr>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Code-barres</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Ouvrage associé</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Rayon</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">État physique</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Acquisition</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Statut</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {!loading && filtered.map((ex) => (
                <tr key={ex.id} className="hover:bg-background">
                  <td className="py-gutter-md px-gutter-md font-label text-label-lg text-primary tabular-nums">{ex.codeBarres}</td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-surface">{ex.titreOuvrage}</td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft">{ex.rayon}</td>
                  <td
                    className={`py-gutter-md px-gutter-md font-body text-body-md ${
                      ex.etat === 'DETERIORE'
                        ? 'text-on-danger-soft'
                        : ex.etat === 'ABIME'
                          ? 'text-on-warning-soft'
                          : 'text-on-surface'
                    }`}
                  >
                    {ETAT_LABELS[ex.etat]}
                  </td>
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
                          : ex.statutExemplaire === 'RESERVE'
                            ? 'bg-accent-soft text-on-accent-soft'
                            : ex.statutExemplaire === 'EMPRUNTE'
                              ? 'bg-info-soft text-on-info-soft'
                              : ex.statutExemplaire === 'PERDU'
                                ? 'bg-danger-soft text-on-danger-soft'
                                : 'bg-neutral-soft text-on-neutral-soft'
                      }`}
                    >
                      {STATUT_LABELS[ex.statutExemplaire]}
                    </span>
                  </td>
                  <td className="py-gutter-md px-gutter-md text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditItem(ex)
                        setEditRayon(ex.rayon)
                        setEditEtat(ex.etat)
                        setEditStatut(ex.statutExemplaire)
                      }}
                      className="px-gutter-sm h-8 rounded-DEFAULT border border-outline bg-surface text-primary font-label text-label-sm hover:bg-surface-container-low"
                    >
                      Modifier
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-gutter-xl px-gutter-md text-center font-body text-body-md text-on-neutral-soft">
                    {error ? 'Les exemplaires ne sont pas disponibles.' : exemplaires.length === 0
                      ? 'Aucun exemplaire enregistré pour le moment.'
                      : 'Aucun exemplaire ne correspond à ces filtres.'}
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={7} className="py-gutter-xl px-gutter-md text-center font-body text-body-md text-on-neutral-soft">
                    Chargement des exemplaires...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-primary-dark/50 flex items-center justify-center p-gutter-md">
          <div className="bg-surface border border-outline rounded-lg w-full max-w-lg p-gutter-xl shadow-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary">Nouvel exemplaire (EXEMPLAIRE)</h2>
              <button type="button" aria-label="Fermer" onClick={() => setAddModalOpen(false)} className="w-9 h-9 rounded-DEFAULT border border-outline flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </header>
            <form className="flex flex-col gap-gutter-md" onSubmit={handleAdd}>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Ouvrage associé *</span>
                <select required value={newOuvrageId} onChange={(e) => setNewOuvrageId(e.target.value)} className="h-11 px-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface">
                  <option value="">Sélectionner un ouvrage</option>
                  {ouvrages.map((o) => (
                    <option key={o.id} value={o.id}>{o.titre}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Code-barres unique *</span>
                <input type="text" required value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="EX-2026-0912" className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Rayon physique *</span>
                <input type="text" required value={newRayon} onChange={(e) => setNewRayon(e.target.value)} placeholder="Sciences — B2" className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
              </label>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">État physique</span>
                  <select value={newEtat} onChange={(e) => setNewEtat(e.target.value as Exemplaire['etat'])} className="h-11 px-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface">
                    <option value="NEUF">Neuf</option>
                    <option value="BON">Bon</option>
                    <option value="ABIME">Abîmé</option>
                    <option value="DETERIORE">Détérioré</option>
                  </select>
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Prix d&apos;acquisition (€)</span>
                  <input type="number" step="0.01" value={newPrix} onChange={(e) => setNewPrix(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
              </div>
              <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                <button type="button" onClick={() => setAddModalOpen(false)} className="px-gutter-md h-10 rounded-md border border-outline-strong font-label text-label-lg">
                  Annuler
                </button>
                <button type="submit" className="px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editItem && (
        <div className="fixed inset-0 z-50 bg-primary-dark/50 flex items-center justify-center p-gutter-md">
          <div className="bg-surface border border-outline rounded-lg w-full max-w-md p-gutter-xl shadow-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary">Modifier {editItem.codeBarres}</h2>
              <button type="button" onClick={() => setEditItem(null)} className="w-9 h-9 rounded-DEFAULT border border-outline flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </header>
            <form className="flex flex-col gap-gutter-md" onSubmit={handleEdit}>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Rayon</span>
                <input type="text" required value={editRayon} onChange={(e) => setEditRayon(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">État physique</span>
                <select value={editEtat} onChange={(e) => setEditEtat(e.target.value as Exemplaire['etat'])} className="h-11 px-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface">
                  <option value="NEUF">Neuf</option>
                  <option value="BON">Bon</option>
                  <option value="ABIME">Abîmé</option>
                  <option value="DETERIORE">Détérioré</option>
                </select>
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Statut</span>
                <select value={editStatut} onChange={(e) => setEditStatut(e.target.value as Exemplaire['statutExemplaire'])} className="h-11 px-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface">
                  <option value="DISPONIBLE">Disponible</option>
                  <option value="EMPRUNTE">Emprunté</option>
                  <option value="RESERVE">Réservé</option>
                  <option value="PERDU">Perdu</option>
                  <option value="RETIRE">Retiré</option>
                </select>
              </label>
              <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                <button type="button" onClick={() => setEditItem(null)} className="px-gutter-md h-10 rounded-md border border-outline-strong font-label text-label-lg">
                  Annuler
                </button>
                <button type="submit" className="px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
