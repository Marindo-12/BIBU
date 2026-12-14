import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BookCopy, ChartNoAxesCombined, LibraryBig, Settings2, Users } from 'lucide-react'
import { apiGet } from '../api'
import type { DashboardData, PageId, StatistiquesData } from '../types'

interface AdminDashboardPageProps {
  onNavigate: (page: PageId) => void
}

// Un seul état à la fois : impossible d'être "prêt" sans données
type DashboardState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; dashboard: DashboardData; statistics: StatistiquesData }

// À aligner sur les couleurs de votre thème Tailwind
const COLORS = { primary: '#1e3a5f', available: '#16a34a', unavailable: '#dc2626', grid: '#e5e7eb' }

const CARD = 'bg-surface border border-outline rounded-xl p-gutter-lg shadow-sm'
const format = new Intl.NumberFormat('fr-FR')

function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <article className={`${CARD} min-w-0`}>
      <h2 className="font-headline text-headline-sm text-primary">{title}</h2>
      <p className="mb-gutter-md font-body text-body-md text-on-neutral-soft">{subtitle}</p>
      {children}
    </article>
  )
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
    return (
      <div role="status" aria-label="Chargement des indicateurs" className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-md animate-pulse">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-xl bg-surface-container-low" />)}
        <div className="col-span-2 h-80 rounded-xl bg-surface-container-low" />
        <div className="col-span-2 h-80 rounded-xl bg-surface-container-low" />
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div role="alert" className={`${CARD} font-body text-body-md text-on-neutral-soft`}>
        Impossible de charger le pilotage : {state.message}
        <button
          type="button"
          onClick={() => { setState({ status: 'loading' }); void load() }}
          className="ml-gutter-sm text-primary underline"
        >
          Réessayer
        </button>
      </div>
    )
  }

  const { kpis } = state.dashboard
  const top = state.statistics.topOuvrages.slice(0, 5)
  const stock = [
    { name: 'Disponibles', value: kpis.exemplairesDisponibles, fill: COLORS.available },
    { name: 'Indisponibles', value: Math.max(0, kpis.totalExemplaires - kpis.exemplairesDisponibles), fill: COLORS.unavailable },
  ]
  const indisponibles = stock[1].value
  const late = kpis.empruntsEnRetard
  const perBook = kpis.totalOuvrages > 0 ? (kpis.totalExemplaires / kpis.totalOuvrages).toFixed(1).replace('.', ',') : '0'
  const cards = [
    { label: 'Adhérents inscrits', value: kpis.totalAdherents, Icon: Users, details: [{ text: 'Comptes enregistrés', good: true }] },
    { label: 'Ouvrages au catalogue', value: kpis.totalOuvrages, Icon: LibraryBig, details: [{ text: `${perBook} exemplaires par ouvrage`, good: true }] },
    {
      label: 'Exemplaires physiques', value: kpis.totalExemplaires, Icon: BookCopy,
      details: [
        { text: `${format.format(kpis.exemplairesDisponibles)} disponibles`, good: true },
        { text: `${format.format(indisponibles)} indisponibles`, good: false },
      ],
    },
    {
      label: 'Emprunts en retard', value: late, Icon: ChartNoAxesCombined, alert: late > 0,
      details: [{ text: late > 0 ? 'Relances à prévoir' : 'Aucun retard', good: late === 0 }],
    },
  ]

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-xl text-primary">Pilotage de la bibliothèque</h1>
          <p className="font-body text-body-md text-on-neutral-soft">Vue globale des ressources, des adhérents et des emprunts.</p>
        </div>
        <div className="flex flex-wrap gap-gutter-sm">
          <button type="button" onClick={() => onNavigate('administration')} className="inline-flex items-center gap-gutter-sm h-10 px-gutter-md rounded-lg border border-outline text-primary font-label text-label-lg">
            <Settings2 className="w-4 h-4" aria-hidden="true" /> Administration
          </button>
          <button type="button" onClick={() => onNavigate('statistiques')} className="inline-flex items-center gap-gutter-sm h-10 px-gutter-md rounded-lg bg-accent text-on-accent font-label text-label-lg">
            <ChartNoAxesCombined className="w-4 h-4" aria-hidden="true" /> Statistiques
          </button>
        </div>
      </section>

      <section aria-label="Indicateurs de pilotage" className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        {cards.map(({ label, value, Icon, details, alert }) => (
          <article key={label} className={`${CARD} border-l-4 ${alert ? 'border-l-danger' : 'border-l-success'}`}>
            <div className="flex items-start justify-between gap-gutter-sm">
              <h2 className="font-label text-label-md text-on-neutral-soft">{label}</h2>
              <span className={`w-10 h-10 shrink-0 rounded-lg inline-flex items-center justify-center ${alert ? 'bg-danger-soft text-on-danger-soft' : 'bg-accent-soft text-on-accent-soft'}`}>
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
            </div>
            <p className={`font-display text-display-lg tabular-nums ${alert ? 'text-danger' : 'text-primary'}`}>
              {format.format(value)}
            </p>
            <ul className="flex flex-wrap gap-x-gutter-md font-label text-label-md">
              {details.map((d) => (
                <li key={d.text} className={d.good ? 'text-success' : 'text-danger'}>● {d.text}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-5 gap-gutter-lg">
        <div className="lg:col-span-2 min-w-0 grid">
          <ChartCard title="État du fonds" subtitle="Répartition des exemplaires">
            {kpis.totalExemplaires > 0 ? (
              <>
                <div className="relative h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={stock} dataKey="value" nameKey="name" innerRadius="70%" outerRadius="95%" paddingAngle={2} />
                      <Tooltip formatter={(value) => format.format(Number(value))} wrapperStyle={{ zIndex: 10 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="font-display text-headline-xl text-primary">{Math.round(kpis.tauxDisponibilite)} %</span>
                    <span className="font-label text-label-md text-on-neutral-soft">disponibles</span>
                  </div>
                </div>
                <ul className="flex justify-center gap-gutter-md font-label text-label-md text-on-surface">
                  {stock.map((item) => (
                    <li key={item.name} className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: item.fill }} />
                      {item.name} : {format.format(item.value)}
                    </li>
                  ))}
                </ul>
              </>
            ) : <p className="font-body text-body-md text-on-neutral-soft">Aucun exemplaire enregistré.</p>}
            <button type="button" onClick={() => onNavigate('exemplaires')} className="mt-gutter-md font-label text-label-md text-primary underline">
              Consulter les exemplaires
            </button>
          </ChartCard>
        </div>

        <div className="lg:col-span-3 min-w-0 grid">
          <ChartCard title="Ouvrages les plus empruntés" subtitle="Top 5 par nombre de prêts">
            {top.length ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={top} layout="vertical" margin={{ right: 16 }}>
                    <CartesianGrid horizontal={false} stroke={COLORS.grid} />
                    <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis
                      type="category"
                      dataKey="titre"
                      width={140}
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                      tickFormatter={(titre: string) => (titre.length > 20 ? `${titre.slice(0, 19)}…` : titre)}
                    />
                    <Tooltip formatter={(value) => [format.format(Number(value)), 'Prêts']} cursor={{ fill: COLORS.grid, opacity: 0.4 }} />
                    <Bar dataKey="prets" fill={COLORS.primary} radius={[0, 4, 4, 0]} barSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="font-body text-body-md text-on-neutral-soft">Aucun prêt enregistré.</p>}
          </ChartCard>
        </div>
      </section>
    </>
  )
}