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
import { apiGet } from './api'
import type { PageId, SessionUser, DashboardData } from './types'

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [currentPage, setCurrentPage] = useState<PageId>('tableau-de-bord')
  const [detailOuvrageId, setDetailOuvrageId] = useState<number | null>(null)
  const [globalSearch, setGlobalSearch] = useState('')
  const [reservationsCount, setReservationsCount] = useState(0)
  const [overdueCount, setOverdueCount] = useState(0)

  // Load initial user from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('bibu_user')
    if (stored) {
      try { setUser(JSON.parse(stored)) } catch {}
    }
  }, [])

  // Load dashboard data for counts
  const loadDashboard = useCallback(async () => {
    const data = await apiGet<DashboardData>('/api/dashboard')
    if (data) {
      setReservationsCount(data.kpis.reservationsActives)
      setOverdueCount(data.kpis.empruntsEnRetard)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const handleLogin = (u: SessionUser) => {
    setUser(u)
    localStorage.setItem('bibu_user', JSON.stringify(u))
    if (u.role === 'ADHERENT') {
      setCurrentPage('portail-adherent')
    } else {
      setCurrentPage('tableau-de-bord')
    }
  }

  const handleNavigate = useCallback((page: PageId, ouvrageId?: number) => {
    if (ouvrageId) setDetailOuvrageId(ouvrageId)
    setCurrentPage(page)
  }, [])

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

  if (!user) {
    return <ConnexionPage onLogin={handleLogin} />
  }

  // For Adherent role, force portail-adherent page
  const effectivePage = user.role === 'ADHERENT' ? 'portail-adherent' : currentPage

  const title = getPageTitle(effectivePage)

  return (
    <Layout
      title={title}
      activePage={effectivePage}
      onNavigate={handleNavigate}
      user={user}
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
  } = props

  switch (page) {
    case 'tableau-de-bord':
      return (
        <TableauDeBordPage
          onNavigate={onNavigate}
          onRefreshShell={onRefreshShell}
        />
      )
    case 'catalogue':
      return <CataloguePage onOpenOuvrage={onOpenOuvrage} />
    case 'detail-ouvrage':
      return (
        <DetailOuvragePage
          ouvrageId={detailOuvrageId || 0}
          onBack={onBackFromDetail}
          onBorrowCopy={onBorrowCopy}
          onNavigateExemplaires={onNavigateExemplaires}
          onNavigateReservations={onNavigateReservations}
          onRefreshShell={onRefreshShell}
        />
      )
    case 'exemplaires':
      return <ExemplairesPage />
    case 'auteurs':
      return <AuteursPage onVoirOuvrages={onVoirOuvrages} />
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