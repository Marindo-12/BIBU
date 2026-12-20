
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { apiGet, apiPost, apiPut, apiPatch } from '../api'
import type {
  Parametre,
  CategorieProfil,
  ComptePersonnel,
  PrivilegeCode,
} from '../types'

// ============================================================
// CONSTANTS
// ============================================================

const PRIVILEGES: Array<{ code: PrivilegeCode; label: string; description: string }> = [
  { code: 'VOIR_TABLEAU', label: 'Tableau de bord', description: 'Accéder à la vue générale.' },
  { code: 'GERER_CATALOGUE', label: 'Gestion du catalogue', description: 'Ouvrages, exemplaires et auteurs.' },
  { code: 'GERER_CIRCULATION', label: 'Circulation', description: 'Emprunts et réservations.' },
  { code: 'GERER_ADHERENTS', label: 'Adhérents', description: 'Gestion des membres de la bibliothèque.' },
  { code: 'VOIR_STATISTIQUES', label: 'Statistiques', description: 'Consulter les indicateurs et rapports.' },
  { code: 'GERER_CONFIGURATION', label: 'Configuration', description: 'Paramètres et catégories.' },
  { code: 'GERER_COMPTES', label: 'Comptes et privilèges', description: 'Gestion du personnel et des accès.' },
]

const PRIVILEGES_BIBLIOTHECAIRE: PrivilegeCode[] = [
  'VOIR_TABLEAU',
  'GERER_CATALOGUE',
  'GERER_CIRCULATION',
  'GERER_ADHERENTS',
  'VOIR_STATISTIQUES',
]

type Tab = 'parametres' | 'categories' | 'comptes'

const EMPTY_ACCOUNT = {
  identifiant: '',
  motDePasse: '',
  nom: '',
  prenom: '',
  email: '',
  role: 'BIBLIOTHECAIRE' as ComptePersonnel['role'],
  privileges: [...PRIVILEGES_BIBLIOTHECAIRE],
}

const EMPTY_CATEGORY = {
  nomCategorie: '',
  description: '',
  quotaEmprunt: 5,
  dureeEmpruntJours: 14,
  statutCategorie: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
}

// ============================================================
// REUSABLE COMPONENTS (SAME FILE)
// ============================================================

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-on-neutral-soft">
            {eyebrow}
          </p>
        )}
        <h2 className="font-headline text-headline-md text-primary">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-on-neutral-soft">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  )
}

function Panel({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`overflow-hidden rounded-xl border border-outline bg-surface shadow-sm ${className}`}>
      {children}
    </section>
  )
}

function Field({
  label,
  children,
  hint,
  required,
}: {
  label: string
  children: ReactNode
  hint?: string
  required?: boolean
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-xs font-semibold text-on-surface">
        {label}
        {required && <span className="ms-1 text-danger">*</span>}
      </span>
      {children}
      {hint && (
        <span className="text-[11px] leading-relaxed text-on-neutral-soft">
          {hint}
        </span>
      )}
    </label>
  )
}

const INPUT =
  'h-10 w-full min-w-0 rounded-lg border border-outline bg-background px-3 text-sm text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:opacity-50'

const BUTTON_PRIMARY =
  'inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'

const BUTTON_SECONDARY =
  'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-outline bg-surface px-4 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low disabled:opacity-50'

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
      active
        ? 'bg-success-soft text-success'
        : 'bg-surface-container-high text-on-neutral-soft'
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-success' : 'bg-on-neutral-soft'}`} />
      {active ? 'Actif' : 'Inactif'}
    </span>
  )
}

function Feedback({
  message,
  type = 'error',
}: {
  message: string
  type?: 'error' | 'success'
}) {
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`mb-4 flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
        type === 'error'
          ? 'border-danger/20 bg-danger-soft text-on-danger-soft'
          : 'border-success/20 bg-success-soft text-success'
      }`}
    >
      <span className="font-bold">{type === 'error' ? '!' : '✓'}</span>
      <span>{message}</span>
    </div>
  )
}

function EmptyState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-surface-container-low text-2xl text-on-neutral-soft">
        ◇
      </div>
      <p className="font-semibold text-on-surface">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-on-neutral-soft">{description}</p>
    </div>
  )
}

function StatCard({
  label,
  value,
  detail,
  symbol,
}: {
  label: string
  value: number
  detail: string
  symbol: string
}) {
  return (
    <div className="rounded-xl border border-outline bg-surface p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-on-neutral-soft">{label}</p>
          <p className="mt-2 font-headline text-2xl font-bold tabular-nums text-primary">
            {value}
          </p>
          <p className="mt-1 text-[11px] text-on-neutral-soft">{detail}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-container-low text-lg text-primary">
          {symbol}
        </div>
      </div>
    </div>
  )
}

// ============================================================
// MAIN PAGE
// ============================================================

export function AdministrationPage({
  privileges,
}: {
  privileges: PrivilegeCode[]
}) {
  // ----------------------------------------------------------
  // PERMISSIONS
  // ----------------------------------------------------------

  const peutConfigurer = privileges.includes('GERER_CONFIGURATION')
  const peutGererComptes = privileges.includes('GERER_COMPTES')

  const availableTabs = useMemo(() => {
    const tabs: Tab[] = []

    if (peutConfigurer) {
      tabs.push('parametres', 'categories')
    }

    if (peutGererComptes) {
      tabs.push('comptes')
    }

    return tabs
  }, [peutConfigurer, peutGererComptes])

  // ----------------------------------------------------------
  // STATES
  // ----------------------------------------------------------

  const [activeTab, setActiveTab] = useState<Tab>(
    availableTabs[0] ?? 'parametres'
  )

  const [parametres, setParametres] = useState<Parametre[]>([])
  const [categories, setCategories] = useState<CategorieProfil[]>([])
  const [comptes, setComptes] = useState<ComptePersonnel[]>([])

  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Parameter editing
  const [editCode, setEditCode] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  // Category creation and search
  const [newCat, setNewCat] = useState({ ...EMPTY_CATEGORY })
  const [categorySearch, setCategorySearch] = useState('')

  // Account creation and search
  const [newAccount, setNewAccount] = useState({ ...EMPTY_ACCOUNT })
  const [accountSearch, setAccountSearch] = useState('')

  // ----------------------------------------------------------
  // DATA LOADING
  // ----------------------------------------------------------

  const loadParametres = async () => {
    const data = await apiGet<Parametre[]>('/api/admin/parametres')
    setParametres(data ?? [])
  }

  const loadCategories = async () => {
    const data = await apiGet<CategorieProfil[]>('/api/admin/categories')
    setCategories(data ?? [])
  }

  const loadComptes = async () => {
    const data = await apiGet<ComptePersonnel[]>('/api/admin/utilisateurs')
    setComptes(data ?? [])
  }

  const loadAll = async () => {
    setLoading(true)
    setError(null)

    try {
      const requests: Promise<void>[] = []

      if (peutConfigurer) {
        requests.push(loadParametres(), loadCategories())
      }

      if (peutGererComptes) {
        requests.push(loadComptes())
      }

      await Promise.all(requests)
    } catch (err) {
      setError((err as Error).message || 'Impossible de charger les données.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
  }, [peutConfigurer, peutGererComptes])

  // Keep the active tab within the user's permissions.
  useEffect(() => {
    if (!availableTabs.includes(activeTab)) {
      setActiveTab(availableTabs[0] ?? 'parametres')
    }
  }, [availableTabs, activeTab])

  // ----------------------------------------------------------
  // HELPERS
  // ----------------------------------------------------------

  const startAction = (key: string) => {
    setBusy(key)
    setError(null)
    setSuccess(null)
  }

  const finishAction = () => setBusy(null)

  const countActiveAccounts = comptes.filter(account => account.actif).length
  const countActiveCategories = categories.filter(
    category => category.statutCategorie === 'ACTIVE'
  ).length

  const filteredAccounts = useMemo(() => {
    const query = accountSearch.trim().toLowerCase()

    if (!query) return comptes

    return comptes.filter(account =>
      [
        account.nom,
        account.prenom,
        account.identifiant,
        account.email,
        account.role,
      ].some(value => value?.toLowerCase().includes(query))
    )
  }, [comptes, accountSearch])

  const filteredCategories = useMemo(() => {
    const query = categorySearch.trim().toLowerCase()

    if (!query) return categories

    return categories.filter(category =>
      [
        category.nomCategorie,
        category.description,
      ].some(value => value?.toLowerCase().includes(query))
    )
  }, [categories, categorySearch])

  // ----------------------------------------------------------
  // ACCOUNT MANAGEMENT
  // ----------------------------------------------------------

  const handleCreateAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    startAction('create-account')

    try {
      await apiPost<ComptePersonnel>(
        '/api/admin/utilisateurs',
        newAccount
      )

      setNewAccount({ ...EMPTY_ACCOUNT })
      await loadComptes()

      setSuccess('Le compte du personnel a été créé avec succès.')
    } catch (err) {
      setError((err as Error).message || 'Impossible de créer ce compte.')
    } finally {
      finishAction()
    }
  }

  const updateNewPrivilege = (
    privilege: PrivilegeCode,
    enabled: boolean
  ) => {
    setNewAccount(current => ({
      ...current,
      privileges: enabled
        ? [...new Set([...current.privileges, privilege])]
        : current.privileges.filter(item => item !== privilege),
    }))
  }

  const updateAccountPrivilege = (
    accountId: number,
    privilege: PrivilegeCode,
    enabled: boolean
  ) => {
    setComptes(current =>
      current.map(account =>
        account.id !== accountId
          ? account
          : {
              ...account,
              privileges: enabled
                ? [...new Set([...account.privileges, privilege])]
                : account.privileges.filter(item => item !== privilege),
            }
      )
    )
  }

  const saveAccountPrivileges = async (account: ComptePersonnel) => {
    const key = `privileges-${account.id}`
    startAction(key)

    try {
      await apiPut(
        `/api/admin/utilisateurs/${account.id}/privileges`,
        { privileges: account.privileges }
      )

      await loadComptes()
      window.dispatchEvent(new Event('bibu:profile-updated'))

      setSuccess(`Les privilèges de ${account.prenom} ${account.nom} ont été mis à jour.`)
    } catch (err) {
      setError((err as Error).message || 'Impossible de sauvegarder les privilèges.')
    } finally {
      finishAction()
    }
  }

  const toggleAccountActive = async (account: ComptePersonnel) => {
    const key = `account-${account.id}`
    startAction(key)

    try {
      await apiPatch(
        `/api/admin/utilisateurs/${account.id}/actif`,
        { actif: !account.actif }
      )

      await loadComptes()

      setSuccess(
        account.actif
          ? 'Le compte a été désactivé.'
          : 'Le compte a été réactivé.'
      )
    } catch (err) {
      setError((err as Error).message || 'Impossible de modifier ce compte.')
    } finally {
      finishAction()
    }
  }

  // ----------------------------------------------------------
  // PARAMETERS MANAGEMENT
  // ----------------------------------------------------------

  const handleSaveParam = async (code: string) => {
    const param = parametres.find(p => p.codeParametre === code)
    if (!param) return

    const key = `param-${code}`
    startAction(key)

    try {
      await apiPut<Parametre>(
        `/api/admin/parametres/${code}`,
        {
          ...param,
          valeurParametre: editValue,
        }
      )

      await loadParametres()
      setEditCode(null)
      setSuccess('Le paramètre a été mis à jour.')
    } catch (err) {
      setError((err as Error).message || 'Impossible de modifier ce paramètre.')
    } finally {
      finishAction()
    }
  }

  // ----------------------------------------------------------
  // CATEGORIES MANAGEMENT
  // ----------------------------------------------------------

  const handleAddCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    startAction('create-category')

    try {
      await apiPost<CategorieProfil>(
        '/api/admin/categories',
        {
          ...newCat,
          quotaEmprunt: Number(newCat.quotaEmprunt),
          dureeEmpruntJours: Number(newCat.dureeEmpruntJours),
        }
      )

      setNewCat({ ...EMPTY_CATEGORY })
      await loadCategories()

      setSuccess('La nouvelle catégorie a été créée.')
    } catch (err) {
      setError((err as Error).message || 'Impossible de créer cette catégorie.')
    } finally {
      finishAction()
    }
  }

  const handleToggleCategory = async (category: CategorieProfil) => {
    const key = `category-${category.id}`
    startAction(key)

    try {
      const nextStatus =
        category.statutCategorie === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'

      await apiPatch<CategorieProfil>(
        `/api/admin/categories/${category.id}`,
        {
          ...category,
          statutCategorie: nextStatus,
        }
      )

      await loadCategories()

      setSuccess(
        nextStatus === 'ACTIVE'
          ? 'La catégorie a été activée.'
          : 'La catégorie a été désactivée.'
      )
    } catch (err) {
      setError((err as Error).message || 'Impossible de modifier la catégorie.')
    } finally {
      finishAction()
    }
  }

  // ----------------------------------------------------------
  // TAB CONFIGURATION
  // ----------------------------------------------------------

  const tabInfo: Record<Tab, { label: string; description: string; count: number }> = {
    parametres: {
      label: 'Paramètres système',
      description: 'Configuration globale de la bibliothèque.',
      count: parametres.length,
    },
    categories: {
      label: 'Catégories de profils',
      description: 'Gestion des règles et quotas des adhérents.',
      count: categories.length,
    },
    comptes: {
      label: 'Comptes et rôles',
      description: 'Gestion du personnel et des autorisations.',
      count: comptes.length,
    },
  }

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6 pb-10">

      {/* =====================================================
          PAGE HEADER
      ===================================================== */}

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-on-neutral-soft">
            <span>Bibliothèque</span>
            <span>/</span>
            <span className="text-primary">Administration</span>
          </div>

          <h1 className="font-headline text-headline-xl text-primary">
            Administration
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-on-neutral-soft">
            Gérez la configuration de votre bibliothèque, les catégories
            d'adhésion et les accès du personnel depuis un espace centralisé.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-lg border border-outline bg-surface px-3 py-2 text-xs font-medium text-on-neutral-soft sm:self-center">
          <span className="h-2 w-2 rounded-full bg-success" />
          Espace d'administration
        </div>
      </header>

      {/* =====================================================
          OVERVIEW
      ===================================================== */}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

        {peutConfigurer && (
          <StatCard
            label="Paramètres système"
            value={parametres.length}
            detail="Éléments de configuration"
            symbol="⚙"
          />
        )}

        {peutConfigurer && (
          <StatCard
            label="Catégories"
            value={categories.length}
            detail={`${countActiveCategories} catégories actives`}
            symbol="▤"
          />
        )}

        {peutGererComptes && (
          <StatCard
            label="Personnel"
            value={comptes.length}
            detail={`${countActiveAccounts} comptes actifs`}
            symbol="♙"
          />
        )}

        {peutGererComptes && (
          <StatCard
            label="Comptes désactivés"
            value={comptes.length - countActiveAccounts}
            detail="Accès actuellement suspendus"
            symbol="◉"
          />
        )}
      </div>

      {/* =====================================================
          GLOBAL FEEDBACK
      ===================================================== */}

      {error && (
        <Feedback message={error} />
      )}

      {success && (
        <Feedback message={success} type="success" />
      )}

      {/* =====================================================
          NAVIGATION
      ===================================================== */}

      <div className="border-b border-outline">
        <nav
          className="flex gap-1 overflow-x-auto scrollbar-none"
          role="tablist"
          aria-label="Sections d'administration"
        >
          {availableTabs.map(tab => (
            <button
              key={tab}
              type="button"
              role="tab"
              id={`tab-${tab}`}
              aria-selected={activeTab === tab}
              aria-controls={`panel-${tab}`}
              onClick={() => {
                setActiveTab(tab)
                setError(null)
                setSuccess(null)
              }}
              className={`relative flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-semibold transition-colors ${
                activeTab === tab
                  ? 'text-primary'
                  : 'text-on-neutral-soft hover:text-on-surface'
              }`}
            >
              {tabInfo[tab].label}

              <span className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                activeTab === tab
                  ? 'bg-primary/10 text-primary'
                  : 'bg-surface-container-low text-on-neutral-soft'
              }`}>
                {tabInfo[tab].count}
              </span>

              {activeTab === tab && (
                <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* =====================================================
          LOADING
      ===================================================== */}

      {loading ? (
        <Panel>
          <div className="flex flex-col items-center justify-center py-20">
            <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-outline border-t-primary" />
            <p className="text-sm font-medium text-on-neutral-soft">
              Chargement des données...
            </p>
          </div>
        </Panel>
      ) : (

        <>

          {/* =================================================
              TAB 1 : SYSTEM SETTINGS
          ================================================= */}

          {activeTab === 'parametres' && peutConfigurer && (
            <div
              id="panel-parametres"
              role="tabpanel"
              aria-labelledby="tab-parametres"
              className="space-y-5"
            >
              <SectionHeading
                eyebrow="Configuration"
                title="Paramètres système"
                description="Configurez les règles générales et le comportement de la bibliothèque."
                action={
                  <span className="text-xs text-on-neutral-soft">
                    {parametres.length} paramètre(s)
                  </span>
                }
              />

              <Panel>
                <div className="flex items-center justify-between border-b border-outline px-5 py-4">
                  <div>
                    <h3 className="text-sm font-semibold text-primary">
                      Configuration globale
                    </h3>
                    <p className="mt-1 text-xs text-on-neutral-soft">
                      Valeurs appliquées au fonctionnement du système.
                    </p>
                  </div>
                  <span className="rounded-lg bg-surface-container-low px-2.5 py-1 text-[11px] font-medium text-on-neutral-soft">
                    Système
                  </span>
                </div>

                {parametres.length === 0 ? (
                  <EmptyState
                    title="Aucun paramètre disponible"
                    description="Les paramètres système apparaîtront ici lorsqu'ils seront chargés."
                  />
                ) : (
                  <div className="divide-y divide-outline">
                    {parametres.map(param => {
                      const editing = editCode === param.codeParametre
                      const isBoolean = param.typeParametre === 'BOOLEEN'

                      return (
                        <div
                          key={param.codeParametre}
                          className="flex flex-col justify-between gap-4 px-5 py-5 transition-colors hover:bg-surface-container-low/30 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold text-on-surface">
                                {param.nomParametre}
                              </p>

                              <span className="rounded-md bg-surface-container-low px-2 py-0.5 font-mono text-[10px] text-on-neutral-soft">
                                {param.typeParametre}
                              </span>
                            </div>

                            <p className="mt-1 text-xs leading-relaxed text-on-neutral-soft">
                              {param.description || 'Aucune description disponible.'}
                            </p>

                            <p className="mt-2 font-mono text-[10px] text-on-neutral-soft">
                              {param.codeParametre}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                            {editing ? (
                              <>
                                {isBoolean ? (
                                  <label className="flex h-10 items-center gap-2 rounded-lg border border-outline px-3 text-sm">
                                    <input
                                      type="checkbox"
                                      checked={editValue === 'true'}
                                      onChange={e =>
                                        setEditValue(e.target.checked ? 'true' : 'false')
                                      }
                                      className="h-4 w-4 accent-primary"
                                    />
                                    {editValue === 'true' ? 'Activé' : 'Désactivé'}
                                  </label>
                                ) : (
                                  <input
                                    autoFocus
                                    type={param.typeParametre === 'ENTIER' ? 'number' : 'text'}
                                    value={editValue}
                                    onChange={e => setEditValue(e.target.value)}
                                    className={`${INPUT} w-40`}
                                  />
                                )}

                                <button
                                  type="button"
                                  disabled={busy === `param-${param.codeParametre}`}
                                  onClick={() => handleSaveParam(param.codeParametre)}
                                  className={BUTTON_PRIMARY}
                                >
                                  {busy === `param-${param.codeParametre}` ? 'Enregistrement...' : 'Enregistrer'}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setEditCode(null)}
                                  className={BUTTON_SECONDARY}
                                >
                                  Annuler
                                </button>
                              </>
                            ) : (
                              <>
                                <span className={`max-w-52 truncate rounded-lg px-3 py-2 font-mono text-xs font-semibold ${
                                  isBoolean
                                    ? param.valeurParametre === 'true'
                                      ? 'bg-success-soft text-success'
                                      : 'bg-surface-container-high text-on-neutral-soft'
                                    : 'bg-surface-container-low text-primary'
                                }`}>
                                  {isBoolean
                                    ? param.valeurParametre === 'true' ? 'Activé' : 'Désactivé'
                                    : param.valeurParametre}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditCode(param.codeParametre)
                                    setEditValue(param.valeurParametre)
                                    setError(null)
                                  }}
                                  className={BUTTON_SECONDARY}
                                >
                                  Modifier
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </Panel>
            </div>
          )}

          {/* =================================================
              TAB 2 : CATEGORIES
          ================================================= */}

          {activeTab === 'categories' && peutConfigurer && (
            <div
              id="panel-categories"
              role="tabpanel"
              aria-labelledby="tab-categories"
              className="space-y-5"
            >
              <SectionHeading
                eyebrow="Gestion des adhésions"
                title="Catégories de profils"
                description="Définissez les catégories d'adhérents et les règles d'emprunt associées."
              />

              {/* CREATE CATEGORY */}

              <Panel>
                <div className="border-b border-outline px-5 py-4">
                  <h3 className="text-sm font-semibold text-primary">
                    Nouvelle catégorie
                  </h3>
                  <p className="mt-1 text-xs text-on-neutral-soft">
                    Définissez les informations et les limites d'emprunt.
                  </p>
                </div>

                <form onSubmit={handleAddCategory} className="space-y-5 p-5">

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field label="Nom de la catégorie" required>
                      <input
                        required
                        maxLength={100}
                        value={newCat.nomCategorie}
                        onChange={e => setNewCat({
                          ...newCat,
                          nomCategorie: e.target.value,
                        })}
                        placeholder="Ex. Étudiant, Enseignant..."
                        className={INPUT}
                      />
                    </Field>

                    <Field label="Description">
                      <input
                        value={newCat.description}
                        maxLength={255}
                        onChange={e => setNewCat({
                          ...newCat,
                          description: e.target.value,
                        })}
                        placeholder="Description de la catégorie"
                        className={INPUT}
                      />
                    </Field>

                    <Field
                      label="Quota d'emprunt"
                      hint="Nombre maximal d'ouvrages pouvant être empruntés simultanément."
                      required
                    >
                      <input
                        required
                        type="number"
                        min={1}
                        value={newCat.quotaEmprunt}
                        onChange={e => setNewCat({
                          ...newCat,
                          quotaEmprunt: Math.max(1, Number(e.target.value)),
                        })}
                        className={INPUT}
                      />
                    </Field>

                    <Field
                      label="Durée d'emprunt"
                      hint="Durée maximale d'un emprunt, exprimée en jours."
                      required
                    >
                      <input
                        required
                        type="number"
                        min={1}
                        value={newCat.dureeEmpruntJours}
                        onChange={e => setNewCat({
                          ...newCat,
                          dureeEmpruntJours: Math.max(1, Number(e.target.value)),
                        })}
                        className={INPUT}
                      />
                    </Field>

                    <Field label="Statut initial">
                      <select
                        value={newCat.statutCategorie}
                        onChange={e => setNewCat({
                          ...newCat,
                          statutCategorie: e.target.value as 'ACTIVE' | 'INACTIVE',
                        })}
                        className={INPUT}
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                      </select>
                    </Field>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline pt-4">
                    <p className="text-xs text-on-neutral-soft">
                      Les champs marqués d'un * sont obligatoires.
                    </p>

                    <button
                      type="submit"
                      disabled={busy === 'create-category' || !newCat.nomCategorie.trim()}
                      className={BUTTON_PRIMARY}
                    >
                      {busy === 'create-category' ? 'Création...' : '+ Créer la catégorie'}
                    </button>
                  </div>
                </form>
              </Panel>

              {/* CATEGORY LIST */}

              <div className="space-y-3">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-sm font-semibold text-primary">
                      Catégories enregistrées
                    </h3>
                    <p className="mt-1 text-xs text-on-neutral-soft">
                      {categories.length} catégorie(s), dont {countActiveCategories} active(s).
                    </p>
                  </div>

                  <input
                    type="search"
                    value={categorySearch}
                    onChange={e => setCategorySearch(e.target.value)}
                    placeholder="Rechercher une catégorie..."
                    className={`${INPUT} sm:w-64`}
                  />
                </div>

                <Panel>
                  {filteredCategories.length === 0 ? (
                    <EmptyState
                      title={categories.length === 0 ? 'Aucune catégorie' : 'Aucun résultat'}
                      description={
                        categories.length === 0
                          ? 'Créez votre première catégorie pour commencer.'
                          : 'Aucune catégorie ne correspond à votre recherche.'
                      }
                    />
                  ) : (
                    <div className="divide-y divide-outline">
                      {filteredCategories.map(category => (
                        <div
                          key={category.id}
                          className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-surface-container-low/30 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-sm font-semibold text-on-surface">
                                {category.nomCategorie}
                              </h4>
                              <StatusBadge active={category.statutCategorie === 'ACTIVE'} />
                            </div>

                            <p className="mt-1 text-xs text-on-neutral-soft">
                              {category.description || 'Aucune description'}
                            </p>

                            <div className="mt-3 flex flex-wrap gap-4 text-xs text-on-neutral-soft">
                              <span>
                                <strong className="text-primary">{category.quotaEmprunt}</strong> emprunts maximum
                              </span>
                              <span>
                                <strong className="text-primary">{category.dureeEmpruntJours}</strong> jours de durée
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={busy === `category-${category.id}`}
                            onClick={() => handleToggleCategory(category)}
                            className={category.statutCategorie === 'ACTIVE'
                              ? BUTTON_SECONDARY
                              : BUTTON_PRIMARY}
                          >
                            {busy === `category-${category.id}`
                              ? 'Modification...'
                              : category.statutCategorie === 'ACTIVE'
                                ? 'Désactiver'
                                : 'Activer'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </Panel>
              </div>
            </div>
          )}

          {/* =================================================
              TAB 3 : STAFF ACCOUNTS
          ================================================= */}

          {activeTab === 'comptes' && peutGererComptes && (
            <div
              id="panel-comptes"
              role="tabpanel"
              aria-labelledby="tab-comptes"
              className="space-y-5"
            >
              <SectionHeading
                eyebrow="Gestion des accès"
                title="Comptes et rôles"
                description="Créez les comptes du personnel et contrôlez précisément leurs autorisations."
              />

              {/* CREATE ACCOUNT */}

              <Panel>
                <div className="border-b border-outline px-5 py-4">
                  <h3 className="text-sm font-semibold text-primary">
                    Créer un compte de personnel
                  </h3>
                  <p className="mt-1 text-xs text-on-neutral-soft">
                    Renseignez les informations du membre et définissez son niveau d'accès.
                  </p>
                </div>

                <form onSubmit={handleCreateAccount} className="space-y-6 p-5">

                  {/* PERSONAL INFORMATION */}

                  <div>
                    <div className="mb-4 flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">
                        01
                      </span>
                      <h4 className="text-sm font-semibold text-on-surface">
                        Informations personnelles
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

                      <Field label="Prénom" required>
                        <input
                          required
                          maxLength={100}
                          value={newAccount.prenom}
                          onChange={e => setNewAccount({
                            ...newAccount,
                            prenom: e.target.value,
                          })}
                          placeholder="Prénom"
                          className={INPUT}
                        />
                      </Field>

                      <Field label="Nom" required>
                        <input
                          required
                          maxLength={100}
                          value={newAccount.nom}
                          onChange={e => setNewAccount({
                            ...newAccount,
                            nom: e.target.value,
                          })}
                          placeholder="Nom"
                          className={INPUT}
                        />
                      </Field>

                      <Field label="Adresse e-mail" required>
                        <input
                          required
                          type="email"
                          value={newAccount.email}
                          onChange={e => setNewAccount({
                            ...newAccount,
                            email: e.target.value,
                          })}
                          placeholder="nom@bibliotheque.ma"
                          className={INPUT}
                        />
                      </Field>
                    </div>
                  </div>

                  <div className="border-t border-outline" />

                  {/* LOGIN INFORMATION */}

                  <div>
                    <div className="mb-4 flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">
                        02
                      </span>
                      <h4 className="text-sm font-semibold text-on-surface">
                        Informations de connexion
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                      <Field label="Identifiant" required>
                        <input
                          required
                          maxLength={100}
                          autoComplete="username"
                          value={newAccount.identifiant}
                          onChange={e => setNewAccount({
                            ...newAccount,
                            identifiant: e.target.value,
                          })}
                          placeholder="Identifiant de connexion"
                          className={INPUT}
                        />
                      </Field>

                      <Field
                        label="Mot de passe initial"
                        required
                        hint="12 caractères minimum. Utilisez une majuscule, une minuscule, un chiffre et un caractère spécial."
                      >
                        <input
                          required
                          type="password"
                          autoComplete="new-password"
                          minLength={12}
                          maxLength={72}
                          value={newAccount.motDePasse}
                          onChange={e => setNewAccount({
                            ...newAccount,
                            motDePasse: e.target.value,
                          })}
                          placeholder="Mot de passe sécurisé"
                          className={INPUT}
                        />
                      </Field>
                    </div>
                  </div>

                  <div className="border-t border-outline" />

                  {/* ROLE */}

                  <div>
                    <div className="mb-4 flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">
                        03
                      </span>
                      <h4 className="text-sm font-semibold text-on-surface">
                        Rôle et autorisations
                      </h4>
                    </div>

                    <div className="mb-4 max-w-md">
                      <Field
                        label="Rôle du personnel"
                        required
                        hint="Le rôle détermine les privilèges proposés par défaut."
                      >
                        <select
                          value={newAccount.role}
                          onChange={e => {
                            const role = e.target.value as ComptePersonnel['role']

                            setNewAccount({
                              ...newAccount,
                              role,
                              privileges: role === 'ADMIN'
                                ? PRIVILEGES.map(item => item.code)
                                : [...PRIVILEGES_BIBLIOTHECAIRE],
                            })
                          }}
                          className={INPUT}
                        >
                          <option value="BIBLIOTHECAIRE">Bibliothécaire</option>
                          <option value="ADMIN">Administrateur</option>
                        </select>
                      </Field>
                    </div>

                    <div className="rounded-xl border border-outline bg-surface-container-low/30 p-4">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-primary">
                            Privilèges attribués
                          </p>
                          <p className="mt-1 text-xs text-on-neutral-soft">
                            Sélectionnez les espaces accessibles à ce compte.
                          </p>
                        </div>

                        <span className="rounded-md bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary">
                          {newAccount.privileges.length} / {PRIVILEGES.length}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {PRIVILEGES.map(privilege => {
                          const checked = newAccount.privileges.includes(privilege.code)
                          const disabled =
                            newAccount.role !== 'ADMIN' &&
                            privilege.code === 'GERER_COMPTES'

                          return (
                            <label
                              key={privilege.code}
                              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                                checked
                                  ? 'border-primary/30 bg-primary/5'
                                  : 'border-outline bg-surface hover:bg-surface-container-low'
                              } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
                            >
                              <input
                                type="checkbox"
                                disabled={disabled}
                                checked={checked}
                                onChange={e =>
                                  updateNewPrivilege(privilege.code, e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                              />

                              <span className="min-w-0">
                                <span className="block text-xs font-semibold text-on-surface">
                                  {privilege.label}
                                </span>
                                <span className="mt-0.5 block text-[11px] leading-relaxed text-on-neutral-soft">
                                  {privilege.description}
                                </span>
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* SUBMIT */}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline pt-4">
                    <p className="text-xs text-on-neutral-soft">
                      Vérifiez les informations avant de créer le compte.
                    </p>

                    <button
                      type="submit"
                      disabled={busy === 'create-account'}
                      className={BUTTON_PRIMARY}
                    >
                      {busy === 'create-account'
                        ? 'Création du compte...'
                        : 'Créer le compte'}
                    </button>
                  </div>
                </form>
              </Panel>

              {/* STAFF LIST */}

              <div className="space-y-3">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-sm font-semibold text-primary">
                      Personnel enregistré
                    </h3>
                    <p className="mt-1 text-xs text-on-neutral-soft">
                      Consultez les comptes et gérez leurs autorisations.
                    </p>
                  </div>

                  <input
                    type="search"
                    value={accountSearch}
                    onChange={e => setAccountSearch(e.target.value)}
                    placeholder="Nom, identifiant, email..."
                    className={`${INPUT} sm:w-72`}
                  />
                </div>

                <Panel>
                  {filteredAccounts.length === 0 ? (
                    <EmptyState
                      title={comptes.length === 0 ? 'Aucun compte personnel' : 'Aucun résultat'}
                      description={
                        comptes.length === 0
                          ? 'Les comptes créés apparaîtront ici.'
                          : 'Aucun compte ne correspond à votre recherche.'
                      }
                    />
                  ) : (
                    <div className="divide-y divide-outline">
                      {filteredAccounts.map(compte => (
                        <article
                          key={compte.id}
                          className="p-5 transition-colors hover:bg-surface-container-low/20"
                        >
                          {/* ACCOUNT HEADER */}

                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div className="flex min-w-0 items-start gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold uppercase text-primary">
                                {(compte.prenom?.[0] ?? '') + (compte.nom?.[0] ?? '')}
                              </div>

                              <div className="min-w-0">
                                <h4 className="text-sm font-semibold text-on-surface">
                                  {compte.prenom} {compte.nom}
                                </h4>

                                <p className="mt-0.5 break-all text-xs text-on-neutral-soft">
                                  {compte.email}
                                </p>

                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <span className="rounded-md bg-surface-container-low px-2 py-1 text-[10px] font-semibold text-primary">
                                    {compte.role === 'ADMIN' ? 'Administrateur' : 'Bibliothécaire'}
                                  </span>

                                  <span className="text-[11px] text-on-neutral-soft">
                                    @{compte.identifiant}
                                  </span>

                                  <StatusBadge active={compte.actif} />
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={busy === `account-${compte.id}`}
                              onClick={() => toggleAccountActive(compte)}
                              className={compte.actif
                                ? BUTTON_SECONDARY
                                : BUTTON_PRIMARY}
                            >
                              {busy === `account-${compte.id}`
                                ? 'Modification...'
                                : compte.actif
                                  ? 'Désactiver le compte'
                                  : 'Réactiver le compte'}
                            </button>
                          </div>

                          {/* ACCOUNT PRIVILEGES */}

                          <div className="mt-5 rounded-xl border border-outline bg-surface-container-low/20 p-4">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-xs font-semibold text-primary">
                                  Autorisations
                                </p>
                                <p className="mt-1 text-[11px] text-on-neutral-soft">
                                  Modifiez les espaces auxquels ce membre peut accéder.
                                </p>
                              </div>

                              <span className="rounded-md bg-surface-container-low px-2 py-1 text-[10px] font-semibold text-on-neutral-soft">
                                {compte.privileges.length} privilège(s)
                              </span>
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                              {PRIVILEGES.map(privilege => {
                                const checked = compte.privileges.includes(privilege.code)

                                const disabled =
                                  compte.role !== 'ADMIN' &&
                                  privilege.code === 'GERER_COMPTES'

                                return (
                                  <label
                                    key={privilege.code}
                                    className={`flex items-center gap-2 rounded-lg border border-outline bg-surface px-3 py-2.5 text-xs transition-colors ${
                                      disabled
                                        ? 'cursor-not-allowed opacity-50'
                                        : 'cursor-pointer hover:border-primary/40'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      disabled={disabled}
                                      checked={checked}
                                      onChange={e =>
                                        updateAccountPrivilege(
                                          compte.id,
                                          privilege.code,
                                          e.target.checked
                                        )
                                      }
                                      className="h-4 w-4 shrink-0 accent-primary"
                                    />

                                    <span className="text-on-surface">
                                      {privilege.label}
                                    </span>
                                  </label>
                                )
                              })}
                            </div>

                            <div className="mt-4 flex justify-end">
                              <button
                                type="button"
                                disabled={busy === `privileges-${compte.id}`}
                                onClick={() => saveAccountPrivileges(compte)}
                                className={BUTTON_PRIMARY}
                              >
                                {busy === `privileges-${compte.id}`
                                  ? 'Enregistrement...'
                                  : 'Enregistrer les privilèges'}
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </Panel>
              </div>
            </div>
          )}

        </>
      )}

      {/* =====================================================
          PAGE FOOTER
      ===================================================== */}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-outline pt-4">
        <p className="text-[11px] text-on-neutral-soft">
          Administration · Gestion de la bibliothèque universitaire
        </p>

        <p className="text-[11px] text-on-neutral-soft">
          Accès selon les privilèges attribués
        </p>
      </footer>

    </div>
  )
}
