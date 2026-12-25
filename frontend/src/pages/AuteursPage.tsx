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

/* ---------- Constantes ---------- */

const ROLE_TEXT: Record<string, string> = { AUTEUR: 'Auteur', COAUTEUR: 'Coauteur', TRADUCTEUR: 'Traducteur', DIRECTEUR: 'Directeur' }
const AVATAR_TONES = ['bg-accent-soft text-on-accent-soft', 'bg-info-soft text-on-info-soft', 'bg-success-soft text-on-success-soft', 'bg-warning-soft text-on-warning-soft']

const FIELD = 'h-10 w-full rounded-lg border border-outline-strong bg-surface px-3 text-sm text-on-surface placeholder:text-on-neutral-soft outline-none focus:border-accent focus:ring-1 focus:ring-accent'
const CARD = 'rounded-2xl border border-outline bg-surface shadow-sm'
const BTN = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:opacity-50'
const BTN_PRIMARY = `${BTN} bg-accent text-on-accent hover:opacity-90`
const BTN_SECONDARY = `${BTN} border border-outline-strong bg-surface text-primary hover:bg-surface-container-low`

const BTN_ICON = 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-outline-strong bg-surface text-primary hover:bg-surface-container-low'
const BTN_DANGER = `${BTN} border border-outline-strong bg-surface text-danger hover:bg-danger-soft`

const NO_FILTERS = { q: '', nationalite: '', statut: '', siecle: '', ouvrages: '' }
type Filters = typeof NO_FILTERS
type Tri = 'nom' | 'ouvrages' | 'recent' | 'ancien'

/* ---------- Utilitaires ---------- */

const fullName = (a: Pick<Auteur, 'nomAuteur' | 'prenomAuteur'>) => `${a.prenomAuteur} ${a.nomAuteur}`.trim()
const century = (year: number) => Math.floor((year - 1) / 100) + 1

function lifeSpan(a: Auteur) {
  if (!a.anneeNaissance) return a.anneeDeces ? `Décès en ${a.anneeDeces}` : null
  const age = (a.anneeDeces ?? new Date().getFullYear()) - a.anneeNaissance
  return `${a.anneeNaissance} – ${a.anneeDeces ?? 'aujourd’hui'} (${age} ans)`
}

function matches(a: Auteur, f: Filters) {
  const q = f.q.trim().toLowerCase()
  if (q && !`${fullName(a)} ${a.nomAuteur} ${a.nationalite} ${a.biographie}`.toLowerCase().includes(q)) return false
  if (f.nationalite && a.nationalite !== f.nationalite) return false
  if (f.statut === 'vivant' && (!a.anneeNaissance || a.anneeDeces)) return false
  if (f.statut === 'decede' && !a.anneeDeces) return false
  if (f.siecle && (!a.anneeNaissance || century(a.anneeNaissance) !== Number(f.siecle))) return false
  if (f.ouvrages === 'avec' && a.nbOuvrages === 0) return false
  if (f.ouvrages === 'sans' && a.nbOuvrages > 0) return false
  return true
}

function compare(a: Auteur, b: Auteur, tri: Tri) {
  const byName = a.nomAuteur.localeCompare(b.nomAuteur, 'fr') || a.prenomAuteur.localeCompare(b.prenomAuteur, 'fr')
  if (tri === 'ouvrages') return b.nbOuvrages - a.nbOuvrages || byName
  if (tri === 'nom') return byName
  // Les années inconnues restent en fin de liste
  const unknown = Number(!a.anneeNaissance) - Number(!b.anneeNaissance)
  const diff = (a.anneeNaissance ?? 0) - (b.anneeNaissance ?? 0)
  return unknown || (tri === 'ancien' ? diff : -diff) || byName
}

/* ---------- Petits composants ---------- */

function Avatar({ name, photoUrl, className }: { name: string; photoUrl?: string | null; className: string }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [photoUrl])

  if (photoUrl && !failed) {
    return <img src={photoUrl} alt="" onError={() => setFailed(true)} className={`${className} shrink-0 rounded-full border border-outline object-cover`} />
  }
  const tone = AVATAR_TONES[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % AVATAR_TONES.length]
  const initials = name.split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <span aria-hidden="true" className={`${className} ${tone} flex shrink-0 select-none items-center justify-center rounded-full font-headline`}>
      {initials || '?'}
    </span>
  )
}

function Modal({ title, onClose, children, size = 'max-w-lg' }: { title: string; onClose: () => void; children: ReactNode; size?: string }) {
  return (
    <ModalShell title={title} onClose={onClose} size={size}>
      <header className="flex items-center justify-between gap-4">
        <h2 className="font-headline text-headline-sm text-primary">{title}</h2>
        <button type="button" aria-label="Fermer" onClick={onClose} className={BTN_ICON}>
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

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <Field label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={FIELD}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </Field>
  )
}

/* ---------- Page ---------- */

const EMPTY_FORM = { nom: '', prenom: '', nationalite: 'Française', naissance: '', deces: '', biographie: '', photoUrl: '' }

export function AuteursPage({ role, onVoirOuvrages }: AuteursPageProps) {
  const canEdit = role !== 'ADHERENT'

  const [auteurs, setAuteurs] = useState<Auteur[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [tri, setTri] = useState<Tri>('nom')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<AuteurDetail | null>(null)
  const [detailError, setDetailError] = useState<string | null>(null)
  const requestRef = useRef(0)

  // null : formulaire fermé ; 'new' : ajout ; nombre : modification
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Auteur | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const load = useCallback(() => {
    apiGet<Auteur[]>('/api/auteurs')
      .then((a) => { setAuteurs(a ?? []); setError(null) })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  // Le compteur ignore les réponses devenues obsolètes
  const loadDetail = useCallback((id: number) => {
    const request = ++requestRef.current
    setDetailError(null)
    apiGet<AuteurDetail>(`/api/auteurs/${id}`)
      .then((d) => { if (request === requestRef.current) setDetail(d) })
      .catch((e: Error) => { if (request === requestRef.current) setDetailError(e.message) })
  }, [])

  function select(id: number | null) {
    if (id === selectedId) return
    requestRef.current++
    setSelectedId(id)
    setDetail(null)
    setDetailError(null)
    if (id !== null) loadDetail(id)
  }

  const setFilter = (key: keyof Filters) => (value: string) => setFilters((f) => ({ ...f, [key]: value }))
  const hasFilters = Object.values(filters).some((v) => v.trim() !== '')

  const nationalites = useMemo(() => Array.from(new Set(auteurs.map((a) => a.nationalite).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'fr')), [auteurs])
  const siecles = useMemo(() => Array.from(new Set(auteurs.flatMap((a) => (a.anneeNaissance ? [century(a.anneeNaissance)] : [])))).sort((a, b) => b - a), [auteurs])
  const visible = useMemo(() => auteurs.filter((a) => matches(a, filters)).sort((a, b) => compare(a, b, tri)), [auteurs, filters, tri])

  const author: Auteur | null = detail ?? auteurs.find((a) => a.id === selectedId) ?? null

  /* ---- Formulaire ---- */
  function openForm(a?: Auteur) {
    setFormError(null)
    setForm(a ? {
      nom: a.nomAuteur, prenom: a.prenomAuteur, nationalite: a.nationalite,
      naissance: a.anneeNaissance?.toString() ?? '', deces: a.anneeDeces?.toString() ?? '',
      biographie: a.biographie, photoUrl: a.photoUrl ?? '',
    } : EMPTY_FORM)
    setEditing(a ? a.id : 'new')
  }

  const input = (key: keyof typeof EMPTY_FORM) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => { const { value } = e.target; setForm((f) => ({ ...f, [key]: value })) },
    className: FIELD,
  })
  const datesInvalid = !!form.naissance && !!form.deces && Number(form.deces) < Number(form.naissance)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (datesInvalid) return
    setFormError(null)
    const payload = {
      nomAuteur: form.nom, prenomAuteur: form.prenom, nationalite: form.nationalite,
      anneeNaissance: form.naissance ? Number(form.naissance) : null,
      anneeDeces: form.deces ? Number(form.deces) : null,
      biographie: form.biographie, photoUrl: form.photoUrl || null,
    }
    try {
      if (editing === 'new') await apiPost('/api/auteurs', payload)
      else {
        await apiPut(`/api/auteurs/${editing}`, payload)
        if (editing !== null && editing === selectedId) loadDetail(editing)
      }
      setEditing(null)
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
      if (toDelete.id === selectedId) select(null)
      setToDelete(null)
      load()
    } catch (err) {
      setDeleteError((err as Error).message)
    }
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-headline text-headline-lg text-primary">Auteurs</h1>
        {canEdit && (
          <button type="button" onClick={() => openForm()} className={BTN_PRIMARY}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter un auteur
          </button>
        )}
      </header>

      {error && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-on-danger-soft">{error}</p>}

      {/* ---------- Recherche, filtres et tri ---------- */}
      <section aria-label="Filtres" className={`${CARD} flex flex-col gap-4 p-4`}>
        <div className="relative">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" aria-hidden="true" />
          <input type="search" value={filters.q} onChange={(e) => setFilter('q')(e.target.value)} placeholder="Nom, nationalité, biographie…" aria-label="Rechercher un auteur" className={`${FIELD} ps-10`} />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Select label="Nationalité" value={filters.nationalite} onChange={setFilter('nationalite')} options={[['', 'Toutes'], ...nationalites.map((n): [string, string] => [n, n])]} />
          <Select label="Statut" value={filters.statut} onChange={setFilter('statut')} options={[['', 'Tous'], ['vivant', 'En vie'], ['decede', 'Décédé']]} />
          <Select label="Né au" value={filters.siecle} onChange={setFilter('siecle')} options={[['', 'Tous les siècles'], ...siecles.map((s): [string, string] => [String(s), `${s}ᵉ siècle`])]} />
          <Select label="Ouvrages" value={filters.ouvrages} onChange={setFilter('ouvrages')} options={[['', 'Tous'], ['avec', 'Avec ouvrages'], ['sans', 'Sans ouvrage']]} />
          <Select label="Trier par" value={tri} onChange={(v) => setTri(v as Tri)} options={[['nom', 'Nom (A à Z)'], ['ouvrages', 'Nombre d’ouvrages'], ['recent', 'Plus jeunes d’abord'], ['ancien', 'Plus anciens d’abord']]} />
        </div>
        <div className="flex min-h-9 items-center justify-between gap-3 text-sm">
          <p role="status" className="tabular-nums text-on-neutral-soft">{visible.length} sur {auteurs.length} auteur(s)</p>
          {hasFilters && (
            <button type="button" onClick={() => setFilters(NO_FILTERS)} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 font-medium text-accent hover:bg-accent-soft">
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Effacer les filtres
            </button>
          )}
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* ---------- Liste ---------- */}
        {loading || visible.length === 0 ? (
          <p className={`${CARD} px-6 py-14 text-center text-sm text-on-neutral-soft`}>
            {loading ? 'Chargement des auteurs…' : auteurs.length === 0 ? 'Aucun auteur enregistré pour le moment.' : 'Aucun auteur ne correspond à ces filtres.'}
          </p>
        ) : (
          <ul className={`${CARD} divide-y divide-outline overflow-hidden`}>
            {visible.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => select(a.id)} aria-pressed={a.id === selectedId} className={`flex w-full items-center gap-3 px-4 py-3 text-start ${a.id === selectedId ? 'bg-accent-soft' : 'hover:bg-surface-container-low'}`}>
                  <Avatar name={fullName(a)} photoUrl={a.photoUrl} className="h-11 w-11 text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-primary">{fullName(a)}</span>
                    <span className="block truncate text-xs text-on-neutral-soft">{[a.nationalite, lifeSpan(a)].filter(Boolean).join(', ') || 'Informations non renseignées'}</span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-on-neutral-soft">{a.nbOuvrages} ouvrage(s)</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-on-neutral-soft rtl:rotate-180" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* ---------- Fiche (panneau latéral, plein écran sur mobile) ---------- */}
        {author ? (
          <aside aria-label={`Fiche de ${fullName(author)}`} className="fixed inset-0 z-50 overflow-y-auto bg-surface lg:sticky lg:inset-auto lg:top-24 lg:z-auto lg:max-h-[calc(100vh-7rem)] lg:rounded-2xl lg:border lg:border-outline lg:shadow-sm">
            <div className="flex items-start gap-4 border-b border-outline bg-surface-container-low p-5">
              <Avatar name={fullName(author)} photoUrl={author.photoUrl} className="h-20 w-20 text-2xl" />
              <div className="min-w-0 flex-1">
                <h2 className="font-headline text-headline-sm text-primary">{fullName(author)}</h2>
                <p className="mt-1 text-sm text-on-neutral-soft">{author.nationalite}</p>
                <p className="text-sm tabular-nums text-on-neutral-soft">{lifeSpan(author)}</p>
              </div>
              <button type="button" aria-label="Fermer la fiche" onClick={() => select(null)} className={BTN_ICON}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-6 p-5">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => onVoirOuvrages(author.nomAuteur)} className={BTN_PRIMARY}>Voir dans le catalogue</button>
                {canEdit && (
                  <>
                    <button type="button" onClick={() => openForm(author)} className={BTN_SECONDARY}>
                      <Pencil className="h-4 w-4" aria-hidden="true" /> Modifier
                    </button>
                    <button type="button" onClick={() => { setDeleteError(null); setToDelete(author) }} className={BTN_DANGER}>
                      <Trash2 className="h-4 w-4" aria-hidden="true" /> Supprimer
                    </button>
                  </>
                )}
              </div>

              <section>
                <h3 className="font-headline text-headline-sm text-primary">Biographie</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-on-surface">{author.biographie || 'Aucune biographie renseignée.'}</p>
              </section>

              <section>
                <h3 className="font-headline text-headline-sm text-primary">Ouvrages ({detail ? detail.ouvrages.length : author.nbOuvrages})</h3>
                {!detail && !detailError && <p role="status" className="mt-3 text-sm text-on-neutral-soft">Chargement des ouvrages…</p>}
                {detailError && (
                  <p role="alert" className="mt-3 rounded-xl bg-danger-soft p-3 text-sm text-on-danger-soft">
                    {detailError}{' '}
                    <button type="button" onClick={() => loadDetail(author.id)} className="font-semibold underline">Réessayer</button>
                  </p>
                )}
                {detail && detail.ouvrages.length === 0 && <p className="mt-3 text-sm text-on-neutral-soft">Aucun ouvrage enregistré pour cet auteur.</p>}
                <ul className="mt-3 divide-y divide-outline">
                  {detail?.ouvrages.map((o) => (
                    <li key={o.id} className="flex gap-3 py-3">
                      <BookCover src={(o as { couvertureUrl?: string | null }).couvertureUrl} alt="" className="h-16 w-12 shrink-0 rounded-md border border-outline object-cover" />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-semibold text-primary">{o.titre}</h4>
                        {o.sousTitre && <p className="text-xs italic text-on-neutral-soft">{o.sousTitre}</p>}
                        <p className="mt-1 text-xs tabular-nums text-on-neutral-soft">
                          {[ROLE_TEXT[o.roleAuteur] ?? o.roleAuteur, o.anneePublication, o.editeur, o.isbn && `ISBN ${o.isbn}`].filter(Boolean).join(', ')}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </aside>
        ) : (
          <p className={`${CARD} hidden px-6 py-20 text-center text-sm text-on-neutral-soft lg:block`}>Cliquez sur un auteur pour afficher sa fiche et ses ouvrages.</p>
        )}
      </div>

      {/* ---------- Ajout / modification ---------- */}
      {editing !== null && canEdit && (
        <Modal title={editing === 'new' ? 'Nouvel auteur' : 'Modifier l’auteur'} onClose={() => setEditing(null)}>
          <form className="grid grid-cols-2 gap-4" onSubmit={handleSubmit}>
            <div className="col-span-2 flex items-center gap-4">
              <Avatar name={`${form.prenom} ${form.nom}`} photoUrl={form.photoUrl} className="h-16 w-16 text-xl" />
              <div className="flex-1">
                <Field label="Photo (URL)"><input type="url" placeholder="https://…/photo.jpg" {...input('photoUrl')} /></Field>
              </div>
            </div>
            <Field label="Nom *"><input type="text" required {...input('nom')} /></Field>
            <Field label="Prénom"><input type="text" {...input('prenom')} /></Field>
            <Field label="Nationalité" wide><input type="text" {...input('nationalite')} /></Field>
            <Field label="Année de naissance"><input type="number" {...input('naissance')} /></Field>
            <Field label="Année de décès"><input type="number" {...input('deces')} /></Field>
            {datesInvalid && <p role="alert" className="col-span-2 text-sm text-danger">L’année de décès ne peut pas précéder l’année de naissance.</p>}
            <Field label="Biographie" wide><textarea rows={4} {...input('biographie')} className={`${FIELD} h-auto py-2`} /></Field>
            {formError && <p role="alert" className="col-span-2 rounded-xl bg-danger-soft p-3 text-sm text-on-danger-soft">{formError}</p>}
            <div className="col-span-2 flex justify-end gap-2 border-t border-outline pt-4">
              <button type="button" onClick={() => setEditing(null)} className={BTN_SECONDARY}>Annuler</button>
              <button type="submit" disabled={datesInvalid} className={BTN_PRIMARY}>{editing === 'new' ? 'Ajouter' : 'Enregistrer'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ---------- Suppression ---------- */}
      {toDelete && (
        <Modal title="Supprimer cet auteur ?" size="max-w-md" onClose={() => setToDelete(null)}>
          <p className="text-sm text-on-surface"><strong className="text-primary">{fullName(toDelete)}</strong> sera supprimé définitivement.</p>
          <p className="rounded-xl bg-warning-soft p-3 text-sm text-on-warning-soft">
            Les ouvrages dont il est le seul auteur seront également supprimés. Cette action est irréversible.
          </p>
          {deleteError && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-on-danger-soft">{deleteError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setToDelete(null)} className={BTN_SECONDARY}>Annuler</button>
            <button type="button" onClick={() => void handleDelete()} className={`${BTN} bg-danger text-on-danger hover:opacity-90`}>Supprimer définitivement</button>
          </div>
        </Modal>
      )}
    </>
  )
}