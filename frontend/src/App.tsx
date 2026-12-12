import { useState, useEffect, useCallback } from 'react'
import { Layout } from './components/Layout'
import { ConnexionPage } from './pages/ConnexionPage'
import { TableauDeBordPage } from './pages/TableauDeBordPage'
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
import { apiGet, apiGetCurrentUser, apiLogout, clearAccessToken } from './api'
import type { PageId, SessionUser, DashboardData } from './types'

const PERMITTED_PAGES: Record<SessionUser['role'], PageId[]> = {
  ADMIN: ['tableau-de-bord', 'catalogue', 'detail-ouvrage', 'exemplaires', 'auteurs', 'emprunts-retours', 'reservations', 'adherents', 'statistiques', 'administration'],
  BIBLIOTHECAIRE: ['tableau-de-bord', 'catalogue', 'detail-ouvrage', 'exemplaires', 'auteurs', 'emprunts-retours', 'reservations', 'adherents', 'statistiques'],
  ADHERENT: ['catalogue', 'detail-ouvrage', 'auteurs', 'portail-adherent'],
}

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState<PageId>('tableau-de-bord')
  const [detailOuvrageId, setDetailOuvrageId] = useState<number | null>(null)
  const [globalSearch, setGlobalSearch] = useState('')
  const [reservationsCount, setReservationsCount] = useState(0)
  const [overdueCount, setOverdueCount] = useState(0)

  useEffect(() => {
    if (!localStorage.getItem('bibu_token')) {
      setAuthLoading(false)
      return
    }
    apiGetCurrentUser()
      .then(setUser)
      .catch((error: Error) => {
        clearAccessToken()
        console.error('Impossible de restaurer la session :', error)
      })
      .finally(() => setAuthLoading(false))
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
    if (user && user.role !== 'ADHERENT') loadDashboard()
  }, [loadDashboard, user])

  const handleLogin = (u: SessionUser) => {
    setUser(u)
    if (u.role === 'ADHERENT') {
      setCurrentPage('portail-adherent')
    } else {
      setCurrentPage('tableau-de-bord')
    }
  }

  const handleLogout = useCallback(() => {
    setUser(null)
    setCurrentPage('tableau-de-bord')
    apiLogout().catch((error: Error) => console.error('Erreur lors de la déconnexion :', error))
  }, [])

  const handleNavigate = useCallback((page: PageId, ouvrageId?: number) => {
    if (page === 'connexion') {
      handleLogout()
      return
    }
    if (!user || !PERMITTED_PAGES[user.role].includes(page)) return
    if (ouvrageId) setDetailOuvrageId(ouvrageId)
    setCurrentPage(page)
  }, [user, handleLogout])

  const handleRefreshShell = useCallback(() => {
    loadDashboard()
  }, [loadDashboard])

  const handleOpenOuvrage = useCallback((id: number) => {
    setDetailOuvrageId(id)
    setCurrentPage('detail-ouvrage')
  }, [])

  const handleBackFromDetail = useCallback(() => {
    setDetailOuvrageId(null)
    setCurrentPage('catalogue')
  }, [])

  const handleBorrowCopy = useCallback(() => {
    setCurrentPage('emprunts-retours')
  }, [])

  const handleNavigateExemplaires = useCallback(() => {
    setCurrentPage('exemplaires')
  }, [])

  const handleNavigateReservations = useCallback(() => {
    setCurrentPage('reservations')
  }, [])

  const handleVoirOuvrages = useCallback((auteurNomComplet: string) => {
    setGlobalSearch(auteurNomComplet)
    setCurrentPage('catalogue')
  }, [])

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Vérification de la session…</div>
  }

  if (!user) {
    return <ConnexionPage onLogin={handleLogin} />
  }

  const homePage: PageId = user.role === 'ADHERENT' ? 'portail-adherent' : 'tableau-de-bord'
  const effectivePage = PERMITTED_PAGES[user.role].includes(currentPage) ? currentPage : homePage

  const title = getPageTitle(effectivePage)

  return (
    <Layout
      title={title}
      activePage={effectivePage}
      onNavigate={handleNavigate}
      user={user}
      onLogout={handleLogout}
      reservationsCount={reservationsCount}
      overdueCount={overdueCount}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      onGlobalSearchSubmit={() => {}}
    >
      {renderPage(effectivePage, {
        onNavigate: handleNavigate,
        onRefreshShell: handleRefreshShell,
        onOpenOuvrage: handleOpenOuvrage,
        onBackFromDetail: handleBackFromDetail,
        onBorrowCopy: handleBorrowCopy,
        onNavigateExemplaires: handleNavigateExemplaires,
        onNavigateReservations: handleNavigateReservations,
        onVoirOuvrages: handleVoirOuvrages,
        detailOuvrageId,
        role: user.role,
      })}
    </Layout>
  )
}

function getPageTitle(page: PageId): string {
  const titles: Record<PageId, string> = {
    'tableau-de-bord': 'Tableau de bord',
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
    connexion: 'Connexion',
  }
  return titles[page] || 'Bibliothèque'
}

interface PageRenderProps {
  onNavigate: (page: PageId, ouvrageId?: number) => void
  onRefreshShell: () => void
  onOpenOuvrage: (id: number) => void
  onBackFromDetail: () => void
  onBorrowCopy: (codeBarres: string) => void
  onNavigateExemplaires: () => void
  onNavigateReservations: () => void
  onVoirOuvrages: (auteurNomComplet: string) => void
  detailOuvrageId: number | null
  role: SessionUser['role']
}

function renderPage(page: PageId, props: PageRenderProps) {
  const {
    onNavigate,
    onRefreshShell,
    onOpenOuvrage,
    onBackFromDetail,
    onBorrowCopy,
    onNavigateExemplaires,
    onNavigateReservations,
    onVoirOuvrages,
    detailOuvrageId,
    role,
  } = props

  switch (page) {
    case 'tableau-de-bord':
      return (
        <TableauDeBordPage
          onNavigate={onNavigate}
        />
      )
    case 'catalogue':
      return <CataloguePage role={role} onOpenOuvrage={onOpenOuvrage} />
    case 'detail-ouvrage':
      return (
        <DetailOuvragePage
          ouvrageId={detailOuvrageId || 0}
          onBack={onBackFromDetail}
          onBorrowCopy={onBorrowCopy}
          onNavigateExemplaires={onNavigateExemplaires}
          onNavigateReservations={onNavigateReservations}
          onRefreshShell={onRefreshShell}
          role={role}
        />
      )
    case 'exemplaires':
      return <ExemplairesPage />
    case 'auteurs':
      return <AuteursPage role={role} onVoirOuvrages={onVoirOuvrages} />
    case 'emprunts-retours':
      return <EmpruntsRetoursPage onRefreshShell={onRefreshShell} />
    case 'reservations':
      return <ReservationsPage onRefreshShell={onRefreshShell} />
    case 'adherents':
      return <AdherentsPage onRefreshShell={onRefreshShell} />
    case 'statistiques':
      return <StatistiquesPage />
    case 'administration':
      return <AdministrationPage />
    case 'portail-adherent':
      return <EspaceAdherentPage />
    default:
      return <div>Page non trouvée</div>
  }
}