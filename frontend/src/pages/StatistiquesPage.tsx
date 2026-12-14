import { useCallback, useEffect, useState } from 'react'
import { apiGet } from '../api'
import type { StatistiquesData } from '../types'
import { BarChart, SegmentedBar } from '../components/charts'

export function StatistiquesPage() {
  const [data, setData] = useState<StatistiquesData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoadError(null)
    try {
      setData(await apiGet<StatistiquesData>('/api/statistiques'))
    } catch (error) {
      setLoadError((error as Error).message)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  if (!data) {
    return (
      <div className="p-gutter-lg font-body text-body-md text-on-neutral-soft" role={loadError ? 'alert' : undefined}>
        {loadError ? `Impossible de charger les statistiques : ${loadError}` : 'Chargement des statistiques...'}
        {loadError && (
          <button type="button" onClick={load} className="ml-gutter-sm text-primary underline">
            Réessayer
          </button>
        )}
      </div>
    )
  }

  // Transform data for charts
  const topOuvragesData = data.topOuvrages.slice(0, 10).map((item) => ({
    name: item.titre.length > 30 ? item.titre.substring(0, 30) + '…' : item.titre,
    value: item.prets,
    fullTitle: item.titre,
  })).reverse(); // Reverse for horizontal bar chart (largest at top)

  const repartitionSegments = [
    { key: 'disponible', name: 'Disponible', value: data.repartitionExemplaires.disponible, color: '#16845B' },
    { key: 'emprunte', name: 'Emprunté', value: data.repartitionExemplaires.emprunte, color: '#2563A6' },
    { key: 'reserve', name: 'Réservé', value: data.repartitionExemplaires.reserve, color: '#B96B12' },
    { key: 'indisponible', name: 'Indisponible', value: data.repartitionExemplaires.indisponible, color: '#9CA3AF' },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <p className="font-body text-body-md text-on-neutral-soft">
          Statistiques globales du fonds documentaire et des emprunts enregistrés.
        </p>
      </div>

      {/* Top Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <article className="lg:col-span-7 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-headline text-headline-sm text-primary">Top des ouvrages empruntés</h2>
            <p className="font-label text-label-md text-on-neutral-soft">Nombre cumulé d&apos;emprunts</p>
          </header>
          <div className="w-full">
            <BarChart
              data={topOuvragesData}
              xKey="name"
              series={[
                { dataKey: 'value', name: 'Prêts', color: '#1F4D7A' },
              ]}
              height={380}
              layout="horizontal"
              showLegend={false}
              showGrid={true}
              showXAxis={true}
              showYAxis={true}
              xDomain={[0, 'auto']}
              maxBarThickness={20}
              yAxisWidth={200}
              xAxisHeight={40}
              aria-label="Top 10 des ouvrages les plus empruntés"
              tooltipFormatter={(value) => [value.toLocaleString('fr-FR'), 'prêts']}
            />
          </div>
        </article>

        <article className="lg:col-span-5 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-headline text-headline-sm text-primary">Répartition des exemplaires</h2>
            <p className="font-label text-label-md text-on-neutral-soft">
              Taux d&apos;occupation du fonds ({data.totalExemplaires} copies suivies)
            </p>
          </header>
          <div className="w-full">
            <SegmentedBar
              segments={repartitionSegments}
              variant="tall"
              showLabels={true}
              showTooltip={true}
              totalLabel="exemplaires"
              aria-label="Répartition des exemplaires par statut"
            />
          </div>
        </article>
      </section>

      <section className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between">
          <div>
            <h2 className="font-headline text-headline-sm text-primary">Répartition des emprunts par catégorie de profil</h2>
            <p className="font-label text-label-md text-on-neutral-soft">Comparaison des emprunts actifs et du taux de retard</p>
          </div>
        </header>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          {data.parCategorie.map((cat) => (
            <div key={cat.id} className="p-gutter-md rounded-DEFAULT bg-background border border-outline flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-neutral-soft">{cat.nomCategorie}</span>
              <span className="font-display text-headline-lg text-primary tabular-nums">{cat.prets} prêts</span>
              <span className={`font-label text-label-sm ${cat.enAlerte ? 'text-on-danger-soft' : 'text-on-success-soft'}`}>
                {cat.tauxRetard} de retards
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
