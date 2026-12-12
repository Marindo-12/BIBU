import { useState, type ReactNode } from 'react'
import {
  ArrowLeftRight,
  Bell,
  BookCopy,
  Bookmark,
  ChartNoAxesCombined,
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
import type { PageId, SessionUser } from '../types'

interface LayoutProps {
  title: string
  activePage: PageId
  onNavigate: (page: PageId) => void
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

export function Layout({
  title,
  activePage,
  onNavigate,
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
  const [notifOpen, setNotifOpen] = useState(false)
  const isStaff = user.role !== 'ADHERENT'
  const isAdmin = user.role === 'ADMIN'

  const navClass = (page: PageId, alsoActive?: PageId) => {
    const isActive = activePage === page || (alsoActive !== undefined && activePage === alsoActive)
    return isActive
      ? 'flex items-center gap-gutter-sm px-gutter-sm h-10 rounded-DEFAULT bg-primary-dark text-on-primary font-label text-label-md border-l-2 border-accent w-full text-left'
      : 'flex items-center gap-gutter-sm px-gutter-sm h-10 rounded-DEFAULT text-on-primary/85 hover:bg-primary-dark hover:text-on-primary font-label text-label-md transition-colors duration-state-change w-full text-left'
  }

  const sidebarContent = (
    <>
      <div className="flex flex-col gap-gutter-lg p-gutter-md">
        <button
          type="button"
          onClick={() => {
            onNavigate('tableau-de-bord')
            setMobileOpen(false)
          }}
          className="flex items-center gap-gutter-sm px-gutter-sm py-gutter-xs rounded-DEFAULT hover:bg-primary-dark transition-colors duration-state-change text-left"
        >
          <div className="w-9 h-9 rounded-DEFAULT bg-accent flex items-center justify-center text-on-accent shrink-0">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="font-label text-label-lg text-on-primary">Bibliothèque</span>
            <span className="font-label text-label-sm text-on-primary/70">Universitaire</span>
          </div>
        </button>

        <nav aria-label="Navigation principale" className="flex flex-col gap-gutter-md">
          {isStaff && (
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-primary/60 px-gutter-sm">Vue générale</span>
              <button type="button" onClick={() => { onNavigate('tableau-de-bord'); setMobileOpen(false) }} className={navClass('tableau-de-bord')}>
                <LayoutDashboard className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Tableau de bord</span>
              </button>
            </div>
          )}

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-primary/60 px-gutter-sm">Gestion documentaire</span>
            <button type="button" onClick={() => { onNavigate('catalogue'); setMobileOpen(false) }} className={navClass('catalogue', 'detail-ouvrage')}>
              <LibraryBig className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Catalogue</span>
            </button>
            {isStaff && (
              <button type="button" onClick={() => { onNavigate('exemplaires'); setMobileOpen(false) }} className={navClass('exemplaires')}>
                <BookCopy className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Exemplaires</span>
              </button>
            )}
            <button type="button" onClick={() => { onNavigate('auteurs'); setMobileOpen(false) }} className={navClass('auteurs')}>
              <UserPen className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Auteurs</span>
            </button>
          </div>

          {isStaff && <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-primary/60 px-gutter-sm">Circulation</span>
            <button type="button" onClick={() => { onNavigate('emprunts-retours'); setMobileOpen(false) }} className={navClass('emprunts-retours')}>
              <ArrowLeftRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Emprunts &amp; Retours</span>
            </button>
            <button
              type="button"
              onClick={() => { onNavigate('reservations'); setMobileOpen(false) }}
              className={`${navClass('reservations')} justify-between`}
            >
              <span className="flex items-center gap-gutter-sm">
                <Bookmark className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Réservations</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-accent text-on-accent font-label text-label-sm tabular-nums">
                {reservationsCount}
              </span>
            </button>
          </div>}

          {isStaff && <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-primary/60 px-gutter-sm">Gestion des personnes</span>
            <button type="button" onClick={() => { onNavigate('adherents'); setMobileOpen(false) }} className={navClass('adherents')}>
              <Users className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Adhérents</span>
            </button>
          </div>}

          {isStaff && <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-primary/60 px-gutter-sm">Pilotage &amp; Admin</span>
            <button type="button" onClick={() => { onNavigate('statistiques'); setMobileOpen(false) }} className={navClass('statistiques')}>
              <ChartNoAxesCombined className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Statistiques</span>
            </button>
            {isAdmin && (
              <button type="button" onClick={() => { onNavigate('administration'); setMobileOpen(false) }} className={navClass('administration')}>
                <Settings2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Administration</span>
              </button>
            )}
          </div>}
        </nav>
      </div>

      <div className="p-gutter-md border-t border-primary-dark flex flex-col gap-gutter-xs">
        {!isStaff && (
          <button
            type="button"
            onClick={() => { onNavigate('portail-adherent'); setMobileOpen(false) }}
            className="flex items-center gap-gutter-sm px-gutter-sm h-10 rounded-DEFAULT text-on-primary/85 hover:bg-primary-dark hover:text-on-primary font-label text-label-md transition-colors duration-state-change w-full text-left"
          >
            <CircleUserRound className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Mon espace</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => { onLogout(); setMobileOpen(false) }}
          className="flex items-center gap-gutter-sm px-gutter-sm h-10 rounded-DEFAULT text-on-primary/75 hover:bg-primary-dark hover:text-on-primary font-label text-label-md transition-colors duration-state-change w-full text-left"
        >
          <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Déconnexion</span>
        </button>
      </div>
    </>
  )

  return (
    <div className="bg-background text-on-surface font-body min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[248px] shrink-0 bg-primary text-on-primary min-h-screen flex-col justify-between border-r border-primary-dark">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-primary-dark/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-[248px] bg-primary text-on-primary min-h-screen flex flex-col justify-between border-r border-primary-dark overflow-y-auto">
            <button
              type="button"
              aria-label="Fermer le menu"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-DEFAULT text-on-primary/80 hover:bg-primary-dark"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="min-h-[72px] py-gutter-sm bg-surface border-b border-outline px-gutter-lg flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              aria-label="Ouvrir le menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT border border-outline bg-surface text-primary hover:bg-surface-container-low"
            >
              <Menu className="w-5 h-5" />
            </button>
            {headerLeft ?? (
              <>
                <h1 className="font-headline text-headline-md text-primary truncate">{title}</h1>
                <span className="hidden sm:inline-block font-label text-label-md text-primary bg-surface-container-low px-gutter-sm py-gutter-xs rounded-DEFAULT tabular-nums shrink-0">
                  {new Date().toLocaleDateString('fr-FR')}
                </span>
              </>
            )}
          </div>

          {headerRight ?? (
            <div className="flex items-center gap-gutter-md">
              {isStaff && <form
                onSubmit={(e) => {
                  e.preventDefault()
                  onGlobalSearchSubmit(globalSearch)
                }}
                className="relative w-72 hidden md:flex items-center"
              >
                <span aria-hidden="true" className="absolute left-3 text-on-neutral-soft pointer-events-none flex items-center">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => onGlobalSearchChange(e.target.value)}
                  placeholder="Rechercher ouvrage, adhérent, code-barres..."
                  className="w-full h-10 pl-9 pr-gutter-md rounded-DEFAULT border border-outline bg-background text-on-surface font-body text-body-md placeholder:text-on-neutral-soft focus:border-accent focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
              </form>}

              {isStaff && <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT border border-outline bg-surface text-primary hover:bg-surface-container-low transition-colors duration-state-change"
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  {(overdueCount + reservationsCount) > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-danger text-on-danger font-label text-label-sm flex items-center justify-center tabular-nums">
                      {overdueCount + reservationsCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-surface border border-outline rounded-md shadow-lg p-gutter-md z-40 flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between border-b border-outline pb-gutter-xs">
                      <span className="font-label text-label-lg text-primary">Alertes bibliothèque</span>
                      <button type="button" onClick={() => setNotifOpen(false)} className="text-on-neutral-soft hover:text-primary">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setNotifOpen(false); onNavigate('emprunts-retours') }}
                      className="text-left p-gutter-sm rounded-DEFAULT bg-danger-soft text-on-danger-soft font-body text-body-md hover:opacity-90"
                    >
                      <strong>{overdueCount} emprunt(s) en retard</strong> — Vérifier les relances et retours.
                    </button>
                    <button
                      type="button"
                      onClick={() => { setNotifOpen(false); onNavigate('reservations') }}
                      className="text-left p-gutter-sm rounded-DEFAULT bg-accent-soft text-on-accent-soft font-body text-body-md hover:opacity-90"
                    >
                      <strong>{reservationsCount} réservation(s) active(s)</strong> — Consulter la file FIFO.
                    </button>
                  </div>
                )}
              </div>}

              <div className="flex items-center gap-gutter-sm pl-gutter-sm border-l border-outline">
                <div className="w-9 h-9 rounded-full bg-primary text-on-primary font-label text-label-md flex items-center justify-center shrink-0">
                  {user.initiales}
                </div>
                <div className="hidden sm:flex flex-col">
                  <span className="font-label text-label-md text-on-surface">{user.nomComplet}</span>
                  <span className="font-label text-label-sm text-on-neutral-soft">{user.titre}</span>
                </div>
              </div>
            </div>
          )}
        </header>

        <main className="flex-1 p-gutter-lg flex flex-col gap-gutter-lg">{children}</main>
      </div>
    </div>
  )
}