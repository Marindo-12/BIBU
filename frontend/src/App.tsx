import { useState, useEffect, useCallback, createContext, useContext, type ReactNode } from 'react'
import { Routes, Route, Navigate, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ConnexionPage } from './pages/ConnexionPage'
import { ReinitialisationMotDePassePage } from './pages/ReinitialisationMotDePassePage'
import { TableauDeBordPage } from './pages/TableauDeBordPage'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { CataloguePage } from './pages/CataloguePage'
import { DetailOuvragePage } from './pages/DetailOuvragePage'
import { ExemplairesPage } from './pages/ExemplairesPage'
import { AuteursPage } from './pages/AuteursPage'
import { EmpruntsRetoursPage } from './pages/EmpruntsRetoursPage'
import { ReservationsPage } from './pages/ReservationsPage'
import { AdherentsPage } from './pages/AdherentsPage'
import { StatistiquesPage } from './pages/StatistiquesPage'
import { AdministrationPage } from './pages/AdministrationPage'
import { EspaceAdherentPage } from './pages/EspaceAdherentPage'
import { ProfilPage } from './pages/ProfilPage'
import { apiGet, apiGetCurrentUser, apiLogout, clearAccessToken } from './api'
import { setAppearance, useAppearance } from './components/Appearance'
import type { PageId, SessionUser, DashboardData, ProfilUtilisateur } from './types'

const PAGE_PATHS: Record<PageId, string> = {
  'tableau-de-bord': '/tableau-de-bord',
  catalogue: '/catalogue',
  'detail-ouvrage': '/detail-ouvrage',
  exemplaires: '/exemplaires',
  auteurs: '/auteurs',
  'emprunts-retours': '/emprunts-retours',
  reservations: '/reservations',
  adherents: '/adherents',
  statistiques: '/statistiques',
  administration: '/administration',
  'portail-adherent': '/portail-adherent',
  profil: '/profil',
  connexion: '/connexion',
}

interface ShellContextValue {
  user: SessionUser | null
  title: string
  reservationsCount: number
  overdueCount: number
  globalSearch: string
  setGlobalSearch: (value: string) => void
  onGlobalSearchSubmit: () => void
  loadDashboard: () => Promise<void>
  handleLogout: () => void
  handleNavigate: (page: PageId) => void
  handleOpenOuvrage: (id: number) => void
  handleEditOuvrage: (id: number) => void
  handleBackFromDetail: () => void
  handleBorrowCopy: () => void
  handleNavigateExemplaires: () => void
  handleNavigateReservations: () => void
  handleVoirOuvrages: (auteurNomComplet: string) => void
  handleLogin: (u: SessionUser) => void
}

const ShellContext = createContext<ShellContextValue | null>(null)

function useShell() {
  const ctx = useContext(ShellContext)
  if (!ctx) throw new Error('useShell must be used within ShellProvider')
  return ctx
}

function getPageTitle(page: PageId, translate: { dashboard: string; profile: string }): string {
  const titles: Record<PageId, string> = {
    'tableau-de-bord': translate.dashboard,
    catalogue: 'Catalogue',
    'detail-ouvrage': 'Détail ouvrage',
    exemplaires: 'Exemplaires',
    auteurs: 'Auteurs',
    'emprunts-retours': 'Emprunts & Retours',
    reservations: 'Réservations',
    adherents: 'Adhérents',
    statistiques: 'Statistiques',
    administration: 'Administration',
    'portail-adherent': 'Mon espace',
    profil: translate.profile,
    connexion: 'Connexion',
  }
  return titles[page] || 'Bibliothèque'
}

function ProtectedRoute({ children, allowedRoles }: { children: ReactNode; allowedRoles: SessionUser['role'][] }) {
  const { user } = useShell()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/connexion" state={{ from: location }} replace />
  }

  if (!allowedRoles.includes(user.role)) {
    const homePage = user.role === 'ADHERENT' ? '/portail-adherent' : '/tableau-de-bord'
    return <Navigate to={homePage} replace />
  }

  return <>{children}</>
}

function StaffLayout() {
  const { user, title, reservationsCount, overdueCount, globalSearch, setGlobalSearch, onGlobalSearchSubmit, handleLogout } = useShell()

  return (
    <Layout
      title={title}
      user={user!}
      onLogout={handleLogout}
      reservationsCount={reservationsCount}
      overdueCount={overdueCount}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      onGlobalSearchSubmit={onGlobalSearchSubmit}
    >
      <Outlet />
    </Layout>
  )
}

function AdherentLayout() {
  const { user, title, handleLogout } = useShell()

  return (
    <Layout
      title={title}
      user={user!}
      onLogout={handleLogout}
      reservationsCount={0}
      overdueCount={0}
      globalSearch=""
      onGlobalSearchChange={() => {}}
      onGlobalSearchSubmit={() => {}}
    >
      <Outlet />
    </Layout>
  )
}

function ShellProvider({ children }: { children: ReactNode }) {
  const { t } = useAppearance()
  const [user, setUser] = useState<SessionUser | null>(null)
  const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem('bibu_token')))
  const [reservationsCount, setReservationsCount] = useState(0)
  const [overdueCount, setOverdueCount] = useState(0)
  const [globalSearch, setGlobalSearch] = useState('')
  const location = useLocation()
  const navigate = useNavigate()

  const loadAppearance = useCallback(async () => {
    try {
      const profile = await apiGet<ProfilUtilisateur>('/api/profil')
      setAppearance({ mode: profile.theme, lang: profile.langue, palette: profile.palette })
    } catch (error) {
      // localStorage already applied the last saved appearance; keep it when offline.
      console.warn('Impossible de charger les préférences visuelles du profil :', error)
    }
  }, [])

  const loadDashboard = useCallback(async () => {
    try {
      const data = await apiGet<DashboardData>('/api/dashboard')
      setReservationsCount(data.kpis.reservationsActives)
      setOverdueCount(data.kpis.empruntsEnRetard)
    } catch (error) {
      console.error('Impossible de charger les indicateurs du tableau de bord :', error)
    }
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('bibu_token')) return
    apiGetCurrentUser()
      .then(currentUser => {
        setUser(currentUser)
        void loadAppearance()
      })
      .catch((error: Error) => {
        clearAccessToken()
        console.error('Impossible de restaurer la session :', error)
      })
      .finally(() => setAuthLoading(false))
  }, [loadAppearance])

  useEffect(() => {
    const refreshProfile = () => {
      apiGetCurrentUser().then(setUser).catch((error: Error) => console.error('Impossible de rafraîchir le profil :', error))
      void loadAppearance()
    }
    window.addEventListener('bibu:profile-updated', refreshProfile)
    return () => window.removeEventListener('bibu:profile-updated', refreshProfile)
  }, [loadAppearance])

  useEffect(() => {
    if (!user || user.role === 'ADHERENT' || !user.privileges.includes('VOIR_TABLEAU')) return
    let active = true
    apiGet<DashboardData>('/api/dashboard')
      .then((data) => {
        if (!active) return
        setReservationsCount(data.kpis.reservationsActives)
        setOverdueCount(data.kpis.empruntsEnRetard)
      })
      .catch((error) => console.error('Impossible de charger les indicateurs du tableau de bord :', error))
    return () => { active = false }
  }, [user])

  const handleLogin = useCallback((u: SessionUser) => {
    setUser(u)
    void loadAppearance()
    const from = (location.state as { from?: Location })?.from?.pathname
    if (u.role === 'ADHERENT') {
      navigate(from || '/portail-adherent', { replace: true })
    } else {
      navigate(from || '/tableau-de-bord', { replace: true })
    }
  }, [loadAppearance, location, navigate])

  const handleLogout = useCallback(() => {
    setUser(null)
    navigate('/connexion', { replace: true })
    apiLogout().catch((error: Error) => console.error('Erreur lors de la déconnexion :', error))
  }, [navigate])

  const handleNavigate = useCallback((page: PageId) => {
    navigate(PAGE_PATHS[page])
  }, [navigate])

  const handleOpenOuvrage = useCallback((id: number) => {
    navigate(`/detail-ouvrage/${id}`)
  }, [navigate])

  const handleEditOuvrage = useCallback((id: number) => {
    navigate(`/detail-ouvrage/${id}`, { state: { startInEdit: true } })
  }, [navigate])

  const handleBackFromDetail = useCallback(() => {
    navigate('/catalogue')
  }, [navigate])

  const handleBorrowCopy = useCallback(() => {
    navigate('/emprunts-retours')
  }, [navigate])

  const handleNavigateExemplaires = useCallback(() => {
    navigate('/exemplaires')
  }, [navigate])

  const handleNavigateReservations = useCallback(() => {
    navigate('/reservations')
  }, [navigate])

  const handleVoirOuvrages = useCallback((auteurNomComplet: string) => {
    setGlobalSearch(auteurNomComplet)
    navigate('/catalogue')
  }, [navigate, setGlobalSearch])

  const onGlobalSearchSubmit = useCallback(() => {
    navigate('/catalogue')
  }, [navigate])

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Vérification de la session…</div>
  }

  const title = user
    ? user.role === 'ADMIN' && location.pathname === '/tableau-de-bord'
      ? t.dashboardPage.admin
      : getPageTitle((location.pathname.slice(1) || 'tableau-de-bord') as PageId, t)
    : 'Connexion'

  const contextValue: ShellContextValue = {
    user,
    title,
    reservationsCount,
    overdueCount,
    globalSearch,
    setGlobalSearch,
    onGlobalSearchSubmit,
    loadDashboard,
    handleLogout,
    handleNavigate,
    handleOpenOuvrage,
    handleEditOuvrage,
    handleBackFromDetail,
    handleBorrowCopy,
    handleNavigateExemplaires,
    handleNavigateReservations,
    handleVoirOuvrages,
    handleLogin,
  }

  return (
    <ShellContext.Provider value={contextValue}>
      {children}
    </ShellContext.Provider>
  )
}

function PublicRoutes() {
  const { handleLogin } = useShell()

  return (
    <Routes>
      <Route path="/connexion" element={<ConnexionPage onLogin={handleLogin} />} />
      <Route path="/mot-de-passe-oublie" element={<ReinitialisationMotDePassePage />} />
      <Route path="/reinitialiser-mot-de-passe" element={<ReinitialisationMotDePassePage />} />
      <Route path="*" element={<Navigate to="/connexion" replace />} />
    </Routes>
  )
}

function StaffRoutes() {
  const { user, handleNavigate, handleOpenOuvrage, handleEditOuvrage, handleVoirOuvrages, loadDashboard } = useShell()
  const privileges = user!.privileges
  const has = (privilege: SessionUser['privileges'][number]) => privileges.includes(privilege)
  const fallback = has('VOIR_TABLEAU') ? '/tableau-de-bord'
    : has('GERER_CATALOGUE') ? '/catalogue'
      : has('GERER_ADHERENTS') ? '/adherents' : '/profil'

  return (
    <ProtectedRoute allowedRoles={['ADMIN', 'BIBLIOTHECAIRE']}>
      <Routes>
        <Route element={<StaffLayout />}>
          <Route path="/tableau-de-bord" element={has('VOIR_TABLEAU') ? (user!.role === 'ADMIN' && has('VOIR_STATISTIQUES')
            ? <AdminDashboardPage onNavigate={handleNavigate} />
            : <TableauDeBordPage onNavigate={handleNavigate} />) : <Navigate to={fallback} replace />} />
          <Route path="/catalogue" element={has('GERER_CATALOGUE') ? <CataloguePage role={user!.role} onOpenOuvrage={handleOpenOuvrage} onEditOuvrage={handleEditOuvrage} /> : <Navigate to={fallback} replace />} />
          <Route path="/detail-ouvrage/:id" element={has('GERER_CATALOGUE') ? <DetailOuvragePageRoute canLoadAdherents={has('GERER_ADHERENTS') || has('GERER_CIRCULATION')} /> : <Navigate to={fallback} replace />} />
          <Route path="/exemplaires" element={has('GERER_CATALOGUE') ? <ExemplairesPage /> : <Navigate to={fallback} replace />} />
          <Route path="/auteurs" element={has('GERER_CATALOGUE') ? <AuteursPage role={user!.role} onVoirOuvrages={handleVoirOuvrages} /> : <Navigate to={fallback} replace />} />
          <Route path="/emprunts-retours" element={has('GERER_CIRCULATION') ? <EmpruntsRetoursPage onRefreshShell={loadDashboard} /> : <Navigate to={fallback} replace />} />
          <Route path="/reservations" element={has('GERER_CIRCULATION') ? <ReservationsPage onRefreshShell={loadDashboard} /> : <Navigate to={fallback} replace />} />
          <Route path="/adherents" element={has('GERER_ADHERENTS') ? <AdherentsPage onRefreshShell={loadDashboard} /> : <Navigate to={fallback} replace />} />
          <Route path="/statistiques" element={has('VOIR_STATISTIQUES') ? <StatistiquesPage /> : <Navigate to={fallback} replace />} />
          <Route path="/administration" element={has('GERER_CONFIGURATION') || has('GERER_COMPTES') ? <AdministrationPage privileges={privileges} /> : <Navigate to={fallback} replace />} />
          <Route path="/profil" element={<ProfilPage role={user!.role} />} />
        </Route>
        <Route path="*" element={<Navigate to={fallback} replace />} />
      </Routes>
    </ProtectedRoute>
  )
}

function AdherentRoutes() {
  const { user, handleOpenOuvrage, handleVoirOuvrages } = useShell()

  return (
    <ProtectedRoute allowedRoles={['ADHERENT']}>
      <Routes>
        <Route element={<AdherentLayout />}>
          <Route path="/catalogue" element={<CataloguePage role={user!.role} onOpenOuvrage={handleOpenOuvrage} />} />
          <Route path="/detail-ouvrage/:id" element={<DetailOuvragePageRoute />} />
          <Route path="/auteurs" element={<AuteursPage role={user!.role} onVoirOuvrages={handleVoirOuvrages} />} />
          <Route path="/portail-adherent" element={<EspaceAdherentPage />} />
          <Route path="/profil" element={<ProfilPage role={user!.role} />} />
        </Route>
        <Route path="*" element={<Navigate to="/portail-adherent" replace />} />
      </Routes>
    </ProtectedRoute>
  )
}

function DetailOuvragePageRoute({ canLoadAdherents = true }: { canLoadAdherents?: boolean }) {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const { handleBackFromDetail, handleBorrowCopy, handleNavigateExemplaires, handleNavigateReservations, loadDashboard, user } = useShell()

  return (
    <DetailOuvragePage
      ouvrageId={parseInt(id || '0', 10)}
      onBack={handleBackFromDetail}
      onBorrowCopy={handleBorrowCopy}
      onNavigateExemplaires={handleNavigateExemplaires}
      onNavigateReservations={handleNavigateReservations}
      onRefreshShell={loadDashboard}
      role={user!.role}
      canLoadAdherents={canLoadAdherents}
      startInEdit={
        user!.role !== 'ADHERENT'
        && Boolean((location.state as { startInEdit?: boolean } | null)?.startInEdit)
      }
    />
  )
}

function RoutesWrapper() {
  const { user } = useShell()

  if (!user) {
    return <PublicRoutes />
  }

  if (user.role === 'ADHERENT') {
    return <AdherentRoutes />
  }

  return <StaffRoutes />
}

export default function App() {
  return (
    <ShellProvider>
      <RoutesWrapper />
    </ShellProvider>
  )
}
