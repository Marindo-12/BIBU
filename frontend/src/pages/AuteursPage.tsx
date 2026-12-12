import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Search, UserPlus, X } from 'lucide-react'
import { apiGet, apiPost } from '../api'
import type { Auteur, SessionUser } from '../types'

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

  const [nom, setNom] = useState('')
  const [prenom, setPrenom] = useState('')
  const [nationalite, setNationalite] = useState('Française')
  const [anneeNaissance, setAnneeNaissance] = useState('')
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
        biographie,
      })
      setNom('')
      setPrenom('')
      setAnneeNaissance('')
      setBiographie('')
      setModalOpen(false)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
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
          onClick={() => setModalOpen(true)}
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
                    <button
                      type="button"
                      onClick={() => onVoirOuvrages(a.nomAuteur)}
                      className="font-label text-label-sm text-primary hover:underline"
                    >
                      Voir ouvrages
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && role !== 'ADHERENT' && (
        <div className="fixed inset-0 z-50 bg-primary-dark/50 flex items-center justify-center p-gutter-md">
          <div className="bg-surface border border-outline rounded-lg w-full max-w-lg p-gutter-xl shadow-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary">Nouvel auteur (AUTEUR)</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="w-9 h-9 rounded-DEFAULT border border-outline flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </header>
            <form className="flex flex-col gap-gutter-md" onSubmit={handleAdd}>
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
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Biographie</span>
                <textarea rows={2} value={biographie} onChange={(e) => setBiographie(e.target.value)} className="p-gutter-md rounded-DEFAULT border border-outline-strong" />
              </label>
              <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                <button type="button" onClick={() => setModalOpen(false)} className="px-gutter-md h-10 rounded-md border border-outline-strong font-label text-label-lg">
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