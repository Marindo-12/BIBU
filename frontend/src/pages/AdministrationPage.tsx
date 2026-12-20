import { useState, useEffect } from 'react'
import { apiGet, apiPost, apiPut, apiPatch } from '../api'
import type { Parametre, CategorieProfil, ComptePersonnel, PrivilegeCode } from '../types'

const PRIVILEGES: Array<{ code: PrivilegeCode; label: string }> = [
  { code: 'VOIR_TABLEAU', label: 'Tableau de bord' },
  { code: 'GERER_CATALOGUE', label: 'Catalogue, exemplaires et auteurs' },
  { code: 'GERER_CIRCULATION', label: 'Emprunts et réservations' },
  { code: 'GERER_ADHERENTS', label: 'Gestion des adhérents' },
  { code: 'VOIR_STATISTIQUES', label: 'Statistiques' },
  { code: 'GERER_CONFIGURATION', label: 'Paramètres et catégories' },
  { code: 'GERER_COMPTES', label: 'Comptes et privilèges' },
]
const PRIVILEGES_BIBLIOTHECAIRE: PrivilegeCode[] = ['VOIR_TABLEAU', 'GERER_CATALOGUE', 'GERER_CIRCULATION', 'GERER_ADHERENTS', 'VOIR_STATISTIQUES']

export function AdministrationPage({ privileges }: { privileges: PrivilegeCode[] }) {
  const peutConfigurer = privileges.includes('GERER_CONFIGURATION')
  const peutGererComptes = privileges.includes('GERER_COMPTES')
  const [activeTab, setActiveTab] = useState<'parametres' | 'categories' | 'comptes'>(() => peutConfigurer ? 'parametres' : 'comptes')
  const [parametres, setParametres] = useState<Parametre[]>([])
  const [categories, setCategories] = useState<CategorieProfil[]>([])
  const [comptes, setComptes] = useState<ComptePersonnel[]>([])
  const [editCode, setEditCode] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [accountError, setAccountError] = useState<string | null>(null)
  const [newAccount, setNewAccount] = useState({
    identifiant: '',
    motDePasse: '',
    nom: '',
    prenom: '',
    email: '',
    role: 'BIBLIOTHECAIRE' as ComptePersonnel['role'],
    privileges: PRIVILEGES_BIBLIOTHECAIRE,
  })

  // Load data
  const loadParametres = async () => {
    const data = await apiGet<Parametre[]>('/api/admin/parametres')
    if (data) setParametres(data)
  }
  const loadCategories = async () => {
    const data = await apiGet<CategorieProfil[]>('/api/admin/categories')
    if (data) setCategories(data)
  }
  const loadComptes = async () => {
    const data = await apiGet<ComptePersonnel[]>('/api/admin/utilisateurs')
    setComptes(data)
  }

  useEffect(() => {
    if (peutConfigurer) {
      loadParametres()
      loadCategories()
    }
    if (peutGererComptes) loadComptes()
  }, [peutConfigurer, peutGererComptes])

  useEffect(() => {
    if (activeTab === 'comptes' && !peutGererComptes) setActiveTab(peutConfigurer ? 'parametres' : 'categories')
    else if (activeTab !== 'comptes' && !peutConfigurer && peutGererComptes) setActiveTab('comptes')
  }, [activeTab, peutConfigurer, peutGererComptes])

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    setAccountError(null)
    try {
      await apiPost<ComptePersonnel>('/api/admin/utilisateurs', newAccount)
      setNewAccount({ identifiant: '', motDePasse: '', nom: '', prenom: '', email: '', role: 'BIBLIOTHECAIRE', privileges: PRIVILEGES_BIBLIOTHECAIRE })
      await loadComptes()
    } catch (error) {
      setAccountError((error as Error).message)
    }
  }

  const updateNewPrivilege = (privilege: PrivilegeCode, enabled: boolean) => setNewAccount(current => ({
    ...current,
    privileges: enabled ? [...new Set([...current.privileges, privilege])] : current.privileges.filter(item => item !== privilege),
  }))

  const updateAccountPrivilege = (accountId: number, privilege: PrivilegeCode, enabled: boolean) => setComptes(current => current.map(account => account.id !== accountId ? account : {
    ...account,
    privileges: enabled ? [...new Set([...account.privileges, privilege])] : account.privileges.filter(item => item !== privilege),
  }))

  const saveAccountPrivileges = async (account: ComptePersonnel) => {
    setAccountError(null)
    try {
      await apiPut(`/api/admin/utilisateurs/${account.id}/privileges`, { privileges: account.privileges })
      await loadComptes()
      window.dispatchEvent(new Event('bibu:profile-updated'))
    } catch (error) { setAccountError((error as Error).message) }
  }

  const toggleAccountActive = async (account: ComptePersonnel) => {
    setAccountError(null)
    try {
      await apiPatch(`/api/admin/utilisateurs/${account.id}/actif`, { actif: !account.actif })
      await loadComptes()
    } catch (error) { setAccountError((error as Error).message) }
  }

  // Save parameter
  const handleSaveParam = async (code: string) => {
    const param = parametres.find((p) => p.codeParametre === code)
    if (!param) return
    await apiPut<Parametre>(`/api/admin/parametres/${code}`, { ...param, valeurParametre: editValue })
    setEditCode(null)
    loadParametres()
  }

  // Toggle category active
  const handleToggleCat = async (cat: CategorieProfil) => {
    const nextStatut = cat.statutCategorie === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    await apiPatch<CategorieProfil>(`/api/admin/categories/${cat.id}`, { ...cat, statutCategorie: nextStatut })
    loadCategories()
  }

  // Add category
  const [newCat, setNewCat] = useState({
    nomCategorie: '',
    description: '',
    quotaEmprunt: 5,
    dureeEmpruntJours: 14,
    statutCategorie: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  })
  const handleAddCat = async () => {
    await apiPost<CategorieProfil>('/api/admin/categories', newCat)
    setNewCat({
      nomCategorie: '',
      description: '',
      quotaEmprunt: 5,
      dureeEmpruntJours: 14,
      statutCategorie: 'ACTIVE',
    })
    loadCategories()
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <h1 className="font-headline text-headline-xl text-primary">Administration</h1>
        </div>
      </div>

      <div className="flex flex-wrap gap-gutter-sm" role="tablist">
        {peutConfigurer && <button
          role="tab"
          aria-selected={activeTab === 'parametres'}
          onClick={() => setActiveTab('parametres')}
          className={`px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-md ${activeTab === 'parametres' ? 'bg-primary text-on-primary' : 'bg-surface-container-low hover:bg-surface-container'}`}
        >
          Paramètres système
        </button>}
        {peutConfigurer && <button
          role="tab"
          aria-selected={activeTab === 'categories'}
          onClick={() => setActiveTab('categories')}
          className={`px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-md ${activeTab === 'categories' ? 'bg-primary text-on-primary' : 'bg-surface-container-low hover:bg-surface-container'}`}
        >
          Catégories de profils
        </button>}
        {peutGererComptes && <button
          role="tab"
          aria-selected={activeTab === 'comptes'}
          onClick={() => setActiveTab('comptes')}
          className={`px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-md ${activeTab === 'comptes' ? 'bg-primary text-on-primary' : 'bg-surface-container-low hover:bg-surface-container'}`}
        >
          Comptes &amp; rôles
        </button>}
      </div>

      {activeTab === 'parametres' && peutConfigurer && (
        <section className="bg-surface border border-outline rounded-md overflow-hidden shadow-sm">
          <header className="px-gutter-lg py-gutter-md border-b border-outline flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-primary">Configuration globale</h2>
          </header>
          <div className="divide-y divide-outline">
            {parametres.map((p) => (
              <div key={p.codeParametre} className="px-gutter-lg py-gutter-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
                <div className="flex-1">
                  <p className="font-body text-body-md text-primary">{p.nomParametre}</p>
                  <p className="font-label text-label-sm text-on-neutral-soft">{p.description}</p>
                  <p className="font-mono text-body-xs text-on-neutral-soft">Code: {p.codeParametre} • Type: {p.typeParametre}</p>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  {editCode === p.codeParametre ? (
                    <>
                      <input
                        type={p.typeParametre === 'ENTIER' ? 'number' : p.typeParametre === 'BOOLEEN' ? 'checkbox' : 'text'}
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.type === 'checkbox' ? (e.target.checked ? 'true' : 'false') : e.target.value)}
                        className="w-48 px-gutter-sm py-gutter-xs rounded-DEFAULT border border-outline bg-background font-body text-body-md"
                      />
                      <button
                        onClick={() => handleSaveParam(p.codeParametre)}
                        className="px-gutter-sm py-gutter-xs rounded-DEFAULT bg-primary text-on-primary font-label text-label-sm"
                      >
                        Valider
                      </button>
                      <button
                        onClick={() => setEditCode(null)}
                        className="px-gutter-sm py-gutter-xs rounded-DEFAULT border border-outline bg-surface font-label text-label-sm"
                      >
                        Annuler
                      </button>
                    </>
                  ) : (
                    <>
                      <span className={`px-gutter-sm py-gutter-xs rounded-DEFAULT font-mono text-body-sm ${
                        p.typeParametre === 'BOOLEEN'
                          ? p.valeurParametre === 'true'
                            ? 'bg-success-soft text-success'
                            : 'bg-on-neutral-soft text-on-neutral-soft'
                          : 'bg-surface-container-low'
                      }`}>
                        {p.typeParametre === 'BOOLEEN' ? (p.valeurParametre === 'true' ? 'Activé' : 'Désactivé') : p.valeurParametre}
                      </span>
                      <button
                        onClick={() => {
                          setEditCode(p.codeParametre)
                          setEditValue(p.valeurParametre)
                        }}
                        className="px-gutter-sm py-gutter-xs rounded-DEFAULT border border-outline bg-surface font-label text-label-sm"
                      >
                        Modifier
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'categories' && peutConfigurer && (
        <>
          <section className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm mb-gutter-lg">
            <h2 className="font-headline text-headline-sm text-primary mb-gutter-md">Ajouter une catégorie</h2>
            <form className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md" onSubmit={(e) => { e.preventDefault(); handleAddCat() }}>
              <div className="lg:col-span-2">
                <label className="font-label text-label-sm text-on-neutral-soft">Nom *</label>
                <input
                  type="text"
                  value={newCat.nomCategorie}
                  onChange={(e) => setNewCat({ ...newCat, nomCategorie: e.target.value })}
                  className="w-full mt-gutter-xs px-gutter-sm py-gutter-sm rounded-DEFAULT border border-outline bg-background font-body text-body-md"
                  required
                />
              </div>
              <div>
                <label className="font-label text-label-sm text-on-neutral-soft">Description</label>
                <input
                  type="text"
                  value={newCat.description}
                  onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                  className="w-full mt-gutter-xs px-gutter-sm py-gutter-sm rounded-DEFAULT border border-outline bg-background font-body text-body-md"
                />
              </div>
              <div>
                <label className="font-label text-label-sm text-on-neutral-soft">Quota max</label>
                <input
                  type="number"
                  value={newCat.quotaEmprunt}
                  onChange={(e) => setNewCat({ ...newCat, quotaEmprunt: parseInt(e.target.value) })}
                  className="w-full mt-gutter-xs px-gutter-sm py-gutter-sm rounded-DEFAULT border border-outline bg-background font-body text-body-md"
                  min="1"
                />
              </div>
              <div>
                <label className="font-label text-label-sm text-on-neutral-soft">Durée max (jours)</label>
                <input
                  type="number"
                  value={newCat.dureeEmpruntJours}
                  onChange={(e) => setNewCat({ ...newCat, dureeEmpruntJours: parseInt(e.target.value) })}
                  className="w-full mt-gutter-xs px-gutter-sm py-gutter-sm rounded-DEFAULT border border-outline bg-background font-body text-body-md"
                  min="1"
                />
              </div>
              <div>
                <label className="font-label text-label-sm text-on-neutral-soft">Statut</label>
                <select
                  value={newCat.statutCategorie}
                  onChange={(e) => setNewCat({ ...newCat, statutCategorie: e.target.value as 'ACTIVE' | 'INACTIVE' })}
                  className="w-full mt-gutter-xs px-gutter-sm py-gutter-sm rounded-DEFAULT border border-outline bg-background font-body text-body-md"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
              <div className="flex items-end">
                <button type="submit" className="w-full px-gutter-md py-gutter-sm rounded-DEFAULT bg-primary text-on-primary font-label text-label-md">
                  Créer
                </button>
              </div>
            </form>
          </section>

          <section className="bg-surface border border-outline rounded-md overflow-hidden shadow-sm">
            <header className="px-gutter-lg py-gutter-md border-b border-outline">
              <h2 className="font-headline text-headline-sm text-primary">Liste des catégories</h2>
            </header>
            <div className="divide-y divide-outline">
              {categories.map((c) => (
                <div key={c.id} className="px-gutter-lg py-gutter-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
                  <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-gutter-md">
                    <span className="font-body text-body-md text-primary">{c.nomCategorie}</span>
                    <span className="font-label text-label-sm text-on-neutral-soft">{c.description}</span>
                    <span className="font-label text-label-sm text-on-neutral-soft">Quota: {c.quotaEmprunt}</span>
                    <span className="font-label text-label-sm text-on-neutral-soft">Durée: {c.dureeEmpruntJours} j</span>
                    <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-xs ${c.statutCategorie === 'ACTIVE' ? 'bg-success-soft text-success' : 'bg-on-neutral-soft text-on-neutral-soft'}`}>
                      {c.statutCategorie}
                    </span>
                  </div>
                  <button
                    onClick={() => handleToggleCat(c)}
                    className={`px-gutter-sm py-gutter-xs rounded-DEFAULT font-label text-label-sm ${c.statutCategorie === 'ACTIVE' ? 'border border-outline bg-surface' : 'bg-primary text-on-primary'}`}
                  >
                    {c.statutCategorie === 'ACTIVE' ? 'Désactiver' : 'Activer'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {activeTab === 'comptes' && peutGererComptes && (
        <>
          <section className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm">
            <h2 className="font-headline text-headline-sm text-primary mb-gutter-md">Créer un compte de personnel</h2>
            <p className="font-body text-body-md text-on-neutral-soft mb-gutter-md">
              Les autorisations sont attribuées séparément pour chaque espace de travail.
            </p>
            {accountError && <p role="alert" className="mb-gutter-md text-danger">{accountError}</p>}
            <form className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md" onSubmit={handleCreateAccount}>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm">Identifiant *</span>
                <input required value={newAccount.identifiant} onChange={(e) => setNewAccount({ ...newAccount, identifiant: e.target.value })} className="h-10 px-gutter-sm rounded-DEFAULT border border-outline" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm">Mot de passe initial *</span>
                <input required type="password" autoComplete="new-password" minLength={12} maxLength={72} value={newAccount.motDePasse} onChange={(e) => setNewAccount({ ...newAccount, motDePasse: e.target.value })} className="h-10 px-gutter-sm rounded-DEFAULT border border-outline" />
                <span className="text-xs text-on-neutral-soft">12 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial.</span>
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm">Rôle *</span>
                <select value={newAccount.role} onChange={(e) => {
                  const role = e.target.value as ComptePersonnel['role']
                  setNewAccount({ ...newAccount, role, privileges: role === 'ADMIN' ? PRIVILEGES.map(item => item.code) : PRIVILEGES_BIBLIOTHECAIRE })
                }} className="h-10 px-gutter-sm rounded-DEFAULT border border-outline bg-surface">
                  <option value="BIBLIOTHECAIRE">Bibliothécaire</option>
                  <option value="ADMIN">Administrateur</option>
                </select>
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm">Nom *</span>
                <input required value={newAccount.nom} onChange={(e) => setNewAccount({ ...newAccount, nom: e.target.value })} className="h-10 px-gutter-sm rounded-DEFAULT border border-outline" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm">Prénom *</span>
                <input required value={newAccount.prenom} onChange={(e) => setNewAccount({ ...newAccount, prenom: e.target.value })} className="h-10 px-gutter-sm rounded-DEFAULT border border-outline" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm">Email *</span>
                <input required type="email" value={newAccount.email} onChange={(e) => setNewAccount({ ...newAccount, email: e.target.value })} className="h-10 px-gutter-sm rounded-DEFAULT border border-outline" />
              </label>
              <fieldset className="sm:col-span-2 lg:col-span-3 rounded-DEFAULT border border-outline p-gutter-md">
                <legend className="px-1 font-label text-label-sm font-semibold">Privilèges attribués</legend>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {PRIVILEGES.map(privilege => <label key={privilege.code} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" disabled={newAccount.role !== 'ADMIN' && privilege.code === 'GERER_COMPTES'} checked={newAccount.privileges.includes(privilege.code)} onChange={event => updateNewPrivilege(privilege.code, event.target.checked)} className="accent-primary" />
                    {privilege.label}
                  </label>)}
                </div>
              </fieldset>
              <button type="submit" className="sm:col-span-2 lg:col-span-3 justify-self-start px-gutter-md h-10 rounded-md bg-primary text-on-primary font-label">
                Créer le compte
              </button>
            </form>
          </section>

          <section className="bg-surface border border-outline rounded-md overflow-hidden shadow-sm">
            <header className="px-gutter-lg py-gutter-md border-b border-outline">
              <h2 className="font-headline text-headline-sm text-primary">Comptes de personnel</h2>
            </header>
            {comptes.length === 0 ? (
              <p className="p-gutter-lg text-on-neutral-soft">Aucun compte de personnel.</p>
            ) : (
              <ul className="divide-y divide-outline">
                {comptes.map((compte) => (
                  <li key={compte.id} className="px-gutter-lg py-gutter-md">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="font-semibold">{compte.prenom} {compte.nom} · {compte.identifiant} <span className="font-normal text-on-neutral-soft">({compte.role})</span></span>
                      <button onClick={() => toggleAccountActive(compte)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${compte.actif ? 'bg-emerald-50 text-emerald-800' : 'bg-danger-soft text-on-danger-soft'}`}>
                        {compte.actif ? 'Compte actif · désactiver' : 'Compte désactivé · activer'}
                      </button>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {PRIVILEGES.map(privilege => <label key={privilege.code} className="flex items-center gap-2 text-sm text-on-surface-variant">
                        <input type="checkbox" disabled={compte.role !== 'ADMIN' && privilege.code === 'GERER_COMPTES'} checked={compte.privileges.includes(privilege.code)} onChange={event => updateAccountPrivilege(compte.id, privilege.code, event.target.checked)} className="accent-primary" />
                        {privilege.label}
                      </label>)}
                    </div>
                    <button onClick={() => saveAccountPrivileges(compte)} className="mt-3 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white">Enregistrer les privilèges</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  )
}
