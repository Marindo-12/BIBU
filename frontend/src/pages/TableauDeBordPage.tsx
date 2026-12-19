import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle, ArrowLeftRight, ArrowRight, BookCheck, BookCopy, BookPlus, Bookmark,
  CalendarClock, LibraryBig, UserPlus,
} from 'lucide-react'
import { apiGet } from '../api'
import { useAppearance } from '../components/Appearance'
import { LineChart } from '../components/charts'
import type { DashboardData, PageId } from '../types'

interface TableauDeBordPageProps { onNavigate: (page: PageId) => void }

const CARD = 'rounded-2xl border border-outline bg-surface shadow-sm'

export function TableauDeBordPage({ onNavigate }: TableauDeBordPageProps) {
  const { t, locale } = useAppearance()
  const text = t.dashboardPage
  const number = new Intl.NumberFormat(locale)
  const [data, setData] = useState<DashboardData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoadError(null)
    try { setData(await apiGet<DashboardData>('/api/dashboard')) }
    catch (error) { setLoadError((error as Error).message) }
  }, [])

  useEffect(() => {
    let active = true
    apiGet<DashboardData>('/api/dashboard')
      .then((result) => { if (active) setData(result) })
      .catch((error: Error) => { if (active) setLoadError(error.message) })
    return () => { active = false }
  }, [])

  if (!data) return <div className={`${CARD} p-6 text-sm text-on-neutral-soft`} role={loadError ? 'alert' : 'status'}>
    {loadError ? `${text.loadingError} ${loadError}` : text.loadingDashboard}
    {loadError && <button type="button" onClick={() => void load()} className="ms-3 font-semibold text-primary underline">{text.retry}</button>}
  </div>

  const { kpis } = data
  const chartData = data.serieSemaine.map((point) => ({ jour: new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(`${point.jour}T12:00:00`)), emprunts: point.emprunts, retours: point.retours }))
  const cards = [
    { label: text.totalCopies, value: kpis.totalExemplaires, detail: `${number.format(kpis.exemplairesDisponibles)} ${text.available}`, Icon: BookCopy, iconClass: 'bg-surface-container-low text-primary' },
    { label: text.activeLoans, value: kpis.empruntsEnCours, detail: text.circulationActive, Icon: ArrowLeftRight, iconClass: 'bg-info-soft text-on-info-soft' },
    { label: text.activeReservations, value: kpis.reservationsActives, detail: `${number.format(data.reservationsPrets.length)} ${text.readyPickup}`, Icon: Bookmark, iconClass: 'bg-surface-container-low text-primary' },
    { label: text.overdue, value: kpis.empruntsEnRetard, detail: kpis.empruntsEnRetard > 0 ? text.actionRequired : text.allClear, Icon: CalendarClock, iconClass: kpis.empruntsEnRetard > 0 ? 'bg-danger-soft text-on-danger-soft' : 'bg-success-soft text-on-success-soft', alert: kpis.empruntsEnRetard > 0 },
  ]

  return <div className="space-y-6">
    <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-outline bg-gradient-to-r from-surface via-surface to-surface-container-low p-5 sm:p-7">
      <div><p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-accent">SGBIB · {text.circulation}</p><h1 className="font-headline text-headline-xl text-primary">{text.dashboard}</h1><p className="mt-1 text-sm capitalize text-on-neutral-soft">{new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())} · {text.staffSubtitle}</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline bg-surface px-4 text-sm font-semibold text-primary transition-colors hover:bg-surface-container-low"><BookCheck size={16} aria-hidden="true" /> {text.recordReturn}</button>
        <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-hover"><BookPlus size={16} aria-hidden="true" /> {text.newLoan}</button>
      </div>
    </section>

    <section aria-label={text.dashboard} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, detail, Icon, iconClass, alert }) => <article key={label} className={`${CARD} p-5 transition-shadow hover:shadow-md`}>
        <div className="flex items-start justify-between gap-3"><h2 className="text-sm font-medium text-on-neutral-soft">{label}</h2><span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconClass}`}><Icon size={18} aria-hidden="true" /></span></div>
        <p className={`mt-3 font-display text-display-lg font-bold tabular-nums ${alert ? 'text-danger' : 'text-primary'}`}>{number.format(value)}</p>
        <p className={`mt-1 text-xs ${alert ? 'font-semibold text-danger' : 'text-on-neutral-soft'}`}>{detail}</p>
      </article>)}
    </section>

    <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.85fr)]">
      <article className={`${CARD} min-w-0 overflow-hidden`}>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline px-5 py-4 sm:px-6"><div><h2 className="font-headline text-lg font-bold text-primary">{text.overdueTitle}</h2><p className="mt-0.5 text-sm text-on-neutral-soft">{text.overdueSubtitle}</p></div><button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">{text.manageReturns} <ArrowRight size={16} aria-hidden="true" /></button></header>
        <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-start"><thead className="bg-surface-container-low text-xs font-semibold text-on-neutral-soft"><tr><th scope="col" className="px-5 py-3 sm:px-6">{text.member}</th><th scope="col" className="px-5 py-3">{text.workCopy}</th><th scope="col" className="px-5 py-3">{text.dueDate}</th><th scope="col" className="px-5 py-3">{text.delay}</th></tr></thead><tbody className="divide-y divide-outline">{data.overdueLoans.length === 0 ? <tr><td colSpan={4} className="px-6 py-12 text-center text-sm text-on-neutral-soft">{text.noOverdue}</td></tr> : data.overdueLoans.map((loan) => <tr key={loan.id} className="transition-colors hover:bg-background"><td className="px-5 py-4 sm:px-6"><span className="me-3 inline-block h-9 w-1 align-middle rounded-full bg-danger" /><span className="inline-block align-middle"><span className="block text-sm font-semibold text-on-surface">{loan.adherentNom}</span><span className="block text-xs text-on-neutral-soft">{loan.numeroInscription}</span></span></td><td className="px-5 py-4"><span className="block max-w-[240px] truncate text-sm font-medium text-on-surface">{loan.titreOuvrage}</span><span className="block text-xs text-on-neutral-soft">{loan.codeBarres}</span></td><td className="whitespace-nowrap px-5 py-4 text-sm tabular-nums text-on-surface-variant">{new Date(loan.dateRetourPrevue).toLocaleDateString(locale)}</td><td className="px-5 py-4"><span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-danger-soft px-2.5 py-1 text-xs font-semibold text-on-danger-soft"><AlertCircle size={14} aria-hidden="true" />{number.format(loan.joursRetard)} {text.daysSuffix}</span></td></tr>)}</tbody></table></div>
      </article>

      <article className={`${CARD} min-w-0 p-5`}>
        <header className="mb-3 flex items-start justify-between gap-3"><div><h2 className="font-headline text-lg font-bold text-primary">{text.pickupTitle}</h2><p className="text-sm text-on-neutral-soft">{text.pickupSubtitle}</p></div><button type="button" onClick={() => onNavigate('reservations')} className="shrink-0 text-sm font-semibold text-primary hover:underline">{text.viewAll}</button></header>
        <ul className="divide-y divide-outline">{data.reservationsPrets.length === 0 ? <li className="py-8 text-center text-sm text-on-neutral-soft">{text.noReservations}</li> : data.reservationsPrets.slice(0, 5).map((reservation) => <li key={reservation.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><span className="block truncate text-sm font-semibold text-on-surface">{reservation.titreOuvrage}</span><span className="block truncate text-xs text-on-neutral-soft">{reservation.adherentNom} · {reservation.codeBarres}</span></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${reservation.heuresRestantes <= 12 ? 'bg-warning-soft text-on-warning-soft' : 'bg-success-soft text-on-success-soft'}`}>{reservation.heuresRestantes} h</span></li>)}</ul>
      </article>
    </section>

    <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <article className={`${CARD} min-w-0 p-5 sm:p-6`}><header className="mb-2"><h2 className="font-headline text-lg font-bold text-primary">{text.loansReturns}</h2><p className="text-sm text-on-neutral-soft">{text.lastSevenDays}</p></header><LineChart data={chartData} xKey="jour" series={[{ dataKey: 'emprunts', name: text.loan, color: '#17324D' }, { dataKey: 'retours', name: text.returned, color: '#16845B' }]} height={240} showLegend showGrid showXAxis showYAxis aria-label={`${text.loansReturns} · ${text.lastSevenDays}`} tooltipFormatter={(value) => [value.toLocaleString(locale), '']} /></article>
      <article className={`${CARD} min-w-0 p-5 sm:p-6`}><header className="mb-3"><h2 className="font-headline text-lg font-bold text-primary">{text.recentActivity}</h2><p className="text-sm text-on-neutral-soft">{text.recentOperations}</p></header><ul className="divide-y divide-outline">{data.activites.length === 0 ? <li className="py-8 text-center text-sm text-on-neutral-soft">{text.noActivity}</li> : data.activites.slice(0, 5).map((activity, index) => { const isReturn = activity.type === 'RETOUR'; const Icon = isReturn ? BookCheck : activity.type === 'EMPRUNT' ? BookPlus : UserPlus; const prefix = isReturn ? 'Retour de ' : activity.type === 'EMPRUNT' ? 'Emprunt de ' : ''; const title = prefix ? activity.titre.replace(prefix, `${isReturn ? text.returnOf : text.loanOf} `) : activity.titre; return <li key={`${activity.type}-${activity.id}-${index}`} className="flex items-center gap-3 py-3"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isReturn ? 'bg-success-soft text-on-success-soft' : 'bg-info-soft text-on-info-soft'}`}><Icon size={17} aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-on-surface">{title}</span><span className="block truncate text-xs text-on-neutral-soft">{activity.detail}</span></span><span className="shrink-0 text-xs tabular-nums text-on-neutral-soft">{activity.heure}</span></li>})}</ul></article>
    </section>

    <button type="button" onClick={() => onNavigate('catalogue')} className="inline-flex items-center gap-2 self-start text-sm font-semibold text-primary hover:underline"><LibraryBig size={16} aria-hidden="true" /> {text.catalog} <ArrowRight size={16} aria-hidden="true" /></button>
  </div>
}
