import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ChevronRight, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { apiGet, apiPost, apiPut, apiDelete } from '../api'
import { ModalShell } from '../components/ModalShell'
import { BookCover } from '../components/BookCover'
import type { SessionUser } from '../types'
import type { Auteur, AuteurDetail } from './types'

interface AuteursPageProps {
  role: SessionUser['role']
  onVoirOuvrages: (auteurNomComplet: string) => void
}

const ROLE_TEXT: Record<string, string> = { AUTEUR: 'Auteur', COAUTEUR: 'Coauteur', TRADUCTEUR: 'Traducteur', DIRECTEUR: 'Directeur' }

const AVATAR_COLORS = ['bg-rose-500', 'bg-indigo-500', 'bg-emerald-600', 'bg-amber-600', 'bg-cyan-600', 'bg-violet-500', 'bg-orange-500', 'bg-teal-600']

const FIELD = 'h-10 w-full rounded-lg border border-outline-strong bg-surface px-3 text-sm text-on-surface placeholder:text-on-neutral-soft outline-none transition-colors hover:border-on-neutral-soft focus:border-accent focus:ring-1 focus:ring-accent'
const CARD = 'rounded-2xl border border-outline bg-surface shadow-sm'
const BTN = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:opacity-50'

/* ---------- Utilitaires ---------- */

function avatarColor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

function lifeSpan(a: Pick<Auteur, 'anneeNaissance' | 'anneeDeces'>) {
  if (!a.anneeNaissance) return null
  const end = a.anneeDeces ?? new Date().getFullYear()
  return { range: `${a.anneeNaissance} – ${a.anneeDeces ?? 'aujourd’hui'}`, age: `${end - a.anneeNaissance} ans`, alive: !a.anneeDeces }
}

/* Photo si disponible (et valide), sinon initiales colorées */
function Avatar({ nom, prenom, photoUrl, className }: { nom: string; prenom: string; photoUrl?: string | null; className: string }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [photoUrl])

  const full = `${prenom} ${nom}`.trim()
  if (photoUrl && !failed) {
    return <img src={photoUrl} alt={full} onError={() => setFailed(true)} className={`${className} shrink-0 rounded-full border border-outline object-cover`} />
  }
  return (
    <span aria-hidden="true" className={`${className} ${avatarColor(full)} flex shrink-0 select-none items-center justify-center rounded-full font-headline text-white`}>
      {((prenom?.[0] ?? '') + (nom?.[0] ?? '')).toUpperCase() || '?'}
    </span>
  )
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

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1.5 ${wide ? 'col-span-2' : ''}`}>
      <span className="text-sm font-medium text-on-surface">{label}</span>
      {children}
    </label>
  )
}

/* ---------- Page ---------- */

export function AuteursPage({ role, onVoirOuvrages }: AuteursPageProps) {
  const canEdit = role !== 'ADHERENT'

  const [auteurs, setAuteurs] = useState<Auteur[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [nationaliteFilter, setNationaliteFilter] = useState('ALL')

  // Sélection : l'identité s'affiche tout de suite (liste), les ouvrages arrivent avec le détail
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<AuteurDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const requestRef = useRef(0)

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Auteur | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [nom, setNom] = useState('')
  const [prenom, setPrenom] = useState('')
  const [nationalite, setNationalite] = useState('Française')
  const [anneeNaissance, setAnneeNaissance] = useState('')
  const [anneeDeces, setAnneeDeces] = useState('')
  const [biographie, setBiographie] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')

  const load = useCallback(() => {
    apiGet<Auteur[]>('/api/auteurs')
      .then((a) => { setAuteurs(a ?? []); setError(null) })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  // Un compteur de requêtes évite d'afficher le détail d'un auteur cliqué trop tôt
  const loadDetail = useCallback((id: number) => {
    const request = ++requestRef.current
    setDetailLoading(true)
    setDetailError(null)
    apiGet<AuteurDetail>(`/api/auteurs/${id}`)
      .then((d) => { if (request === requestRef.current) setDetail(d) })
      .catch((e: Error) => { if (request === requestRef.current) setDetailError(e.message) })
      .finally(() => { if (request === requestRef.current) setDetailLoading(false) })
  }, [])

  function select(a: Auteur) {
    if (a.id === selectedId) return
    setSelectedId(a.id)
    setDetail(null)
    loadDetail(a.id)
  }

  function clearSelection() {
    requestRef.current++
    setSelectedId(null)
    setDetail(null)
    setDetailLoading(false)
  }

  const nationalites = useMemo(() => Array.from(new Set(auteurs.map((a) => a.nationalite).filter(Boolean))).sort(), [auteurs])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return auteurs
      .filter((a) => (nationaliteFilter === 'ALL' || a.nationalite === nationaliteFilter)
        && (!q || `${a.nomAuteur} ${a.prenomAuteur} ${a.nationalite} ${a.biographie}`.toLowerCase().includes(q)))
      .sort((a, b) => a.nomAuteur.localeCompare(b.nomAuteur, 'fr') || a.prenomAuteur.localeCompare(b.prenomAuteur, 'fr'))
  }, [auteurs, query, nationaliteFilter])

  const base = auteurs.find((a) => a.id === selectedId) ?? null
  const author: Auteur | null = detail ?? base
  const hasFilters = query.trim() !== '' || nationaliteFilter !== 'ALL'

  /* ---- Formulaire ---- */
  function resetForm() {
    setNom(''); setPrenom(''); setNationalite('Française'); setAnneeNaissance(''); setAnneeDeces('')
    setBiographie(''); setPhotoUrl(''); setEditingId(null); setFormError(null)
  }

  function openAdd() { resetForm(); setFormOpen(true) }

  function openEdit(a: Auteur) {
    setEditingId(a.id); setFormError(null)
    setNom(a.nomAuteur); setPrenom(a.prenomAuteur); setNationalite(a.nationalite)
    setAnneeNaissance(a.anneeNaissance?.toString() ?? ''); setAnneeDeces(a.anneeDeces?.toString() ?? '')
    setBiographie(a.biographie); setPhotoUrl(a.photoUrl ?? '')
    setFormOpen(true)
  }

  function closeForm() { setFormOpen(false); resetForm() }

  const datesInvalid = !!anneeNaissance && !!anneeDeces && Number(anneeDeces) < Number(anneeNaissance)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (datesInvalid) return
    setFormError(null)
    const payload = {
      nomAuteur: nom, prenomAuteur: prenom, nationalite,
      anneeNaissance: anneeNaissance ? Number(anneeNaissance) : null,
      anneeDeces: anneeDeces ? Number(anneeDeces) : null,
      biographie, photoUrl: photoUrl || null,
    }
    try {
      if (editingId === null) {
        await apiPost('/api/auteurs', payload)
      } else {
        await apiPut(`/api/auteurs/${editingId}`, payload)
        if (editingId === selectedId) loadDetail(editingId)
      }
      closeForm()
      load()
    } catch (err) {
      setFormError((err as Error).message)
    }
  }

  async function handleDelete() {
    if (!toDelete) return
    setDeleteError(null)
    try {
      await apiDelete(`/api/auteurs/${toDelete.id}`)
      if (toDelete.id === selectedId) clearSelection()
      setToDelete(null)
      load()
    } catch (err) {
      setDeleteError((err as Error).message)
    }
  }

  const span = author ? lifeSpan(author) : null

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">Auteurs</h1>
          <p className="mt-1 text-sm text-on-neutral-soft tabular-nums">
            {filtered.length === auteurs.length ? `${auteurs.length} auteur(s)` : `${filtered.length} sur ${auteurs.length} auteur(s)`}
          </p>
        </div>
        {canEdit && (
          <button type="button" onClick={openAdd} className={`${BTN} bg-accent text-on-accent hover:opacity-90`}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter un auteur
          </button>
        )}
      </header>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-danger-soft px-4 py-3 text-sm text-on-danger-soft">
          <span>{error}</span>
          <button type="button" aria-label="Fermer le message" onClick={() => setError(null)}><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* ---------- Liste ---------- */}
        <div className="flex min-w-0 flex-col gap-4">
          <section className={`${CARD} flex flex-wrap items-center gap-3 p-4`}>
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" aria-hidden="true" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nom, nationalité, biographie…" aria-label="Rechercher un auteur" className={`${FIELD} h-11 ps-10`} />
            </div>
            <select aria-label="Filtrer par nationalité" value={nationaliteFilter} onChange={(e) => setNationaliteFilter(e.target.value)} className={`${FIELD} h-11 w-auto min-w-[160px]`}>
              <option value="ALL">Toutes les nationalités</option>
              {nationalites.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            {hasFilters && (
              <button type="button" onClick={() => { setQuery(''); setNationaliteFilter('ALL') }} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-accent hover:bg-accent-soft">
                <X className="h-3.5 w-3.5" aria-hidden="true" /> Réinitialiser
              </button>
            )}
          </section>

          {loading ? (
            <p role="status" className={`${CARD} px-6 py-14 text-center text-sm text-on-neutral-soft`}>Chargement des auteurs…</p>
          ) : filtered.length === 0 ? (
            <p className={`${CARD} px-6 py-14 text-center text-sm text-on-neutral-soft`}>
              {auteurs.length === 0 ? 'Aucun auteur enregistré pour le moment.' : 'Aucun auteur ne correspond à ces critères.'}
            </p>
          ) : (
            <ul className="grid gap-2 xl:grid-cols-2">
              {filtered.map((a) => {
                const active = a.id === selectedId
                const years = lifeSpan(a)
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => select(a)}
                      aria-pressed={active}
                      className={`group flex w-full items-center gap-3 rounded-2xl border p-3 text-start transition-colors ${active ? 'border-accent bg-accent-soft' : 'border-outline bg-surface hover:border-outline-strong hover:bg-surface-container-low'}`}
                    >
                      <Avatar nom={a.nomAuteur} prenom={a.prenomAuteur} photoUrl={a.photoUrl} className="h-12 w-12 text-base" />
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm font-semibold ${active ? 'text-on-accent-soft' : 'text-primary'}`}>{a.prenomAuteur} {a.nomAuteur}</span>
                        <span className="block truncate text-xs text-on-neutral-soft">
                          {[a.nationalite, years?.range].filter(Boolean).join(' · ') || 'Informations non renseignées'}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold tabular-nums text-on-neutral-soft ring-1 ring-outline">
                        {a.nbOuvrages} ouvrage(s)
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-on-neutral-soft rtl:rotate-180" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* ---------- Fiche de l'auteur (panneau latéral, plein écran sur mobile) ---------- */}
        {author ? (
          <aside
            aria-label={`Fiche de ${author.prenomAuteur} ${author.nomAuteur}`}
            className="fixed inset-0 z-50 overflow-y-auto bg-surface lg:sticky lg:inset-auto lg:top-24 lg:z-auto lg:max-h-[calc(100vh-7rem)] lg:rounded-2xl lg:border lg:border-outline lg:shadow-sm"
          >
            <div className="relative flex flex-col items-center gap-3 border-b border-outline bg-surface-container-low px-6 pb-6 pt-10 text-center">
              <button type="button" aria-label="Fermer la fiche" onClick={clearSelection} className="absolute end-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline bg-surface text-on-neutral-soft hover:text-primary">
                <X className="h-4 w-4" />
              </button>
              <Avatar nom={author.nomAuteur} prenom={author.prenomAuteur} photoUrl={author.photoUrl} className="h-24 w-24 text-3xl" />
              <div>
                <h2 className="font-headline text-headline-md text-primary">{author.prenomAuteur} {author.nomAuteur}</h2>
                <p className="mt-1 text-sm text-on-neutral-soft">{[author.nationalite, span && `${span.range} (${span.age})`].filter(Boolean).join(' · ')}</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button type="button" onClick={() => onVoirOuvrages(author.nomAuteur)} className={`${BTN} h-9 bg-accent text-on-accent hover:opacity-90`}>
                  Voir dans le catalogue <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </button>
                {canEdit && (
                  <>
                    <button type="button" onClick={() => openEdit(author)} aria-label="Modifier" title="Modifier" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline-strong bg-surface text-primary hover:bg-surface-container-low">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => { setDeleteError(null); setToDelete(author) }} aria-label="Supprimer" title="Supprimer" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline-strong bg-surface text-danger hover:bg-danger-soft">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-6 p-6">
              <section aria-labelledby="bio-title">
                <h3 id="bio-title" className="text-xs font-semibold uppercase tracking-wide text-on-neutral-soft">Biographie</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-on-surface">
                  {author.biographie || <span className="text-on-neutral-soft">Aucune biographie renseignée.</span>}
                </p>
              </section>

              <section aria-labelledby="works-title">
                <h3 id="works-title" className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-on-neutral-soft">
                  Ouvrages
                  <span className="rounded-full bg-surface-container-low px-2 py-0.5 tabular-nums">{detail ? detail.ouvrages.length : author.nbOuvrages}</span>
                </h3>

                {detailLoading && <p role="status" className="mt-3 text-sm text-on-neutral-soft">Chargement des ouvrages…</p>}
                {detailError && (
                  <p role="alert" className="mt-3 rounded-xl bg-danger-soft p-3 text-sm text-on-danger-soft">
                    {detailError}{' '}
                    <button type="button" onClick={() => loadDetail(author.id)} className="font-semibold underline">Réessayer</button>
                  </p>
                )}
                {detail && detail.ouvrages.length === 0 && <p className="mt-3 text-sm text-on-neutral-soft">Aucun ouvrage enregistré pour cet auteur.</p>}
                {detail && detail.ouvrages.length > 0 && (
                  <ul className="mt-3 flex flex-col gap-2">
                    {detail.ouvrages.map((o) => (
                      <li key={o.id} className="flex gap-3 rounded-xl border border-outline p-3">
                        <BookCover src={(o as { couvertureUrl?: string | null }).couvertureUrl} alt="" className="h-16 w-12 shrink-0 rounded-md border border-outline object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-semibold leading-snug text-primary">{o.titre}</h4>
                            <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-on-accent-soft">{ROLE_TEXT[o.roleAuteur] ?? o.roleAuteur}</span>
                          </div>
                          {o.sousTitre && <p className="mt-0.5 text-xs italic text-on-neutral-soft">{o.sousTitre}</p>}
                          <p className="mt-1 text-xs tabular-nums text-on-neutral-soft">
                            {[o.isbn && `ISBN ${o.isbn}`, o.anneePublication, o.editeur].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </aside>
        ) : (
          <div className={`${CARD} hidden flex-col items-center justify-center gap-1 px-6 py-20 text-center lg:flex`}>
            <p className="text-sm font-semibold text-on-surface">Aucun auteur sélectionné</p>
            <p className="text-sm text-on-neutral-soft">Cliquez sur un auteur pour afficher sa fiche et ses ouvrages.</p>
          </div>
        )}
      </div>

      {/* ---------- Ajout / modification ---------- */}
      {formOpen && canEdit && (
        <Modal title={editingId === null ? 'Nouvel auteur' : 'Modifier l’auteur'} onClose={closeForm}>
          <form className="grid grid-cols-2 gap-4" onSubmit={handleSubmit}>
            <div className="col-span-2 flex items-center gap-4 rounded-xl bg-surface-container-low p-3">
              <Avatar nom={nom || '?'} prenom={prenom} photoUrl={photoUrl} className="h-16 w-16 text-xl" />
              <Field label="Photo (URL)">
                <input type="url" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://…/photo.jpg" className={FIELD} />
              </Field>
            </div>
            <Field label="Nom *"><input type="text" required value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Dupont" className={FIELD} /></Field>
            <Field label="Prénom"><input type="text" value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Jean" className={FIELD} /></Field>
            <Field label="Nationalité" wide><input type="text" value={nationalite} onChange={(e) => setNationalite(e.target.value)} className={FIELD} /></Field>
            <Field label="Année de naissance"><input type="number" value={anneeNaissance} onChange={(e) => setAnneeNaissance(e.target.value)} placeholder="1975" className={FIELD} /></Field>
            <Field label="Année de décès"><input type="number" value={anneeDeces} onChange={(e) => setAnneeDeces(e.target.value)} placeholder="2020" className={FIELD} /></Field>
            {datesInvalid && <p role="alert" className="col-span-2 text-sm text-danger">L’année de décès ne peut pas précéder l’année de naissance.</p>}
            <Field label="Biographie" wide>
              <textarea rows={4} value={biographie} onChange={(e) => setBiographie(e.target.value)} className={`${FIELD} h-auto py-2`} />
            </Field>
            {formError && <p role="alert" className="col-span-2 rounded-xl bg-danger-soft p-3 text-sm text-on-danger-soft">{formError}</p>}
            <div className="col-span-2 flex justify-end gap-2 border-t border-outline pt-4">
              <button type="button" onClick={closeForm} className={`${BTN} border border-outline-strong text-primary hover:bg-surface-container-low`}>Annuler</button>
              <button type="submit" disabled={datesInvalid} className={`${BTN} bg-accent text-on-accent hover:opacity-90`}>{editingId === null ? 'Ajouter' : 'Enregistrer'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ---------- Suppression ---------- */}
      {toDelete && (
        <Modal title="Supprimer cet auteur ?" size="max-w-md" onClose={() => setToDelete(null)}>
          <p className="text-sm text-on-surface">
            <strong className="text-primary">{toDelete.prenomAuteur} {toDelete.nomAuteur}</strong> sera supprimé définitivement.
          </p>
          <p className="rounded-xl bg-warning-soft p-3 text-sm text-on-warning-soft">
            Les ouvrages dont il est le seul auteur seront également supprimés. Cette action est irréversible.
          </p>
          {deleteError && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-on-danger-soft">{deleteError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setToDelete(null)} className={`${BTN} border border-outline-strong text-primary hover:bg-surface-container-low`}>Annuler</button>
            <button type="button" onClick={() => void handleDelete()} className={`${BTN} bg-danger text-on-danger hover:opacity-90`}>Supprimer définitivement</button>
          </div>
        </Modal>
      )}
    </>
  )
}
