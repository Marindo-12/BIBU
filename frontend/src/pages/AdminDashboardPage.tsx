import { useCallback, useEffect, useState } from 'react'
import { ArrowLeftRight, ArrowRight, BookCopy, Bookmark, ChartNoAxesCombined, Clock3, LibraryBig, Settings2, Users } from 'lucide-react'
import { apiGet } from '../api'
import { useAppearance } from '../components/Appearance'
import type { DashboardData, PageId, PrivilegeCode, StatistiquesData } from '../types'

interface AdminDashboardPageProps { onNavigate: (page: PageId) => void; privileges: PrivilegeCode[] }
type DashboardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; dashboard: DashboardData; statistics: StatistiquesData | null }

const CARD = 'rounded-2xl border border-outline bg-surface shadow-sm'

export function AdminDashboardPage({ onNavigate, privileges }: AdminDashboardPageProps) {
  const { t, locale } = useAppearance()
  const text = t.dashboardPage
  const has = (privilege: PrivilegeCode) => privileges.includes(privilege)
  const canViewStatistics = has('VOIR_STATISTIQUES')
  const number = new Intl.NumberFormat(locale)
  const [state, setState] = useState<DashboardState>({ status: 'loading' })
  const load = useCallback(async () => {
    try {
      const [dashboard, statistics] = await Promise.all([apiGet<DashboardData>('/api/dashboard'), canViewStatistics ? apiGet<StatistiquesData>('/api/statistiques') : Promise.resolve(null)])
      setState({ status: 'ready', dashboard, statistics })
    } catch (error) { setState({ status: 'error', message: (error as Error).message }) }
  }, [canViewStatistics])

  useEffect(() => {
    let active = true
    Promise.all([apiGet<DashboardData>('/api/dashboard'), canViewStatistics ? apiGet<StatistiquesData>('/api/statistiques') : Promise.resolve(null)])
      .then(([dashboard, statistics]) => { if (active) setState({ status: 'ready', dashboard, statistics }) })
      .catch((error: Error) => { if (active) setState({ status: 'error', message: error.message }) })
    return () => { active = false }
  }, [canViewStatistics])

  if (state.status === 'loading') return <div role="status" aria-label={text.overview} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 animate-pulse">{[0, 1, 2, 3].map((item) => <div key={item} className={`${CARD} h-32 bg-surface-container-low`} />)}<div className={`${CARD} col-span-full h-96 bg-surface-container-low`} /></div>
  if (state.status === 'error') return <div role="alert" className={`${CARD} p-6 text-on-neutral-soft`}>{text.loadingError} {state.message}<button type="button" onClick={() => { setState({ status: 'loading' }); void load() }} className="ms-3 font-semibold text-primary underline">{text.retry}</button></div>

  const { dashboard, statistics } = state
  const { kpis } = dashboard
  const readyPickups = dashboard.reservationsPrets.length
  const cards = [
    { label: text.totalCopies, value: kpis.totalExemplaires, detail: `${number.format(kpis.exemplairesDisponibles)} ${text.available}`, Icon: BookCopy, tone: 'text-primary bg-surface-container-low' },
    { label: text.activeLoans, value: kpis.empruntsEnCours, detail: text.lateCount(kpis.empruntsEnRetard), Icon: ArrowLeftRight, tone: 'text-info bg-surface-container-low' },
    { label: text.activeReservations, value: kpis.reservationsActives, detail: `${number.format(readyPickups)} ${text.readyPickup}`, Icon: Bookmark, tone: 'text-primary bg-surface-container-low' },
    { label: text.overdueAction, value: kpis.empruntsEnRetard, detail: kpis.empruntsEnRetard ? text.actionRequired : text.allClear, Icon: Clock3, tone: kpis.empruntsEnRetard ? 'text-danger bg-danger-soft' : 'text-success bg-surface-container-low' },
  ]
  const recent = dashboard.activites.slice(0, 7)

  return <div className="space-y-6">
    <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl  p-5 sm:p-7">
      <div><p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-accent">SGBIB · {text.admin}</p><h1 className="font-headline text-headline-xl text-primary">{text.overview}</h1><p className="mt-1 text-sm capitalize text-on-neutral-soft">{new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())} · {text.overviewSubtitle}</p></div>
      <div className="flex flex-wrap gap-2">{(has('GERER_CONFIGURATION') || has('GERER_COMPTES')) && <button type="button" onClick={() => onNavigate('administration')} className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline bg-surface px-4 text-sm font-semibold text-primary transition-colors hover:bg-surface-container-low"><Settings2 size={16} aria-hidden="true" />{text.administration}</button>}{has('GERER_CIRCULATION') && <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-hover"><ArrowLeftRight size={16} aria-hidden="true" />{text.newLoan}</button>}</div>
    </section>

    <section aria-label={text.overview} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, detail, Icon, tone }) => <article key={label} className={`${CARD} p-5 transition-shadow hover:shadow-md`}><div className="flex items-start justify-between gap-3"><h2 className="text-sm font-medium text-on-neutral-soft">{label}</h2><span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={18} aria-hidden="true" /></span></div><p className="mt-3 font-display text-display-lg font-bold tabular-nums text-primary">{number.format(value)}</p><p className={`mt-1 text-xs ${label === text.overdueAction && kpis.empruntsEnRetard ? 'font-semibold text-danger' : 'text-on-neutral-soft'}`}>{detail}</p></article>)}
    </section>

    <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
      <article className={`${CARD} min-w-0 overflow-hidden`}>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline px-5 py-4 sm:px-6"><div><h2 className="font-headline text-lg font-bold text-primary">{text.recentLoans}</h2><p className="mt-0.5 text-sm text-on-neutral-soft">{text.recentLoansSubtitle}</p></div><button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{text.viewLoans} <ArrowRight size={16} aria-hidden="true" /></button></header>
        <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-start"><thead className="bg-surface-container-low text-xs font-semibold text-on-neutral-soft"><tr><th scope="col" className="px-5 py-3 sm:px-6">{text.operation}</th><th scope="col" className="px-5 py-3">{text.detail}</th><th scope="col" className="px-5 py-3">{text.time}</th><th scope="col" className="px-5 py-3">{text.type}</th></tr></thead><tbody className="divide-y divide-outline">{recent.length === 0 ? <tr><td colSpan={4} className="px-6 py-12 text-center text-sm text-on-neutral-soft">{text.noActivity}</td></tr> : recent.map((activity, index) => { const isReturn = activity.type === 'RETOUR'; const prefix = isReturn ? 'Retour de ' : activity.type === 'EMPRUNT' ? 'Emprunt de ' : ''; const title = prefix ? activity.titre.replace(prefix, `${isReturn ? text.returnOf : text.loanOf} `) : activity.titre; return <tr key={`${activity.type}-${activity.id}-${index}`} className="transition-colors hover:bg-background"><td className="px-5 py-4 sm:px-6"><span className={`me-3 inline-block h-9 w-1 align-middle rounded-full ${isReturn ? 'bg-success' : 'bg-primary'}`} /><span className="inline-block max-w-[240px] align-middle truncate text-sm font-semibold text-on-surface">{title}</span></td><td className="max-w-[240px] truncate px-5 py-4 text-sm text-on-surface-variant">{activity.detail}</td><td className="whitespace-nowrap px-5 py-4 text-sm tabular-nums text-on-neutral-soft">{activity.heure}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isReturn ? 'bg-success-soft text-on-success-soft' : 'bg-info-soft text-on-info-soft'}`}>{isReturn ? text.returned : text.loan}</span></td></tr>})}</tbody></table></div>
      </article>

      <div className="grid content-start gap-5">
        {statistics && <article className={`${CARD} p-5`}><header className="mb-4 flex items-center justify-between gap-3"><div><h2 className="font-headline text-lg font-bold text-primary">{text.popularBooks}</h2><p className="text-sm text-on-neutral-soft">{text.mostBorrowed}</p></div><ChartNoAxesCombined className="text-accent" size={20} aria-hidden="true" /></header><ol className="space-y-3">{statistics.topOuvrages.slice(0, 5).map((book, index) => <li key={book.id} className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-container-low text-xs font-bold text-primary">{String(index + 1).padStart(2, '0')}</span><span className="min-w-0 flex-1 truncate text-sm font-medium text-on-surface">{book.titre}</span><span className="shrink-0 text-xs tabular-nums text-on-neutral-soft">{number.format(book.prets)} {text.loanCount}</span></li>)}{statistics.topOuvrages.length === 0 && <li className="py-4 text-sm text-on-neutral-soft">{text.noPopularBooks}</li>}</ol></article>}
        <article className={`${CARD} p-5`}><header className="mb-4 flex items-center justify-between"><div><h2 className="font-headline text-lg font-bold text-primary">{text.resources}</h2><p className="text-sm text-on-neutral-soft">{text.fundMembers}</p></div><LibraryBig className="text-accent" size={20} aria-hidden="true" /></header><div className="space-y-4"><div><div className="mb-2 flex justify-between gap-3 text-sm"><span className="text-on-neutral-soft">{text.availablePercent}</span><strong className="tabular-nums text-primary">{Math.round(kpis.tauxDisponibilite)} %</strong></div><div className="h-2 overflow-hidden rounded-full bg-surface-container-high"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.min(100, Math.max(0, kpis.tauxDisponibilite))}%` }} /></div></div>{has('GERER_ADHERENTS') && <button type="button" onClick={() => onNavigate('adherents')} className="flex w-full items-center justify-between rounded-xl bg-surface-container-low px-4 py-3 text-start transition-colors hover:bg-surface-container-high"><span className="flex items-center gap-3"><Users size={18} className="text-primary" aria-hidden="true" /><span><span className="block text-sm font-semibold text-on-surface">{number.format(kpis.totalAdherents)} {text.totalMembers}</span><span className="block text-xs text-on-neutral-soft">{text.memberAccess}</span></span></span><ArrowRight size={16} className="text-on-neutral-soft" aria-hidden="true" /></button>}{has('GERER_CATALOGUE') && <button type="button" onClick={() => onNavigate('exemplaires')} className="text-sm font-semibold text-primary hover:underline">{text.viewCopies}</button>}</div></article>
      </div>
    </section>
  </div>
}
