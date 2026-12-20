import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { AlertCircle, Search, UserPlus, X } from 'lucide-react'
import { apiGet, apiPatch, apiPost } from '../api'
import { ModalShell } from '../components/ModalShell'
import type { Adherent, CategorieProfil } from '../types'

interface AdherentsPageProps {
  onRefreshShell: () => void
}

export function AdherentsPage({ onRefreshShell }: AdherentsPageProps) {
  const [adherents, setAdherents] = useState<Adherent[]>([])
  const [categories, setCategories] = useState<CategorieProfil[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [nom, setNom] = useState('')
  const [prenom, setPrenom] = useState('')
  const [idCategorie, setIdCategorie] = useState('')
  const [numeroInscription, setNumeroInscription] = useState('')
  const [identifiant, setIdentifiant] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [email, setEmail] = useState('')
  const [telephone, setTelephone] = useState('')

  const load = useCallback(() => {
    Promise.all([
      apiGet<Adherent[]>('/api/adherents'),
      apiGet<CategorieProfil[]>('/api/admin/categories'),
    ])
      .then(([a, cat]) => {
        setAdherents(a ?? [])
        setCategories(cat ?? [])
        if (!idCategorie && cat?.length) setIdCategorie(String(cat[0].id))
        if (selectedId === null) {
          if (a?.[0]) setSelectedId(a[0].id)
        }
      })
      .catch((e: Error) => setError(e.message))
  }, [selectedId, idCategorie])

  useEffect(load, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return adherents
    return adherents.filter((a) =>
      `${a.nom} ${a.prenom} ${a.numeroInscription} ${a.email} ${a.categorieNom}`.toLowerCase().includes(q),
    )
  }, [adherents, query])

  const selected = useMemo(
    () => adherents.find((a) => a.id === selectedId) ?? filtered[0] ?? null,
    [adherents, selectedId, filtered],
  )

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const created = await apiPost<Adherent>('/api/adherents', {
        nom,
        prenom,
        idCategorie: Number(idCategorie),
        numeroInscription,
        identifiant,
        motDePasse,
        email,
        telephone,
      })
      setNom('')
      setPrenom('')
      setNumeroInscription('')
      setIdentifiant('')
      setMotDePasse('')
      setEmail('')
      setTelephone('')
      setModalOpen(false)
      setSelectedId(created.id)
      load()
      onRefreshShell()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function toggleStatus(adh: Adherent) {
    const nextStatut = adh.statutAdherent === 'ACTIF' ? 'SUSPENDU' : 'ACTIF'
    try {
      await apiPatch(`/api/adherents/${adh.id}/statut`, { statutAdherent: nextStatut })
      load()
      onRefreshShell()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <>
      {error && (
        <div className="p-gutter-sm px-gutter-md rounded-DEFAULT bg-danger-soft text-on-danger-soft font-label text-label-md">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Left: Adherents List */}
        <section className="lg:col-span-7 flex flex-col gap-gutter-md">
          <div className="bg-surface border border-outline rounded-md p-gutter-md shadow-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="relative flex-1 min-w-[200px] flex items-center">
              <span aria-hidden="true" className="absolute left-3 text-on-neutral-soft pointer-events-none flex items-center">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nom, N° inscription, email..."
                className="w-full h-10 pl-9 pr-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface font-body text-body-md"
              />
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" /> Nouvel adhérent
            </button>
          </div>

          <div className="bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low border-b border-outline">
                  <tr>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Adhérent</th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Profil</th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Emprunts actifs</th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {filtered.map((a) => {
                    const isSelected = selected?.id === a.id
                    return (
                      <tr
                        key={a.id}
                        onClick={() => setSelectedId(a.id)}
                        className={`cursor-pointer transition-colors duration-state-change ${
                          isSelected ? 'bg-surface-container-low' : 'hover:bg-background'
                        }`}
                      >
                        <td className="py-gutter-md px-gutter-md">
                          <div className="flex flex-col">
                            <span className={`font-label text-label-lg ${isSelected ? 'text-primary' : 'text-on-surface'}`}>
                              {a.prenom} {a.nom}
                            </span>
                            <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">
                              {a.numeroInscription}
                            </span>
                          </div>
                        </td>
                        <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-surface">{a.categorieNom}</td>
                        <td
                          className={`py-gutter-md px-gutter-md font-label text-label-md tabular-nums ${
                            a.quotaAtteint ? 'text-danger' : 'text-on-surface'
                          }`}
                        >
                          {a.nbEmpruntsActifs} / {a.quotaEmprunt}
                          {a.quotaAtteint ? ' (Quota atteint)' : ''}
                        </td>
                        <td className="py-gutter-md px-gutter-md">
                          {a.statutAdherent === 'SUSPENDU' ? (
                            <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-soft text-on-warning-soft font-label text-label-sm">
                              Suspendu
                            </span>
                          ) : a.estBloque ? (
                            <span className="px-gutter-sm py-gutter-xs rounded-full bg-danger-soft text-on-danger-soft font-label text-label-sm">
                              Bloqué
                            </span>
                          ) : (
                            <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-soft text-on-success-soft font-label text-label-sm">
                              Actif
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Right: Selected Adherent Detail Sheet */}
        {selected && (
          <aside className="lg:col-span-5 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md h-fit">
            <header className="flex items-start justify-between gap-gutter-sm border-b border-outline pb-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <div className="w-12 h-12 rounded-full bg-primary text-on-primary font-headline text-headline-sm flex items-center justify-center shrink-0">
                  {selected.prenom[0]}
                  {selected.nom[0]}
                </div>
                <div className="flex flex-col">
                  <h2 className="font-headline text-headline-sm text-primary">
                    {selected.prenom} {selected.nom}
                  </h2>
                  <span className="font-label text-label-md text-on-neutral-soft tabular-nums">
                    {selected.numeroInscription} • Profil {selected.categorieNom}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleStatus(selected)}
                className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                  selected.statutAdherent === 'SUSPENDU'
                    ? 'bg-warning-soft text-on-warning-soft'
                    : selected.estBloque
                      ? 'bg-danger-soft text-on-danger-soft'
                      : 'bg-success-soft text-on-success-soft'
                }`}
                title="Cliquer pour activer/suspendre"
              >
                {selected.statutAdherent === 'SUSPENDU' ? 'Suspendu' : selected.estBloque ? 'Bloqué' : 'Actif'}
              </button>
            </header>

            {selected.motifBlocage && (
              <div className="p-gutter-md rounded-DEFAULT bg-danger-soft text-on-danger-soft flex items-start gap-gutter-sm">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg">Emprunts et réservations suspendus</span>
                  <span className="font-body text-body-md">{selected.motifBlocage}</span>
                </div>
              </div>
            )}

            <dl className="grid grid-cols-2 gap-gutter-md text-body-md">
              <div>
                <dt className="font-label text-label-sm text-on-neutral-soft">Email</dt>
                <dd className="font-body text-body-md text-on-surface break-all">{selected.email}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm text-on-neutral-soft">Téléphone</dt>
                <dd className="font-body text-body-md text-on-surface tabular-nums">{selected.telephone}</dd>
              </div>
              <div>
                <dt className="font-label text-label-sm text-on-neutral-soft">Date d&apos;inscription</dt>
                <dd className="font-body text-body-md text-on-surface tabular-nums">
                  {new Date(selected.dateInscription).toLocaleDateString('fr-FR')}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-sm text-on-neutral-soft">Quota &amp; Durée profil</dt>
                <dd className="font-body text-body-md text-on-surface tabular-nums">
                  {selected.quotaEmprunt} ouvrages • {selected.dureeEmpruntJours} jours
                </dd>
              </div>
            </dl>

            <div className="pt-gutter-md border-t border-outline flex flex-col gap-gutter-sm">
              <h3 className="font-title text-title-md text-primary">
                Emprunts en cours ({selected.empruntsEnCours.length})
              </h3>
              {selected.empruntsEnCours.length === 0 ? (
                <p className="font-body text-body-md text-on-neutral-soft">Aucun emprunt actif pour cet adhérent.</p>
              ) : (
                <ul className="divide-y divide-outline text-body-md">
                  {selected.empruntsEnCours.map((emp) => (
                    <li key={emp.id} className="py-gutter-xs flex items-center justify-between gap-gutter-sm">
                      <span className="text-on-surface">{emp.titreOuvrage}</span>
                      {emp.estEnRetard ? (
                        <span className="font-label text-label-sm text-danger tabular-nums shrink-0">
                          Retard {emp.joursRetard} j
                        </span>
                      ) : (
                        <span className="font-label text-label-sm text-on-neutral-soft tabular-nums shrink-0">
                          Prévu {new Date(emp.dateRetourPrevue).toLocaleDateString('fr-FR')}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        )}
      </div>

      {modalOpen && (
        <ModalShell title="Nouvel adhérent" onClose={() => setModalOpen(false)} size="max-w-lg">
            <header className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary">Nouvel adhérent (ADHERENT)</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="w-9 h-9 rounded-DEFAULT border border-outline flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </header>
            <form className="flex flex-col gap-gutter-md" onSubmit={handleCreate}>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Nom *</span>
                  <input type="text" required value={nom} onChange={(e) => setNom(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Prénom *</span>
                  <input type="text" required value={prenom} onChange={(e) => setPrenom(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">N° d&apos;inscription *</span>
                  <input type="text" required value={numeroInscription} onChange={(e) => setNumeroInscription(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Identifiant de connexion *</span>
                  <input type="text" required value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
              </div>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md">Catégorie de profil *</span>
                <select value={idCategorie} onChange={(e) => setIdCategorie(e.target.value)} className="h-11 px-gutter-sm rounded-DEFAULT border border-outline-strong bg-surface">
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomCategorie} (Quota {c.quotaEmprunt} • {c.dureeEmpruntJours} j)
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Email *</span>
                  <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Téléphone</span>
                  <input type="text" value={telephone} onChange={(e) => setTelephone(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md">Mot de passe temporaire *</span>
                  <input type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} className="h-11 px-gutter-md rounded-DEFAULT border border-outline-strong" />
                  <span className="text-xs text-on-neutral-soft">12 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial.</span>
                </label>
              </div>
              <div className="flex justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                <button type="button" onClick={() => setModalOpen(false)} className="px-gutter-md h-10 rounded-md border border-outline-strong font-label text-label-lg">
                  Annuler
                </button>
                <button type="submit" className="px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg">
                  Inscrire
                </button>
              </div>
            </form>
        </ModalShell>
      )}
    </>
  )
}
