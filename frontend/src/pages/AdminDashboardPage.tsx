import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  ArrowRight,
  BookCopy,
  Bookmark,
  ChartNoAxesCombined,
  Clock3,
  LibraryBig,
  Settings2,
  Users,
} from 'lucide-react'
import { apiGet } from '../api'
import type { DashboardData, PageId, StatistiquesData } from '../types'

interface AdminDashboardPageProps {
  onNavigate: (page: PageId) => void
}

type DashboardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; dashboard: DashboardData; statistics: StatistiquesData }

const CARD = 'rounded-2xl border border-outline bg-surface shadow-sm'
const number = new Intl.NumberFormat('fr-FR')

function dateLabel() {
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
}

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const [state, setState] = useState<DashboardState>({ status: 'loading' })

  const load = useCallback(async () => {
    try {
      const [dashboard, statistics] = await Promise.all([
        apiGet<DashboardData>('/api/dashboard'),
        apiGet<StatistiquesData>('/api/statistiques'),
      ])
      setState({ status: 'ready', dashboard, statistics })
    } catch (error) {
      setState({ status: 'error', message: (error as Error).message })
    }
  }, [])

  useEffect(() => { void load() }, [load])

  if (state.status === 'loading') {
    return <div role="status" aria-label="Chargement des indicateurs" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 animate-pulse">{[0, 1, 2, 3].map((item) => <div key={item} className={`${CARD} h-32 bg-surface-container-low`} />)}<div className={`${CARD} col-span-full h-96 bg-surface-container-low`} /></div>
  }

  if (state.status === 'error') {
    return <div role="alert" className={`${CARD} p-6 text-on-neutral-soft`}>Impossible de charger le tableau de bord : {state.message}<button type="button" onClick={() => { setState({ status: 'loading' }); void load() }} className="ml-3 font-semibold text-primary underline">Réessayer</button></div>
  }

  const { dashboard, statistics } = state
  const { kpis } = dashboard
  const readyPickups = dashboard.reservationsPrets.length
  const cards = [
    { label: 'Exemplaires au fonds', value: kpis.totalExemplaires, detail: `${number.format(kpis.exemplairesDisponibles)} disponibles`, Icon: BookCopy, tone: 'text-primary bg-surface-container-low' },
    { label: 'Emprunts en cours', value: kpis.empruntsEnCours, detail: `${number.format(kpis.empruntsEnRetard)} en retard`, Icon: ArrowLeftRight, tone: 'text-info bg-on-info-soft' },
    { label: 'Réservations actives', value: kpis.reservationsActives, detail: `${number.format(readyPickups)} prêtes au retrait`, Icon: Bookmark, tone: 'text-primary bg-surface-container-low' },
    { label: 'Retards à traiter', value: kpis.empruntsEnRetard, detail: kpis.empruntsEnRetard ? 'Action requise' : 'Tout est à jour', Icon: Clock3, tone: kpis.empruntsEnRetard ? 'text-danger bg-on-danger-soft' : 'text-success bg-on-success-soft' },
  ]
  const recent = dashboard.activites.slice(0, 7)

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-outline bg-gradient-to-r from-surface via-surface to-surface-container-low p-5 sm:p-7">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-accent">BIBU · Pilotage</p>
          <h1 className="font-headline text-headline-xl text-primary">Vue d’ensemble</h1>
          <p className="mt-1 text-sm capitalize text-on-neutral-soft">{dateLabel()} · Suivi des ressources et de la circulation</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigate('administration')} className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline bg-surface px-4 text-sm font-semibold text-primary transition-colors hover:bg-surface-container-low"><Settings2 size={16} aria-hidden="true" /> Administration</button>
          <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-hover"><ArrowLeftRight size={16} aria-hidden="true" /> Nouveau prêt</button>
        </div>
      </section>

      <section aria-label="Indicateurs du fonds et de la circulation" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, detail, Icon, tone }) => (
          <article key={label} className={`${CARD} p-5 transition-shadow hover:shadow-md`}>
            <div className="flex items-start justify-between gap-3"><h2 className="text-sm font-medium text-on-neutral-soft">{label}</h2><span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={18} aria-hidden="true" /></span></div>
            <p className="mt-3 font-display text-display-lg font-bold tabular-nums text-primary">{number.format(value)}</p>
            <p className={`mt-1 text-xs ${label === 'Retards à traiter' && kpis.empruntsEnRetard ? 'font-semibold text-danger' : 'text-on-neutral-soft'}`}>{detail}</p>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
        <article className={`${CARD} min-w-0 overflow-hidden`}>
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline px-5 py-4 sm:px-6">
            <div><h2 className="font-headline text-lg font-bold text-primary">Activité récente</h2><p className="mt-0.5 text-sm text-on-neutral-soft">Derniers prêts et retours enregistrés</p></div>
            <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Voir les emprunts <ArrowRight size={16} aria-hidden="true" /></button>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead className="bg-surface-container-low text-xs font-semibold text-on-neutral-soft"><tr><th scope="col" className="px-5 py-3 sm:px-6">Opération</th><th scope="col" className="px-5 py-3">Détail</th><th scope="col" className="px-5 py-3">Heure</th><th scope="col" className="px-5 py-3">Type</th></tr></thead>
              <tbody className="divide-y divide-outline">
                {recent.length === 0 ? <tr><td colSpan={4} className="px-6 py-12 text-center text-sm text-on-neutral-soft">Aucune activité enregistrée pour le moment.</td></tr> : recent.map((activity, index) => {
                  const isReturn = activity.type === 'RETOUR'
                  return <tr key={`${activity.type}-${activity.id}-${index}`} className="transition-colors hover:bg-background"><td className="px-5 py-4 sm:px-6"><span className={`mr-3 inline-block h-9 w-1 align-middle rounded-full ${isReturn ? 'bg-success' : 'bg-primary'}`} /><span className="inline-block max-w-[240px] align-middle"><span className="block truncate text-sm font-semibold text-on-surface">{activity.titre}</span></span></td><td className="max-w-[240px] truncate px-5 py-4 text-sm text-on-surface-variant">{activity.detail}</td><td className="whitespace-nowrap px-5 py-4 text-sm tabular-nums text-on-neutral-soft">{activity.heure}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isReturn ? 'bg-on-success-soft text-on-success-soft' : 'bg-on-info-soft text-on-info-soft'}`}>{isReturn ? 'Retour' : 'Prêt'}</span></td></tr>
                })}
              </tbody>
            </table>
          </div>
        </article>

        <div className="grid content-start gap-5">
          <article className={`${CARD} p-5`}>
            <header className="mb-4 flex items-center justify-between gap-3"><div><h2 className="font-headline text-lg font-bold text-primary">Ouvrages populaires</h2><p className="text-sm text-on-neutral-soft">Les plus empruntés</p></div><ChartNoAxesCombined className="text-accent" size={20} aria-hidden="true" /></header>
            <ol className="space-y-3">
              {statistics.topOuvrages.slice(0, 5).map((book, index) => <li key={book.id} className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-container-low text-xs font-bold text-primary">{String(index + 1).padStart(2, '0')}</span><span className="min-w-0 flex-1 truncate text-sm font-medium text-on-surface">{book.titre}</span><span className="shrink-0 text-xs tabular-nums text-on-neutral-soft">{number.format(book.prets)} prêts</span></li>)}
              {statistics.topOuvrages.length === 0 && <li className="py-4 text-sm text-on-neutral-soft">Pas encore de prêts à afficher.</li>}
            </ol>
          </article>
          <article className={`${CARD} p-5`}>
            <header className="mb-4 flex items-center justify-between"><div><h2 className="font-headline text-lg font-bold text-primary">Ressources</h2><p className="text-sm text-on-neutral-soft">État du fonds et des membres</p></div><LibraryBig className="text-accent" size={20} aria-hidden="true" /></header>
            <div className="space-y-4">
              <div><div className="mb-2 flex justify-between gap-3 text-sm"><span className="text-on-neutral-soft">Disponibilité</span><strong className="tabular-nums text-primary">{Math.round(kpis.tauxDisponibilite)} %</strong></div><div className="h-2 overflow-hidden rounded-full bg-surface-container-high"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.min(100, Math.max(0, kpis.tauxDisponibilite))}%` }} /></div></div>
              <button type="button" onClick={() => onNavigate('adherents')} className="flex w-full items-center justify-between rounded-xl bg-surface-container-low px-4 py-3 text-left transition-colors hover:bg-surface-container-high"><span className="flex items-center gap-3"><Users size={18} className="text-primary" aria-hidden="true" /><span><span className="block text-sm font-semibold text-on-surface">{number.format(kpis.totalAdherents)} adhérents</span><span className="block text-xs text-on-neutral-soft">Accéder aux fiches membres</span></span></span><ArrowRight size={16} className="text-on-neutral-soft" aria-hidden="true" /></button>
              <button type="button" onClick={() => onNavigate('exemplaires')} className="text-sm font-semibold text-primary hover:underline">Consulter les exemplaires</button>
            </div>
          </article>
        </div>
      </section>
    </div>
  )
}
