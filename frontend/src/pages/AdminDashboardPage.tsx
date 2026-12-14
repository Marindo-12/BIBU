import { useCallback, useEffect, useState } from 'react'
import { BookCopy, ChartNoAxesCombined, LibraryBig, Settings2, Users } from 'lucide-react'
import { apiGet } from '../api'
import type { DashboardData, PageId, StatistiquesData } from '../types'

interface AdminDashboardPageProps {
  onNavigate: (page: PageId) => void
}

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [statistics, setStatistics] = useState<StatistiquesData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [dashboardData, statisticsData] = await Promise.all([
        apiGet<DashboardData>('/api/dashboard'),
        apiGet<StatistiquesData>('/api/statistiques'),
      ])
      setDashboard(dashboardData)
      setStatistics(statisticsData)
    } catch (loadError) {
      setError((loadError as Error).message)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  if (!dashboard || !statistics) {
    return (
      <div className="p-gutter-lg font-body text-body-md text-on-neutral-soft" role={error ? 'alert' : undefined}>
        {error ? `Impossible de charger le pilotage : ${error}` : 'Chargement des indicateurs de la bibliothèque...'}
        {error && <button type="button" onClick={() => void load()} className="ml-gutter-sm text-primary underline">Réessayer</button>}
      </div>
    )
  }

  const kpis = dashboard.kpis
  const cards = [
    { label: 'Adhérents inscrits', value: kpis.totalAdherents, Icon: Users },
    { label: 'Ouvrages au catalogue', value: kpis.totalOuvrages, Icon: LibraryBig },
    { label: 'Exemplaires physiques', value: kpis.totalExemplaires, Icon: BookCopy },
    { label: 'Emprunts en retard', value: kpis.empruntsEnRetard, Icon: ChartNoAxesCombined },
  ]

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-xl text-primary">Pilotage de la bibliothèque</h1>
          <p className="font-body text-body-md text-on-neutral-soft">Vue globale des ressources, des adhérents et des indicateurs.</p>
        </div>
        <div className="flex flex-wrap gap-gutter-sm">
          <button type="button" onClick={() => onNavigate('administration')} className="inline-flex items-center gap-gutter-sm px-gutter-md h-10 rounded-md bg-primary text-on-primary font-label text-label-lg">
            <Settings2 className="w-4 h-4" aria-hidden="true" /> Administration
          </button>
          <button type="button" onClick={() => onNavigate('statistiques')} className="inline-flex items-center gap-gutter-sm px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg">
            <ChartNoAxesCombined className="w-4 h-4" aria-hidden="true" /> Statistiques
          </button>
        </div>
      </section>

      <section aria-label="Indicateurs de pilotage" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        {cards.map(({ label, value, Icon }) => (
          <article key={label} className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-label text-label-md text-on-neutral-soft">{label}</h2>
              <p className="font-display text-display-lg text-primary tabular-nums">{value}</p>
            </div>
            <span className="w-10 h-10 rounded-DEFAULT bg-accent-soft text-on-accent-soft inline-flex items-center justify-center">
              <Icon className="w-5 h-5" aria-hidden="true" />
            </span>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <article className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm">
          <h2 className="font-headline text-headline-sm text-primary">État du fonds</h2>
          <p className="mt-gutter-xs font-body text-body-md text-on-neutral-soft">
            {kpis.exemplairesDisponibles} exemplaires disponibles sur {kpis.totalExemplaires} ({kpis.tauxDisponibilite.toFixed(1).replace('.', ',')} %).
          </p>
          <div className="mt-gutter-md h-3 rounded-full bg-surface-container-low overflow-hidden" role="progressbar" aria-label="Taux de disponibilité" aria-valuenow={Math.round(kpis.tauxDisponibilite)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-success" style={{ width: `${Math.min(100, Math.max(0, kpis.tauxDisponibilite))}%` }} />
          </div>
          <button type="button" onClick={() => onNavigate('exemplaires')} className="mt-gutter-md font-label text-label-md text-primary underline">Consulter les exemplaires</button>
        </article>
        <article className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm">
          <h2 className="font-headline text-headline-sm text-primary">Ouvrages les plus empruntés</h2>
          {statistics.topOuvrages.length ? (
            <ol className="mt-gutter-sm divide-y divide-outline">
              {statistics.topOuvrages.slice(0, 5).map((ouvrage, index) => (
                <li key={ouvrage.id} className="py-gutter-sm flex justify-between gap-gutter-md font-body text-body-md">
                  <span className="text-on-surface">{index + 1}. {ouvrage.titre}</span>
                  <span className="shrink-0 font-label text-label-md text-primary">{ouvrage.prets} prêts</span>
                </li>
              ))}
            </ol>
          ) : <p className="mt-gutter-sm font-body text-body-md text-on-neutral-soft">Aucun prêt enregistré.</p>}
        </article>
      </section>
    </>
  )
}
