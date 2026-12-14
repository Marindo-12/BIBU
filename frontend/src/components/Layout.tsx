
import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowLeftRight,
  Bell,
  BookCopy,
  Bookmark,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  LayoutDashboard,
  LibraryBig,
  LogOut,
  Menu,
  Search,
  Settings2,
  UserPen,
  Users,
  X,
} from 'lucide-react'

import type { PageId, PortailAdherentData, SessionUser } from '../types'
import { apiGet } from '../api'

interface LayoutProps {
  title: string
  onLogout: () => void
  user: SessionUser
  reservationsCount: number
  overdueCount: number
  globalSearch: string
  onGlobalSearchChange: (value: string) => void
  onGlobalSearchSubmit: (value: string) => void
  headerLeft?: ReactNode
  headerRight?: ReactNode
  children: ReactNode
}

const PATH_TO_PAGE: Record<string, PageId> = {
  '/tableau-de-bord': 'tableau-de-bord',
  '/catalogue': 'catalogue',
  '/detail-ouvrage': 'detail-ouvrage',
  '/exemplaires': 'exemplaires',
  '/auteurs': 'auteurs',
  '/emprunts-retours': 'emprunts-retours',
  '/reservations': 'reservations',
  '/adherents': 'adherents',
  '/statistiques': 'statistiques',
  '/administration': 'administration',
  '/portail-adherent': 'portail-adherent',
  '/profil': 'profil',
  '/connexion': 'connexion',
}

export function Layout({
  title,
  onLogout,
  user,
  reservationsCount,
  overdueCount,
  globalSearch,
  onGlobalSearchChange,
  onGlobalSearchSubmit,
  headerLeft,
  headerRight,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notificationPrefs, setNotificationPrefs] = useState({ alertesRetards: true, alertesReservations: true })
  const [memberAlerts, setMemberAlerts] = useState({ retards: 0, reservations: 0 })

  const navigate = useNavigate()
  const location = useLocation()
  const activePage = (PATH_TO_PAGE[location.pathname] || 'tableau-de-bord') as PageId

  const isStaff = user.role !== 'ADHERENT'
  const isAdmin = user.role === 'ADMIN'
  const hasPrivilege = (privilege: SessionUser['privileges'][number]) => user.privileges.includes(privilege)
  const notificationCount = isStaff
    ? (notificationPrefs.alertesRetards ? overdueCount : 0) + (notificationPrefs.alertesReservations ? reservationsCount : 0)
    : (notificationPrefs.alertesRetards ? memberAlerts.retards : 0) + (notificationPrefs.alertesReservations ? memberAlerts.reservations : 0)

  useEffect(() => {
    const loadPreferences = () => apiGet<{ alertesRetards: boolean; alertesReservations: boolean }>('/api/profil')
      .then(prefs => setNotificationPrefs(prefs))
      .catch(() => {})
    loadPreferences()
    window.addEventListener('bibu:profile-updated', loadPreferences)
    return () => window.removeEventListener('bibu:profile-updated', loadPreferences)
  }, [])

  useEffect(() => {
    if (user.role !== 'ADHERENT') return
    apiGet<PortailAdherentData>('/api/portail')
      .then(data => setMemberAlerts({
        retards: data.mesEmprunts.filter(emprunt => emprunt.estEnRetard).length,
        reservations: data.mesReservations.filter(reservation => reservation.statutReservation === 'DISPONIBLE').length,
      }))
      .catch(() => setMemberAlerts({ retards: 0, reservations: 0 }))
  }, [user.role, location.pathname])

  const sidebarWidth = collapsed ? 'w-[76px]' : 'w-[260px]'

  const handleNavigate = (page: PageId) => {
    const pathMap: Record<PageId, string> = {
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
    navigate(pathMap[page])
    setMobileOpen(false)
    setNotifOpen(false)
  }

  const navItem = (
    page: PageId,
    label: string,
    Icon: typeof LayoutDashboard,
    alsoActive?: PageId,
    badge?: number,
    compact = false,
  ) => {
    const active =
      activePage === page ||
      (alsoActive !== undefined && activePage === alsoActive)

    return (
      <button
        key={label}
        type="button"
        title={compact ? label : undefined}
        onClick={() => handleNavigate(page)}
        aria-current={active ? 'page' : undefined}
        className={`
          group relative flex items-center w-full h-[44px]
          rounded-xl transition-all duration-200 ease-out
          ${compact ? 'justify-center px-0' : 'gap-3 px-3'}
          ${
            active
              ? 'bg-white/15 text-white shadow-sm'
              : 'text-white/65 hover:text-white hover:bg-white/10 hover:translate-x-0.5'
          }
        `}
      >
        {active && (
          <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-accent" />
        )}

        <Icon
          className={`
            w-[19px] h-[19px] shrink-0 transition-transform duration-200
            group-hover:scale-110
            ${active ? 'text-emerald-400' : ''}
          `}
          strokeWidth={active ? 2.3 : 1.8}
          aria-hidden="true"
        />

        {!compact && (
          <>
            <span className="flex-1 text-left text-[13px] font-medium truncate">
              {label}
            </span>

            {badge !== undefined && (
              <span className="min-w-6 h-6 px-1.5 rounded-lg bg-accent text-on-accent flex items-center justify-center text-[11px] font-bold tabular-nums">
                {badge}
              </span>
            )}
          </>
        )}

        {compact && badge !== undefined && badge > 0 && (
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-accent ring-2 ring-primary" />
        )}

        {compact && (
          <span className="
            pointer-events-none absolute left-[calc(100%+12px)]
            z-[70] whitespace-nowrap rounded-lg bg-gray-950
            px-3 py-2 text-xs font-medium text-white
            opacity-0 translate-x-1 invisible
            group-hover:opacity-100 group-hover:translate-x-0
            group-hover:visible transition-all duration-200 shadow-xl
          ">
            {label}
          </span>
        )}
      </button>
    )
  }

  const sectionTitle = (label: string, compact: boolean) => (
    <div className="h-7 flex items-center px-3 mb-1">
      {!compact ? (
        <span className="text-[10px] font-bold uppercase tracking-[1.5px] text-white/35">
          {label}
        </span>
      ) : (
        <div className="w-full h-px bg-white/10" />
      )}
    </div>
  )

  const sidebarContent = (compact = false) => (
    <div className="flex flex-col h-full min-h-0">

      {/* Brand */}
      <div className={`
        h-[76px] shrink-0 flex items-center
        border-b border-white/10
        ${compact ? 'justify-center px-2' : 'px-5'}
      `}>
        <button
          type="button"
          onClick={() => handleNavigate('tableau-de-bord')}
          className="flex items-center gap-3 min-w-0 group"
        >
          <div className="
            w-10 h-10 shrink-0 rounded-xl bg-accent
            flex items-center justify-center text-on-accent
            shadow-lg shadow-black/10
            group-hover:scale-105 transition-transform duration-200
          ">
            <LibraryBig size={22} strokeWidth={2.2} />
          </div>

          {!compact && (
            <div className="flex flex-col items-start min-w-0">
              <span className="text-[15px] font-bold text-white tracking-tight">
                Bibliothèque
              </span>
              <span className="text-[11px] text-white/50 tracking-wider uppercase">
                Universitaire
              </span>
            </div>
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Navigation principale"
        className={`
          flex-1 min-h-0 overflow-y-auto overflow-x-hidden
          py-5 flex flex-col gap-5
          scrollbar-thin scrollbar-thumb-white/10
          ${compact ? 'px-2' : 'px-3'}
        `}
      >
        {isStaff && hasPrivilege('VOIR_TABLEAU') && (
          <div>
            {sectionTitle('Vue générale', compact)}
            {navItem('tableau-de-bord', 'Tableau de bord', LayoutDashboard, undefined, undefined, compact)}
          </div>
        )}

        {(!isStaff || hasPrivilege('GERER_CATALOGUE')) && <div>
          {sectionTitle('Gestion documentaire', compact)}
          <div className="flex flex-col gap-1">
            {navItem('catalogue', 'Catalogue', LibraryBig, 'detail-ouvrage', undefined, compact)}

            {isStaff &&
              navItem('exemplaires', 'Exemplaires', BookCopy, undefined, undefined, compact)}

            {navItem('auteurs', 'Auteurs', UserPen, undefined, undefined, compact)}
          </div>
        </div>}

        {isStaff && hasPrivilege('GERER_CIRCULATION') && (
          <div>
            {sectionTitle('Circulation', compact)}
            <div className="flex flex-col gap-1">
              {navItem('emprunts-retours', 'Emprunts & Retours', ArrowLeftRight, undefined, undefined, compact)}
              {navItem('reservations', 'Réservations', Bookmark, undefined, reservationsCount, compact)}
            </div>
          </div>
        )}

        {isStaff && hasPrivilege('GERER_ADHERENTS') && (
          <div>
            {sectionTitle('Gestion des personnes', compact)}
            {navItem('adherents', 'Adhérents', Users, undefined, undefined, compact)}
          </div>
        )}

        {isStaff && (hasPrivilege('VOIR_STATISTIQUES') || hasPrivilege('GERER_CONFIGURATION') || hasPrivilege('GERER_COMPTES')) && (
          <div>
            {sectionTitle(isAdmin ? 'Pilotage & Administration' : 'Pilotage', compact)}
            <div className="flex flex-col gap-1">
              {hasPrivilege('VOIR_STATISTIQUES') && navItem('statistiques', 'Statistiques', ChartNoAxesCombined, undefined, undefined, compact)}

              {(hasPrivilege('GERER_CONFIGURATION') || (isAdmin && hasPrivilege('GERER_COMPTES'))) &&
                navItem('administration', 'Administration', Settings2, undefined, undefined, compact)}
            </div>
          </div>
        )}
      </nav>

      {/* Footer - stays at the bottom without fixed positioning */}
      <div className={`
        shrink-0 border-t border-white/10 py-4
        flex flex-col gap-1
        ${compact ? 'px-2' : 'px-3'}
      `}>
        {!isStaff &&
          navItem('portail-adherent', 'Mon espace', CircleUserRound, undefined, undefined, compact)}

        {navItem('profil', 'Mon profil', CircleUserRound, undefined, undefined, compact)}

        <button
          type="button"
          title={compact ? 'Déconnexion' : undefined}
          onClick={() => {
            onLogout()
            setMobileOpen(false)
          }}
          className={`
            group flex items-center h-[44px] w-full rounded-xl
            text-white/55 hover:text-red-300 hover:bg-red-400/10
            transition-all duration-200
            ${compact ? 'justify-center px-0' : 'gap-3 px-3'}
          `}
        >
          <LogOut size={19} className="shrink-0 group-hover:-translate-x-0.5 transition-transform" />

          {!compact && (
            <span className="text-[13px] font-medium">Déconnexion</span>
          )}

          {compact && (
            <span className="
              pointer-events-none absolute left-[calc(76px+12px)]
              z-[70] rounded-lg bg-gray-950 px-3 py-2
              text-xs text-white opacity-0 invisible
              group-hover:opacity-100 group-hover:visible
              transition-all duration-200 whitespace-nowrap
            ">
              Déconnexion
            </span>
          )}
        </button>

        
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-background text-on-surface font-body">

      {/* Desktop sidebar */}
      <aside
        className={`
          hidden lg:flex flex-col shrink-0
          h-screen sticky top-0
          bg-primary text-white
          border-r border-white/5
          transition-[width] duration-300 ease-in-out
          ${sidebarWidth}
          relative z-30
        `}
      >
        {sidebarContent(collapsed)}

        {/* Collapse button */}
        <button
          type="button"
          onClick={() => setCollapsed(v => !v)}
          aria-label={collapsed ? 'Développer la sidebar' : 'Réduire la sidebar'}
          title={collapsed ? 'Développer' : 'Réduire'}
          className="
            absolute -right-3 top-[88px] z-40
            w-7 h-7 rounded-full
            bg-surface text-primary
            border border-outline shadow-md
            flex items-center justify-center
            hover:bg-accent hover:text-on-accent
            hover:scale-110
            transition-all duration-200
          "
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-200"
          />

          <aside className="
            relative w-[280px] max-w-[85vw] h-full
            bg-primary text-white shadow-2xl
            animate-in slide-in-from-left duration-300
          ">
            <button
              type="button"
              aria-label="Fermer le menu"
              onClick={() => setMobileOpen(false)}
              className="
                absolute top-5 right-4 z-20
                w-8 h-8 rounded-lg
                bg-white/10 hover:bg-white/20
                flex items-center justify-center
                transition-colors
              "
            >
              <X size={17} />
            </button>

            {sidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main application */}
      <div className="flex-1 min-w-0 flex flex-col">

        {/* Header */}
        <header className="
          h-[76px] shrink-0 sticky top-0 z-20
          bg-surface/90 backdrop-blur-xl
          border-b border-outline
          px-4 sm:px-6 lg:px-8
          flex items-center justify-between gap-4
        ">
          <div className="flex items-center gap-3 min-w-0">

            <button
              type="button"
              aria-label="Ouvrir le menu"
              onClick={() => setMobileOpen(true)}
              className="
                lg:hidden w-10 h-10 shrink-0
                flex items-center justify-center
                rounded-xl border border-outline
                bg-background text-primary
                hover:bg-surface-container-low
                transition-colors
              "
            >
              <Menu size={20} />
            </button>

            {headerLeft ?? (
              <div className="flex flex-col min-w-0 gap-0.5">
                <h1 className="
                  text-lg sm:text-xl font-bold
                  text-primary truncate
                  font-headline
                ">
                  {title}
                </h1>

                <span className="hidden sm:block text-[11px] text-on-neutral-soft">
                  {new Date().toLocaleDateString('fr-FR', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
            )}
          </div>

          {headerRight ?? (
            <div className="flex items-center gap-3 sm:gap-4">

              {/* Global search */}
              {isStaff && (
                <form
                  onSubmit={e => {
                    e.preventDefault()
                    onGlobalSearchSubmit(globalSearch)
                  }}
                  className="relative hidden md:block w-56 xl:w-80"
                >
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-on-neutral-soft pointer-events-none"
                  />

                  <input
                    type="search"
                    value={globalSearch}
                    onChange={e => onGlobalSearchChange(e.target.value)}
                    placeholder="Rechercher..."
                    className="
                      w-full h-10 pl-10 pr-4
                      rounded-xl border border-outline
                      bg-background text-sm text-on-surface
                      placeholder:text-on-neutral-soft
                      outline-none
                      focus:border-accent focus:ring-2 focus:ring-accent/15
                      focus:bg-surface
                      transition-all duration-200
                    "
                  />
                </form>
              )}

              {/* Notifications */}
              {(
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Notifications"
                    aria-expanded={notifOpen}
                    onClick={() => setNotifOpen(v => !v)}
                    className="
                      relative w-10 h-10 rounded-xl
                      border border-outline bg-surface
                      text-primary flex items-center justify-center
                      hover:bg-surface-container-low hover:border-accent/40
                      transition-all duration-200
                    "
                  >
                    <Bell size={18} />

                    {notificationCount > 0 && (
                      <span className="
                        absolute -top-1 -right-1
                        min-w-[17px] h-[17px] px-1
                        rounded-full bg-danger text-on-danger
                        text-[9px] font-bold
                        flex items-center justify-center
                        ring-2 ring-surface
                      ">
                        {notificationCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <>
                      <button
                        type="button"
                        aria-label="Fermer les notifications"
                        className="fixed inset-0 z-30 cursor-default"
                        onClick={() => setNotifOpen(false)}
                      />

                      <div className="
                        absolute right-0 top-full mt-3
                        w-[min(340px,calc(100vw-32px))]
                        bg-surface border border-outline
                        rounded-2xl shadow-xl p-4
                        z-40 animate-in fade-in slide-in-from-top-2 duration-200
                      ">
                        <div className="
                          flex items-center justify-between
                          pb-3 border-b border-outline mb-3
                        ">
                          <div>
                            <h3 className="text-sm font-bold text-primary">
                              Notifications
                            </h3>
                            <p className="text-[11px] text-on-neutral-soft mt-0.5">
                              Alertes de la bibliothèque
                            </p>
                          </div>

                          <button
                            type="button"
                            aria-label="Fermer"
                            onClick={() => setNotifOpen(false)}
                            className="p-1.5 rounded-lg hover:bg-background text-on-neutral-soft"
                          >
                            <X size={16} />
                          </button>
                        </div>

                        <div className="flex flex-col gap-2">
                          {isStaff && notificationPrefs.alertesRetards && <button
                            type="button"
                            onClick={() => handleNavigate('emprunts-retours')}
                            className="
                              flex items-start gap-3 text-left
                              p-3 rounded-xl bg-danger-soft
                              hover:opacity-80 transition-opacity
                            "
                          >
                            <div className="w-8 h-8 rounded-lg bg-danger/10 flex items-center justify-center shrink-0">
                              <ArrowLeftRight size={16} />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-on-danger-soft">
                                {overdueCount} emprunt(s) en retard
                              </p>
                              <p className="text-[11px] mt-1 opacity-75">
                                Vérifier les relances et retours.
                              </p>
                            </div>
                          </button>}

                          {isStaff && notificationPrefs.alertesReservations && <button
                            type="button"
                            onClick={() => handleNavigate('reservations')}
                            className="
                              flex items-start gap-3 text-left
                              p-3 rounded-xl bg-accent-soft
                              hover:opacity-80 transition-opacity
                            "
                          >
                            <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                              <Bookmark size={16} />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-on-accent-soft">
                                {reservationsCount} réservation(s) active(s)
                              </p>
                              <p className="text-[11px] mt-1 opacity-75">
                                Consulter la file FIFO.
                              </p>
                            </div>
                          </button>}
                          {!isStaff && notificationPrefs.alertesRetards && memberAlerts.retards > 0 && <button type="button" onClick={() => handleNavigate('portail-adherent')} className="rounded-xl bg-danger-soft p-3 text-left text-xs font-semibold text-on-danger-soft">{memberAlerts.retards} prêt(s) en retard · Voir mon espace</button>}
                          {!isStaff && notificationPrefs.alertesReservations && memberAlerts.reservations > 0 && <button type="button" onClick={() => handleNavigate('portail-adherent')} className="rounded-xl bg-accent-soft p-3 text-left text-xs font-semibold text-on-accent-soft">{memberAlerts.reservations} réservation(s) prête(s) à retirer · Voir mon espace</button>}
                          {notificationCount === 0 && (
                            <p className="rounded-xl bg-background p-3 text-xs text-on-neutral-soft">{notificationPrefs.alertesRetards || notificationPrefs.alertesReservations ? 'Aucune nouvelle alerte pour le moment.' : 'Les alertes de prêts et de réservations sont désactivées dans votre profil.'}</p>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* User profile */}
              <div className="
                flex items-center gap-3
                pl-3 sm:pl-4 border-l border-outline
              ">
                <div className="
                  w-10 h-10 rounded-xl
                  bg-primary text-white
                  flex items-center justify-center
                  font-bold text-sm shrink-0
                  ring-2 ring-primary/10
                ">
                  {user.initiales}
                </div>

                <div className="hidden sm:flex flex-col min-w-0">
                  <span className="text-[13px] font-semibold text-on-surface truncate max-w-[150px]">
                    {user.nomComplet}
                  </span>
                  <span className="text-[11px] text-on-neutral-soft truncate max-w-[150px]">
                    {user.titre}
                  </span>
                </div>
              </div>
            </div>
          )}
        </header>

        {/* Page content */}
        <main className="
          flex-1 min-w-0
          p-4 sm:p-6 lg:p-8
          flex flex-col gap-6
        ">
          {children}
        </main>
      </div>
    </div>
  )
}
