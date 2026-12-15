import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowLeftRight, Bell, BookCopy, Bookmark, ChartNoAxesCombined, ChevronLeft, ChevronRight, CircleUserRound,
  LayoutDashboard, LibraryBig, LogOut, Menu, Palette, Search, Settings2, UserPen, Users, X,
} from 'lucide-react'

import type { PageId, PortailAdherentData, SessionUser } from '../types'
import { apiGet } from '../api'
import { PALETTES, useAppearance, type Lang, type Mode, type PaletteId } from './Appearance'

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
  '/tableau-de-bord': 'tableau-de-bord', '/catalogue': 'catalogue', '/detail-ouvrage': 'detail-ouvrage',
  '/exemplaires': 'exemplaires', '/auteurs': 'auteurs', '/emprunts-retours': 'emprunts-retours',
  '/reservations': 'reservations', '/adherents': 'adherents', '/statistiques': 'statistiques',
  '/administration': 'administration', '/portail-adherent': 'portail-adherent', '/profil': 'profil', '/connexion': 'connexion',
}

const PANEL = 'bg-surface border border-outline rounded-2xl shadow-xl'
const ICON_BTN = 'relative w-10 h-10 rounded-xl border border-outline bg-surface text-primary flex items-center justify-center hover:bg-surface-container-low transition-colors'

/* Sélecteur segmenté réutilisable (thème, langue) */
function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (id: T) => void }) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-1 p-1 rounded-xl bg-surface-container-low">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`h-8 rounded-lg text-xs font-semibold transition-colors ${value === o.id ? 'bg-surface text-primary shadow-sm' : 'text-on-neutral-soft hover:text-on-surface'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function AppearanceMenu() {
  const { mode, lang, palette, t, set } = useAppearance()
  const [open, setOpen] = useState(false)

  return (
    <div className="relative">
      <button type="button" aria-label={t.appearance} aria-expanded={open} onClick={() => setOpen((v) => !v)} className={ICON_BTN}>
        <Palette size={18} />
      </button>

      {open && (
        <>
          <button type="button" aria-label={t.close} className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
          <div className={`${PANEL} absolute end-0 top-full mt-3 w-[min(300px,calc(100vw-32px))] p-4 z-40 flex flex-col gap-4`}>
            <h3 className="text-sm font-bold text-primary">{t.appearance}</h3>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-on-neutral-soft">{t.theme}</span>
              <Segmented<Mode>
                value={mode}
                onChange={(m) => set({ mode: m })}
                options={[{ id: 'light', label: t.light }, { id: 'dark', label: t.dark }, { id: 'system', label: t.system }]}
              />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-on-neutral-soft">{t.language}</span>
              <Segmented<Lang>
                value={lang}
                onChange={(l) => set({ lang: l })}
                options={[{ id: 'fr', label: 'Français' }, { id: 'en', label: 'English' }, { id: 'ar', label: 'العربية' }]}
              />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-on-neutral-soft">{t.palette}</span>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(PALETTES) as PaletteId[]).map((id) => {
                  const p = PALETTES[id].light
                  const active = palette === id
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => set({ palette: id })}
                      className={`flex flex-col items-center gap-2 p-2.5 rounded-xl border-2 transition-colors ${active ? 'border-accent bg-accent-soft' : 'border-outline hover:border-outline-strong'}`}
                    >
                      <span className="flex h-7 w-12 overflow-hidden rounded-full ring-1 ring-outline">
                        <span className="flex-1" style={{ background: p.primary }} />
                        <span className="flex-1" style={{ background: p.accent }} />
                      </span>
                      <span className="text-[11px] font-semibold text-on-surface">{PALETTES[id].label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export function Layout({
  title, onLogout, user, reservationsCount, overdueCount, globalSearch,
  onGlobalSearchChange, onGlobalSearchSubmit, headerLeft, headerRight, children,
}: LayoutProps) {
  const { t, locale } = useAppearance()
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

  // Les chemins correspondent aux identifiants de page ('/' + PageId)
  const handleNavigate = (page: PageId) => {
    navigate(`/${page}`)
    setMobileOpen(false)
    setNotifOpen(false)
  }

  const navItem = (page: PageId, label: string, Icon: typeof LayoutDashboard, alsoActive?: PageId, badge?: number, compact = false) => {
    const active = activePage === page || (alsoActive !== undefined && activePage === alsoActive)

    return (
      <button
        key={page}
        type="button"
        title={compact ? label : undefined}
        onClick={() => handleNavigate(page)}
        aria-current={active ? 'page' : undefined}
        className={`group relative flex items-center w-full h-11 rounded-xl transition-colors duration-200 ${compact ? 'justify-center' : 'gap-3 px-3'} ${active ? 'bg-accent-soft text-on-accent-soft font-semibold' : 'text-on-neutral-soft hover:bg-surface-container-low hover:text-on-surface'}`}
      >
        {active && <span className="absolute start-0 top-2.5 bottom-2.5 w-[3px] rounded-e-full bg-accent" />}
        <Icon className="w-[19px] h-[19px] shrink-0" strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />

        {!compact && <span className="flex-1 text-start text-[13px] font-medium truncate">{label}</span>}
        {!compact && badge !== undefined && (
          <span className="min-w-6 h-6 px-1.5 rounded-lg bg-accent text-on-accent flex items-center justify-center text-[11px] font-bold tabular-nums">{badge}</span>
        )}
        {compact && badge !== undefined && badge > 0 && <span className="absolute top-2 end-2 w-2 h-2 rounded-full bg-accent ring-2 ring-surface" />}
        {compact && (
          <span className="pointer-events-none absolute start-[calc(100%+12px)] z-[70] whitespace-nowrap rounded-lg bg-on-surface px-3 py-2 text-xs font-medium text-surface opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity shadow-xl">
            {label}
          </span>
        )}
      </button>
    )
  }

  const sectionTitle = (label: string, compact: boolean) => (
    <div className="h-7 flex items-center px-3 mb-1">
      {compact ? <div className="w-full h-px bg-outline" /> : (
        <span className="text-[10px] font-bold uppercase tracking-[1.5px] text-on-neutral-soft">{label}</span>
      )}
    </div>
  )

  const sidebarContent = (compact = false) => (
    <div className="flex flex-col h-full min-h-0">
      <div className="h-1 shrink-0 bg-accent" />

      {/* Marque : logo ENSA */}
      <div className={`h-[76px] shrink-0 flex items-center border-b border-outline ${compact ? 'justify-center px-2' : 'px-5'}`}>
        <button type="button" onClick={() => handleNavigate('tableau-de-bord')} className="flex items-center gap-3 min-w-0 group">
          <span className="w-11 h-11 shrink-0 rounded-2xl bg-white p-1.5 ring-1 ring-outline shadow-sm overflow-hidden group-hover:scale-105 transition-transform">
            <img src="/images/ensa.png" alt="ENSA" className="w-full h-full object-contain" />
          </span>
          {!compact && (
            <span className="flex flex-col items-start min-w-0 leading-tight">
              <span className="text-[15px] font-bold text-primary tracking-tight">{t.appName}</span>
              <span className="text-[11px] font-bold tracking-[0.2em] text-accent">{t.appSub}</span>
            </span>
          )}
        </button>
      </div>

      <nav aria-label="Navigation" className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-5 flex flex-col gap-5 ${compact ? 'px-2' : 'px-3'}`}>
        {isStaff && hasPrivilege('VOIR_TABLEAU') && (
          <div>
            {sectionTitle(t.overview, compact)}
            {navItem('tableau-de-bord', t.dashboard, LayoutDashboard, undefined, undefined, compact)}
          </div>
        )}

        {(!isStaff || hasPrivilege('GERER_CATALOGUE')) && (
          <div>
            {sectionTitle(t.documents, compact)}
            <div className="flex flex-col gap-1">
              {navItem('catalogue', t.catalogue, LibraryBig, 'detail-ouvrage', undefined, compact)}
              {isStaff && navItem('exemplaires', t.copies, BookCopy, undefined, undefined, compact)}
              {navItem('auteurs', t.authors, UserPen, undefined, undefined, compact)}
            </div>
          </div>
        )}

        {isStaff && hasPrivilege('GERER_CIRCULATION') && (
          <div>
            {sectionTitle(t.circulation, compact)}
            <div className="flex flex-col gap-1">
              {navItem('emprunts-retours', t.loans, ArrowLeftRight, undefined, undefined, compact)}
              {navItem('reservations', t.reservations, Bookmark, undefined, reservationsCount, compact)}
            </div>
          </div>
        )}

        {isStaff && hasPrivilege('GERER_ADHERENTS') && (
          <div>
            {sectionTitle(t.people, compact)}
            {navItem('adherents', t.members, Users, undefined, undefined, compact)}
          </div>
        )}

        {isStaff && (hasPrivilege('VOIR_STATISTIQUES') || hasPrivilege('GERER_CONFIGURATION') || hasPrivilege('GERER_COMPTES')) && (
          <div>
            {sectionTitle(isAdmin ? t.pilotAdmin : t.pilot, compact)}
            <div className="flex flex-col gap-1">
              {hasPrivilege('VOIR_STATISTIQUES') && navItem('statistiques', t.stats, ChartNoAxesCombined, undefined, undefined, compact)}
              {(hasPrivilege('GERER_CONFIGURATION') || (isAdmin && hasPrivilege('GERER_COMPTES'))) &&
                navItem('administration', t.administration, Settings2, undefined, undefined, compact)}
            </div>
          </div>
        )}
      </nav>

      <div className={`shrink-0 border-t border-outline py-4 flex flex-col gap-1 ${compact ? 'px-2' : 'px-3'}`}>
        {!isStaff && navItem('portail-adherent', t.mySpace, CircleUserRound, undefined, undefined, compact)}
        {navItem('profil', t.profile, CircleUserRound, undefined, undefined, compact)}

        <button
          type="button"
          title={compact ? t.logout : undefined}
          onClick={() => { onLogout(); setMobileOpen(false) }}
          className={`flex items-center h-11 w-full rounded-xl text-on-neutral-soft hover:text-danger hover:bg-danger-soft transition-colors ${compact ? 'justify-center' : 'gap-3 px-3'}`}
        >
          <LogOut size={19} className="shrink-0 rtl:rotate-180" />
          {!compact && <span className="text-[13px] font-medium">{t.logout}</span>}
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-background text-on-surface font-body">

      {/* Sidebar desktop */}
      <aside className={`hidden lg:flex flex-col shrink-0 h-screen sticky top-0 z-30 bg-surface border-e border-outline transition-[width] duration-300 ease-in-out ${collapsed ? 'w-[76px]' : 'w-[260px]'}`}>
        {sidebarContent(collapsed)}

        <button
          type="button"
          onClick={() => setCollapsed(v => !v)}
          aria-label={collapsed ? t.expand : t.collapse}
          title={collapsed ? t.expand : t.collapse}
          className="absolute -end-3 top-[92px] z-40 w-7 h-7 rounded-full bg-surface text-primary border border-outline shadow-md flex items-center justify-center hover:bg-accent hover:text-on-accent transition-colors rtl:rotate-180"
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
      </aside>

      {/* Tiroir mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[100] flex lg:hidden">
          <aside className="relative w-[280px] max-w-[85vw] h-full bg-surface shadow-2xl animate-in slide-in-from-left rtl:slide-in-from-right duration-300">
            <button
              type="button"
              aria-label={t.closeMenu}
              onClick={() => setMobileOpen(false)}
              className="absolute top-5 end-4 z-20 w-8 h-8 rounded-lg bg-surface-container-low text-on-surface flex items-center justify-center"
            >
              <X size={17} />
            </button>
            {sidebarContent(false)}
          </aside>
          <button type="button" aria-label={t.closeMenu} onClick={() => setMobileOpen(false)} className="flex-1 bg-black/50" />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-[76px] shrink-0 sticky top-0 z-20 bg-surface border-b border-outline px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" aria-label={t.openMenu} onClick={() => setMobileOpen(true)} className={`${ICON_BTN} lg:hidden shrink-0`}>
              <Menu size={20} />
            </button>

            {headerLeft ?? (
              <div className="flex flex-col min-w-0 gap-0.5">
                <h1 className="text-lg sm:text-xl font-bold text-primary truncate font-headline">{title}</h1>
                <span className="hidden sm:block text-[11px] text-on-neutral-soft">
                  {new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
            )}
          </div>

          {headerRight ?? (
            <div className="flex items-center gap-3 sm:gap-4">
              {isStaff && (
                <form
                  onSubmit={e => { e.preventDefault(); onGlobalSearchSubmit(globalSearch) }}
                  className="relative hidden md:block w-56 xl:w-80"
                >
                  <Search size={17} className="absolute start-3 top-1/2 -translate-y-1/2 text-on-neutral-soft pointer-events-none" />
                  <input
                    type="search"
                    value={globalSearch}
                    onChange={e => onGlobalSearchChange(e.target.value)}
                    placeholder={t.search}
                    className="w-full h-10 ps-10 pe-4 rounded-xl border border-outline bg-background text-sm text-on-surface placeholder:text-on-neutral-soft outline-none focus:border-accent focus:ring-2 focus:ring-accent focus:bg-surface transition"
                  />
                </form>
              )}

              <AppearanceMenu />

              {/* Notifications */}
              <div className="relative">
                <button type="button" aria-label={t.notifications} aria-expanded={notifOpen} onClick={() => setNotifOpen(v => !v)} className={ICON_BTN}>
                  <Bell size={18} />
                  {notificationCount > 0 && (
                    <span className="absolute -top-1 -end-1 min-w-[17px] h-[17px] px-1 rounded-full bg-danger text-on-danger text-[9px] font-bold flex items-center justify-center ring-2 ring-surface">
                      {notificationCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <>
                    <button type="button" aria-label={t.close} className="fixed inset-0 z-30 cursor-default" onClick={() => setNotifOpen(false)} />
                    <div className={`${PANEL} absolute end-0 top-full mt-3 w-[min(340px,calc(100vw-32px))] p-4 z-40`}>
                      <div className="flex items-center justify-between pb-3 border-b border-outline mb-3">
                        <div>
                          <h3 className="text-sm font-bold text-primary">{t.notifications}</h3>
                          <p className="text-[11px] text-on-neutral-soft mt-0.5">{t.notifSub}</p>
                        </div>
                        <button type="button" aria-label={t.close} onClick={() => setNotifOpen(false)} className="p-1.5 rounded-lg hover:bg-surface-container-low text-on-neutral-soft">
                          <X size={16} />
                        </button>
                      </div>

                      <div className="flex flex-col gap-2">
                        {isStaff && notificationPrefs.alertesRetards && (
                          <button type="button" onClick={() => handleNavigate('emprunts-retours')} className="flex items-start gap-3 text-start p-3 rounded-xl bg-danger-soft text-on-danger-soft hover:opacity-80 transition-opacity">
                            <span className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center shrink-0"><ArrowLeftRight size={16} /></span>
                            <span>
                              <span className="block text-xs font-bold">{t.overdueTitle(overdueCount)}</span>
                              <span className="block text-[11px] mt-1 opacity-75">{t.overdueHint}</span>
                            </span>
                          </button>
                        )}

                        {isStaff && notificationPrefs.alertesReservations && (
                          <button type="button" onClick={() => handleNavigate('reservations')} className="flex items-start gap-3 text-start p-3 rounded-xl bg-accent-soft text-on-accent-soft hover:opacity-80 transition-opacity">
                            <span className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center shrink-0"><Bookmark size={16} /></span>
                            <span>
                              <span className="block text-xs font-bold">{t.resTitle(reservationsCount)}</span>
                              <span className="block text-[11px] mt-1 opacity-75">{t.resHint}</span>
                            </span>
                          </button>
                        )}

                        {!isStaff && notificationPrefs.alertesRetards && memberAlerts.retards > 0 && (
                          <button type="button" onClick={() => handleNavigate('portail-adherent')} className="rounded-xl bg-danger-soft p-3 text-start text-xs font-semibold text-on-danger-soft">{t.memberLate(memberAlerts.retards)}</button>
                        )}
                        {!isStaff && notificationPrefs.alertesReservations && memberAlerts.reservations > 0 && (
                          <button type="button" onClick={() => handleNavigate('portail-adherent')} className="rounded-xl bg-accent-soft p-3 text-start text-xs font-semibold text-on-accent-soft">{t.memberReady(memberAlerts.reservations)}</button>
                        )}
                        {notificationCount === 0 && (
                          <p className="rounded-xl bg-background p-3 text-xs text-on-neutral-soft">
                            {notificationPrefs.alertesRetards || notificationPrefs.alertesReservations ? t.noAlerts : t.alertsOff}
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Profil */}
              <div className="flex items-center gap-3 ps-3 sm:ps-4 border-s border-outline">
                <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center font-bold text-sm shrink-0">
                  {user.initiales}
                </div>
                <div className="hidden sm:flex flex-col min-w-0">
                  <span className="text-[13px] font-semibold text-on-surface truncate max-w-[150px]">{user.nomComplet}</span>
                  <span className="text-[11px] text-on-neutral-soft truncate max-w-[150px]">{user.titre}</span>
                </div>
              </div>
            </div>
          )}
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 flex flex-col gap-6">{children}</main>
      </div>
    </div>
  )
}