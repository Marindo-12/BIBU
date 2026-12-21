import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, ArrowDownWideNarrow, BookCopy, BookOpen, CircleCheck, RefreshCw, Users } from 'lucide-react'
import { apiGet } from '../api'
import type { StatistiquesData } from '../types'
import { BarChart, LineChart, SegmentedBar, StatTile } from '../components/charts'

type Period = '30' | '90' | '365' | 'all'
const CARD = 'rounded-2xl border border-outline bg-surface p-5 shadow-sm'

export function StatistiquesPage() {
  const [data, setData] = useState<StatistiquesData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [period, setPeriod] = useState<Period>('90')
  const [topLimit, setTopLimit] = useState(10)
  const [sortDescending, setSortDescending] = useState(true)

  const load = useCallback(async () => {
    setLoadError(null)
    try { setData(await apiGet<StatistiquesData>('/api/statistiques')) }
    catch (error) { setLoadError((error as Error).message) }
  }, [])

  useEffect(() => { void load() }, [load])

  const filteredLoans = useMemo(() => {
    if (!data) return []
    const series = data.serieEmprunts ?? []
    if (period === 'all') return series
    const days = Number(period)
    return series.slice(-days)
  }, [data, period])

  if (!data) return <div className={`${CARD} text-sm text-on-neutral-soft`} role={loadError ? 'alert' : 'status'}>
    {loadError ? `Impossible de charger les statistiques : ${loadError}` : 'Chargement des statistiques…'}
    {loadError && <button type="button" onClick={() => void load()} className="ms-3 font-semibold text-primary underline">Réessayer</button>}
  </div>

  const loanCount = filteredLoans.reduce((sum, point) => sum + point.emprunts, 0)
  const returnCount = filteredLoans.reduce((sum, point) => sum + point.retours, 0)
  const overdueCount = data.parCategorie.reduce((sum, category) => sum + (category.retards ?? 0), 0)
  const activeLoans = data.repartitionExemplaires.emprunte
  const utilization = data.totalExemplaires ? Math.round(activeLoans / data.totalExemplaires * 100) : 0
  const topBooks = [...data.topOuvrages].sort((a, b) => (a.prets - b.prets) * (sortDescending ? -1 : 1)).slice(0, topLimit).map((item) => ({
    name: item.titre.length > 28 ? `${item.titre.slice(0, 28)}…` : item.titre,
    value: item.prets,
    fullTitle: item.titre,
  })).reverse()
  const segments = [
    { key: 'disponible', name: 'Disponible', value: data.repartitionExemplaires.disponible, color: '#16845B' },
    { key: 'emprunte', name: 'Emprunté', value: data.repartitionExemplaires.emprunte, color: '#2563A6' },
    { key: 'reserve', name: 'Réservé', value: data.repartitionExemplaires.reserve, color: '#B96B12' },
    { key: 'indisponible', name: 'Indisponible', value: data.repartitionExemplaires.indisponible, color: '#9CA3AF' },
  ]
  const profileData = data.parCategorie.map((category) => ({ name: category.nomCategorie, prets: category.prets, retards: category.retards ?? 0 }))
  const number = new Intl.NumberFormat('fr-FR')

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Pilotage · activité</p><h1 className="mt-1 font-headline text-headline-xl text-primary">Statistiques</h1><p className="mt-1 text-sm text-on-neutral-soft">Suivez l’activité de prêt, l’utilisation du fonds et les indicateurs par profil.</p></div>
      <button type="button" onClick={() => void load()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-outline-strong bg-surface px-4 text-sm font-semibold text-primary hover:bg-surface-container-low"><RefreshCw size={16} aria-hidden="true" /> Actualiser</button>
    </header>

    {loadError && <div role="alert" className="rounded-xl border border-danger bg-danger-soft p-3 text-sm text-on-danger-soft">Actualisation impossible : {loadError}</div>}

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicateurs clés">
      <StatTile label="Exemplaires suivis" value={number.format(data.totalExemplaires)} icon={<BookCopy size={18} />} />
      <StatTile label="Emprunts en cours" value={number.format(activeLoans)} icon={<BookOpen size={18} />} iconBgColor="#2563A620" iconColor="#2563A6" />
      <StatTile label="Taux d’occupation" value={`${utilization}%`} icon={<Activity size={18} />} iconBgColor="#B96B1220" iconColor="#B96B12" />
      <StatTile label="Retards actifs" value={number.format(overdueCount)} icon={<AlertTriangle size={18} />} valueColor={overdueCount ? 'danger' : 'success'} iconBgColor="#B8404020" iconColor="#B84040" />
    </section>

    <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
      <article className={`${CARD} min-w-0`}>
        <header className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-headline text-lg font-bold text-primary">Évolution de la circulation</h2><p className="text-sm text-on-neutral-soft">Emprunts et retours enregistrés</p></div><label className="flex flex-col gap-1 text-xs font-semibold text-on-neutral-soft">Période<select value={period} onChange={(event) => setPeriod(event.target.value as Period)} className="h-9 rounded-lg border border-outline-strong bg-surface px-3 text-sm text-on-surface"><option value="30">30 derniers jours</option><option value="90">90 derniers jours</option><option value="365">12 derniers mois</option><option value="all">Toute la période disponible</option></select></label></header>
        {filteredLoans.length ? <LineChart data={filteredLoans.map((point) => ({ jour: new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: filteredLoans.length > 90 ? 'short' : undefined }).format(new Date(`${point.jour}T12:00:00`)), emprunts: point.emprunts, retours: point.retours }))} xKey="jour" series={[{ dataKey: 'emprunts', name: 'Emprunts', color: '#1F4D7A' }, { dataKey: 'retours', name: 'Retours', color: '#16845B' }]} height={290} showLegend showGrid showXAxis showYAxis aria-label="Évolution des emprunts et retours" /> : <div className="flex h-[290px] items-center justify-center rounded-xl bg-surface-container-low px-4 text-center text-sm text-on-neutral-soft">L’historique quotidien n’est pas encore fourni par l’API. Redémarrez le backend après sa mise à jour pour activer ce graphique.</div>}
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-on-neutral-soft"><span><strong className="text-primary">{number.format(loanCount)}</strong> emprunts sur la période</span><span><strong className="text-primary">{number.format(returnCount)}</strong> retours sur la période</span></div>
      </article>
      <article className={`${CARD} min-w-0`}>
        <header className="mb-5"><h2 className="font-headline text-lg font-bold text-primary">État du fonds</h2><p className="text-sm text-on-neutral-soft">Répartition des {number.format(data.totalExemplaires)} exemplaires</p></header>
        <SegmentedBar segments={segments} variant="tall" showLabels showTooltip totalLabel="exemplaires" aria-label="Répartition des exemplaires par statut" />
        <ul className="mt-5 space-y-3">{segments.map((segment) => <li key={segment.key} className="flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2 text-on-neutral-soft"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: segment.color }} />{segment.name}</span><strong className="tabular-nums text-on-surface">{number.format(segment.value)} <span className="font-normal text-on-neutral-soft">({data.totalExemplaires ? Math.round(segment.value / data.totalExemplaires * 100) : 0}%)</span></strong></li>)}</ul>
      </article>
    </section>

    <section className="grid gap-5 xl:grid-cols-2">
      <article className={`${CARD} min-w-0`}>
        <header className="mb-3 flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-headline text-lg font-bold text-primary">Ouvrages les plus empruntés</h2><p className="text-sm text-on-neutral-soft">Classement global du catalogue</p></div><div className="flex items-center gap-2"><label className="sr-only" htmlFor="stats-top-limit">Nombre d’ouvrages affichés</label><select id="stats-top-limit" value={topLimit} onChange={(event) => setTopLimit(Number(event.target.value))} className="h-9 rounded-lg border border-outline-strong bg-surface px-2 text-sm text-on-surface"><option value={5}>Top 5</option><option value={10}>Top 10</option></select><button type="button" onClick={() => setSortDescending((value) => !value)} aria-label={sortDescending ? 'Classer du plus au moins emprunté' : 'Classer du moins au plus emprunté'} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline-strong text-primary"><ArrowDownWideNarrow size={16} aria-hidden="true" /></button></div></header>
        {topBooks.length ? <BarChart data={topBooks} xKey="name" series={[{ dataKey: 'value', name: 'Emprunts', color: '#1F4D7A' }]} height={Math.max(240, topBooks.length * 38)} layout="horizontal" showLegend={false} showGrid showXAxis showYAxis xDomain={[0, 'auto']} maxBarThickness={20} yAxisWidth={170} aria-label="Classement des ouvrages les plus empruntés" tooltipFormatter={(value) => [number.format(value), 'emprunts']} /> : <p className="py-10 text-center text-sm text-on-neutral-soft">Aucun emprunt enregistré.</p>}
      </article>
      <article className={`${CARD} min-w-0`}>
        <header className="mb-3"><h2 className="font-headline text-lg font-bold text-primary">Activité par profil</h2><p className="text-sm text-on-neutral-soft">Volume de prêts et retards en cours</p></header>
        {profileData.length ? <BarChart data={profileData.map((point) => ({ name: point.name, value: point.prets, retards: point.retards }))} xKey="name" series={[{ dataKey: 'value', name: 'Emprunts', color: '#2563A6' }, { dataKey: 'retards', name: 'Retards actifs', color: '#B84040' }]} height={Math.max(240, profileData.length * 48)} layout="vertical" showLegend showGrid showXAxis showYAxis maxBarThickness={28} aria-label="Emprunts et retards par catégorie de profil" tooltipFormatter={(value) => [number.format(value), '']} /> : <p className="py-10 text-center text-sm text-on-neutral-soft">Aucune catégorie active.</p>}
      </article>
    </section>

    <section className={`${CARD} overflow-hidden !p-0`}>
      <header className="flex items-center gap-3 border-b border-outline px-5 py-4"><span className="rounded-xl bg-success-soft p-2 text-on-success-soft"><CircleCheck size={18} aria-hidden="true" /></span><div><h2 className="font-headline text-lg font-bold text-primary">Détail des catégories</h2><p className="text-sm text-on-neutral-soft">Indicateurs de circulation et de retard par profil d’adhérent</p></div><Users className="ms-auto text-on-neutral-soft" size={19} aria-hidden="true" /></header>
      <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-start text-sm"><thead className="bg-surface-container-low text-xs font-semibold text-on-neutral-soft"><tr><th className="px-5 py-3">Catégorie</th><th className="px-5 py-3">Emprunts cumulés</th><th className="px-5 py-3">Retards actifs</th><th className="px-5 py-3">Taux de retard</th></tr></thead><tbody className="divide-y divide-outline">{data.parCategorie.map((category) => <tr key={category.id} className="hover:bg-background"><td className="px-5 py-3 font-semibold text-on-surface">{category.nomCategorie}</td><td className="px-5 py-3 tabular-nums">{number.format(category.prets)}</td><td className={`px-5 py-3 tabular-nums ${(category.retards ?? 0) ? 'font-semibold text-danger' : 'text-on-neutral-soft'}`}>{number.format(category.retards ?? 0)}</td><td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${category.enAlerte ? 'bg-danger-soft text-on-danger-soft' : 'bg-success-soft text-on-success-soft'}`}>{category.tauxRetard}</span></td></tr>)}</tbody></table></div>
    </section>
  </div>
}
