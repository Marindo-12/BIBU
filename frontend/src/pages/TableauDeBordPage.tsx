import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  BookCheck,
  BookCopy,
  BookPlus,
  Bookmark,
  CalendarClock,
  LibraryBig,
  UserPlus,
} from 'lucide-react'
import { apiGet } from '../api'
import type { DashboardData, PageId } from '../types'
import { LineChart } from '../components/charts'

interface TableauDeBordPageProps {
  onNavigate: (page: PageId) => void
}

const CARD = 'rounded-2xl border border-outline bg-surface shadow-sm'
const number = new Intl.NumberFormat('fr-FR')

function dateLabel() {
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
}

export function TableauDeBordPage({ onNavigate }: TableauDeBordPageProps) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      setData(await apiGet<DashboardData>('/api/dashboard'))
    } catch (error) {
      setLoadError((error as Error).message)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  if (!data) {
    return <div className={`${CARD} p-6 text-sm text-on-neutral-soft`} role={loadError ? 'alert' : 'status'}>{loadError ? `Impossible de charger le tableau de bord : ${loadError}` : 'Chargement du tableau de bord…'}{loadError && <button type="button" onClick={() => void load()} className="ml-3 font-semibold text-primary underline">Réessayer</button>}</div>
  }

  const { kpis } = data
  const chartData = data.serieSemaine.map((point) => ({ jour: point.jour, emprunts: point.emprunts, retours: point.retours }))
  const cards = [
    { label: 'Exemplaires au fonds', value: kpis.totalExemplaires, detail: `${number.format(kpis.exemplairesDisponibles)} disponibles`, Icon: BookCopy, iconClass: 'bg-surface-container-low text-primary' },
    { label: 'Emprunts en cours', value: kpis.empruntsEnCours, detail: 'Circulation active', Icon: ArrowLeftRight, iconClass: 'bg-on-info-soft text-info' },
    { label: 'Réservations actives', value: kpis.reservationsActives, detail: `${number.format(data.reservationsPrets.length)} prêtes au retrait`, Icon: Bookmark, iconClass: 'bg-surface-container-low text-primary' },
    { label: 'Emprunts en retard', value: kpis.empruntsEnRetard, detail: kpis.empruntsEnRetard > 0 ? 'Action requise' : 'Aucun retard', Icon: CalendarClock, iconClass: kpis.empruntsEnRetard > 0 ? 'bg-on-danger-soft text-danger' : 'bg-on-success-soft text-success', alert: kpis.empruntsEnRetard > 0 },
  ]

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-outline bg-gradient-to-r from-surface via-surface to-surface-container-low p-5 sm:p-7">
        <div><p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-accent">BIBU · Circulation</p><h1 className="font-headline text-headline-xl text-primary">Tableau de bord</h1><p className="mt-1 text-sm capitalize text-on-neutral-soft">{dateLabel()} · Vue quotidienne de la bibliothèque</p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline bg-surface px-4 text-sm font-semibold text-primary transition-colors hover:bg-surface-container-low"><BookCheck size={16} aria-hidden="true" /> Enregistrer un retour</button>
          <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-hover"><BookPlus size={16} aria-hidden="true" /> Nouveau prêt</button>
        </div>
      </section>

      <section aria-label="Indicateurs clés" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, detail, Icon, iconClass, alert }) => <article key={label} className={`${CARD} p-5 transition-shadow hover:shadow-md`}><div className="flex items-start justify-between gap-3"><h2 className="text-sm font-medium text-on-neutral-soft">{label}</h2><span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconClass}`}><Icon size={18} aria-hidden="true" /></span></div><p className={`mt-3 font-display text-display-lg font-bold tabular-nums ${alert ? 'text-danger' : 'text-primary'}`}>{number.format(value)}</p><p className={`mt-1 text-xs ${alert ? 'font-semibold text-danger' : 'text-on-neutral-soft'}`}>{detail}</p></article>)}
      </section>

      <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.85fr)]">
        <article className={`${CARD} min-w-0 overflow-hidden`}>
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline px-5 py-4 sm:px-6"><div><h2 className="font-headline text-lg font-bold text-primary">Emprunts en retard à traiter</h2><p className="mt-0.5 text-sm text-on-neutral-soft">Échéances dépassées, classées par ancienneté</p></div><button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Gérer les retours <ArrowRight size={16} aria-hidden="true" /></button></header>
          <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead className="bg-surface-container-low text-xs font-semibold text-on-neutral-soft"><tr><th scope="col" className="px-5 py-3 sm:px-6">Adhérent</th><th scope="col" className="px-5 py-3">Ouvrage / exemplaire</th><th scope="col" className="px-5 py-3">Échéance</th><th scope="col" className="px-5 py-3">Retard</th></tr></thead><tbody className="divide-y divide-outline">{data.overdueLoans.length === 0 ? <tr><td colSpan={4} className="px-6 py-12 text-center text-sm text-on-neutral-soft">Aucun emprunt en retard. Tout est à jour.</td></tr> : data.overdueLoans.map((loan) => <tr key={loan.id} className="transition-colors hover:bg-background"><td className="px-5 py-4 sm:px-6"><span className="mr-3 inline-block h-9 w-1 align-middle rounded-full bg-danger" /><span className="inline-block align-middle"><span className="block text-sm font-semibold text-on-surface">{loan.adherentNom}</span><span className="block text-xs text-on-neutral-soft">{loan.numeroInscription}</span></span></td><td className="px-5 py-4"><span className="block max-w-[240px] truncate text-sm font-medium text-on-surface">{loan.titreOuvrage}</span><span className="block text-xs text-on-neutral-soft">{loan.codeBarres}</span></td><td className="whitespace-nowrap px-5 py-4 text-sm tabular-nums text-on-surface-variant">{new Date(loan.dateRetourPrevue).toLocaleDateString('fr-FR')}</td><td className="px-5 py-4"><span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-on-danger-soft px-2.5 py-1 text-xs font-semibold text-danger"><AlertCircle size={14} aria-hidden="true" />{number.format(loan.joursRetard)} j</span></td></tr>)}</tbody></table></div>
        </article>

        <article className={`${CARD} min-w-0 p-5`}>
          <header className="mb-3 flex items-start justify-between gap-3"><div><h2 className="font-headline text-lg font-bold text-primary">À retirer au guichet</h2><p className="text-sm text-on-neutral-soft">Réservations disponibles pendant 48 h</p></div><button type="button" onClick={() => onNavigate('reservations')} className="shrink-0 text-sm font-semibold text-primary hover:underline">Tout voir</button></header>
          <ul className="divide-y divide-outline">{data.reservationsPrets.length === 0 ? <li className="py-8 text-center text-sm text-on-neutral-soft">Aucune réservation à retirer actuellement.</li> : data.reservationsPrets.slice(0, 5).map((reservation) => <li key={reservation.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><span className="block truncate text-sm font-semibold text-on-surface">{reservation.titreOuvrage}</span><span className="block truncate text-xs text-on-neutral-soft">{reservation.adherentNom} · {reservation.codeBarres}</span></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${reservation.heuresRestantes <= 12 ? 'bg-on-warning-soft text-warning' : 'bg-on-success-soft text-success'}`}>{reservation.heuresRestantes} h</span></li>)}</ul>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <article className={`${CARD} min-w-0 p-5 sm:p-6`}><header className="mb-2"><h2 className="font-headline text-lg font-bold text-primary">Emprunts et retours</h2><p className="text-sm text-on-neutral-soft">Activité des sept derniers jours</p></header><LineChart data={chartData} xKey="jour" series={[{ dataKey: 'emprunts', name: 'Emprunts', color: '#17324D' }, { dataKey: 'retours', name: 'Retours', color: '#16845B' }]} height={240} showLegend showGrid showXAxis showYAxis aria-label="Courbe des emprunts et retours sur sept jours" tooltipFormatter={(value) => [value.toLocaleString('fr-FR'), '']} /></article>
        <article className={`${CARD} min-w-0 p-5 sm:p-6`}><header className="mb-3"><h2 className="font-headline text-lg font-bold text-primary">Activité récente</h2><p className="text-sm text-on-neutral-soft">Dernières opérations enregistrées</p></header><ul className="divide-y divide-outline">{data.activites.length === 0 ? <li className="py-8 text-center text-sm text-on-neutral-soft">Aucune activité enregistrée pour le moment.</li> : data.activites.slice(0, 5).map((activity, index) => { const isReturn = activity.type === 'RETOUR'; const Icon = isReturn ? BookCheck : activity.type === 'EMPRUNT' ? BookPlus : UserPlus; return <li key={`${activity.type}-${activity.id}-${index}`} className="flex items-center gap-3 py-3"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isReturn ? 'bg-on-success-soft text-success' : 'bg-on-info-soft text-info'}`}><Icon size={17} aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-on-surface">{activity.titre}</span><span className="block truncate text-xs text-on-neutral-soft">{activity.detail}</span></span><span className="shrink-0 text-xs tabular-nums text-on-neutral-soft">{activity.heure}</span></li>})}</ul></article>
      </section>

      <button type="button" onClick={() => onNavigate('catalogue')} className="inline-flex items-center gap-2 self-start text-sm font-semibold text-primary hover:underline"><LibraryBig size={16} aria-hidden="true" /> Accéder au catalogue <ArrowRight size={16} aria-hidden="true" /></button>
    </div>
  )
}
