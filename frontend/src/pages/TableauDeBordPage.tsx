import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeftRight,
  BookCheck,
  BookCopy,
  BookPlus,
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
    return (
      <div className="p-gutter-lg font-body text-body-md text-on-neutral-soft" role={loadError ? 'alert' : undefined}>
        {loadError ? `Impossible de charger le tableau de bord : ${loadError}` : 'Chargement du tableau de bord...'}
        {loadError && (
          <button type="button" onClick={load} className="ml-gutter-sm text-primary underline">
            Réessayer
          </button>
        )}
      </div>
    )
  }

  // Transform data for LineChart
  const chartData = data.serieSemaine.map((p) => ({
    jour: p.jour,
    emprunts: p.emprunts,
    retours: p.retours,
  }))

  return (
    <>
      {/* Quick Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <p className="font-body text-body-md text-on-neutral-soft">
          Suivi du catalogue et des opérations de prêt et de retour.
        </p>
        <div className="flex items-center gap-gutter-sm">
          <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex items-center gap-gutter-sm px-gutter-md h-10 rounded-md bg-surface text-primary border border-outline-strong font-label text-label-lg hover:bg-surface-container-low transition-colors duration-state-change">
            <BookCheck className="w-4 h-4" aria-hidden="true" />
            <span>Enregistrer un retour</span>
          </button>
          <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex items-center gap-gutter-sm px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90 transition-colors duration-state-change">
            <BookPlus className="w-4 h-4" aria-hidden="true" />
            <span>Nouveau prêt</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <section aria-label="Indicateurs clés" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
        <article className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-on-neutral-soft">Ouvrages au catalogue</h2>
            <span className="w-9 h-9 rounded-DEFAULT bg-accent-soft text-on-accent-soft inline-flex items-center justify-center">
              <LibraryBig className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className="font-display text-display-lg text-primary tabular-nums">{data.kpis.totalOuvrages}</p>
            <span className="font-label text-label-sm bg-success-soft text-on-success-soft px-gutter-sm py-gutter-xs rounded-full">
              Actifs
            </span>
          </div>
        </article>

        <article className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-on-neutral-soft">Exemplaires disponibles</h2>
            <span className="w-9 h-9 rounded-DEFAULT bg-success-soft text-on-success-soft inline-flex items-center justify-center">
              <BookCopy className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className="font-display text-display-lg text-primary tabular-nums">
              {data.kpis.exemplairesDisponibles} / {data.kpis.totalExemplaires}
            </p>
            <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">
              {data.kpis.tauxDisponibilite.toString().replace('.', ',')} % du fonds
            </span>
          </div>
        </article>

        <article className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-on-neutral-soft">Emprunts en cours</h2>
            <span className="w-9 h-9 rounded-DEFAULT bg-info-soft text-on-info-soft inline-flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className="font-display text-display-lg text-primary tabular-nums">{data.kpis.empruntsEnCours}</p>
            <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">Circulation active</span>
          </div>
        </article>

        <article className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm h-full">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-on-neutral-soft">Emprunts en retard</h2>
            <span className="w-9 h-9 rounded-DEFAULT bg-danger-soft text-on-danger-soft inline-flex items-center justify-center">
              <CalendarClock className="w-4 h-4" aria-hidden="true" />
            </span>
          </header>
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <p className="font-display text-display-lg text-danger tabular-nums">{data.kpis.empruntsEnRetard}</p>
            <span className="font-label text-label-sm bg-danger-soft text-on-danger-soft px-gutter-sm py-gutter-xs rounded-full">
              {data.kpis.empruntsEnRetard > 0 ? 'Action requise' : 'À jour'}
            </span>
          </div>
        </article>
      </section>

      {/* Chart + Reservations to Pick Up */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <article className="lg:col-span-7 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-primary">Évolution des emprunts et retours</h2>
              <p className="font-label text-label-md text-on-neutral-soft">Activité des 7 derniers jours</p>
            </div>
          </header>

          <div className="w-full pt-gutter-sm">
            <LineChart
              data={chartData}
              xKey="jour"
              series={[
                { dataKey: 'emprunts', name: 'Emprunts', color: '#0F8B8D' },
                { dataKey: 'retours', name: 'Retours', color: '#17324D' },
              ]}
              height={260}
              showLegend={true}
              showGrid={true}
              showXAxis={true}
              showYAxis={true}
              aria-label="Courbe des emprunts et retours sur 7 jours"
              tooltipFormatter={(value) => [value.toLocaleString('fr-FR'), '']}
            />
          </div>
        </article>

        <article className="lg:col-span-5 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-primary">Réservations à retirer (48 h)</h2>
              <p className="font-label text-label-md text-on-neutral-soft">Exemplaires attribués en attente au guichet</p>
            </div>
            <button type="button" onClick={() => onNavigate('reservations')} className="font-label text-label-md text-primary hover:underline">
              Tout voir
            </button>
          </header>

          <ul className="divide-y divide-outline">
            {data.reservationsPrets.length === 0 && (
              <li className="py-gutter-md font-body text-body-md text-on-neutral-soft">Aucune réservation à retirer actuellement.</li>
            )}
            {data.reservationsPrets.map((r) => (
              <li key={r.id} className="py-gutter-sm flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col">
                  <span className="font-label text-label-lg text-on-surface">{r.titreOuvrage}</span>
                  <span className="font-label text-label-md text-on-neutral-soft">
                    {r.adherentNom} • {r.codeBarres}
                  </span>
                </div>
                <span
                  className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full tabular-nums shrink-0 ${
                    r.heuresRestantes <= 12 ? 'bg-warning-soft text-on-warning-soft' : 'bg-accent-soft text-on-accent-soft'
                  }`}
                >
                  Expire dans {r.heuresRestantes} h
                </span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      {/* Overdue Loans Table & Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <article className="lg:col-span-8 bg-surface border border-outline rounded-md shadow-sm overflow-hidden">
          <header className="p-gutter-lg border-b border-outline flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-sm text-primary">Emprunts en retard à traiter</h2>
              <p className="font-label text-label-md text-on-neutral-soft">Calculés automatiquement selon la date de retour prévue (RG31, RG48)</p>
            </div>
            <button type="button" onClick={() => onNavigate('emprunts-retours')} className="font-label text-label-md text-primary hover:underline">
              Gérer les retours
            </button>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline">
                <tr>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Adhérent</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Ouvrage &amp; Exemplaire</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Échéance</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-md text-primary">Retard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {data.overdueLoans.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-gutter-lg px-gutter-md font-body text-body-md text-on-neutral-soft text-center">
                      Aucun emprunt en retard.
                    </td>
                  </tr>
                )}
                {data.overdueLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-background transition-colors duration-state-change">
                    <td className="py-gutter-md px-gutter-md">
                      <div className="flex flex-col">
                        <span className="font-label text-label-lg text-on-surface">{loan.adherentNom}</span>
                        <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">{loan.numeroInscription}</span>
                      </div>
                    </td>
                    <td className="py-gutter-md px-gutter-md">
                      <div className="flex flex-col">
                        <span className="font-body text-body-md text-on-surface">{loan.titreOuvrage}</span>
                        <span className="font-label text-label-sm text-on-neutral-soft tabular-nums">{loan.codeBarres}</span>
                      </div>
                    </td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-md text-on-neutral-soft tabular-nums">
                      {new Date(loan.dateRetourPrevue).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="py-gutter-md px-gutter-md">
                      <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-danger-soft text-on-danger-soft font-label text-label-sm tabular-nums">
                        <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" /> {loan.joursRetard} jours
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="lg:col-span-4 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-primary">Activité récente</h2>
          <ul className="flex flex-col gap-gutter-md">
            {data.activites.slice(0, 5).map((act) => (
              <li key={act.id} className="flex items-start gap-gutter-sm">
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    act.type === 'RETOUR'
                      ? 'bg-success-soft text-on-success-soft'
                      : act.type === 'EMPRUNT'
                        ? 'bg-info-soft text-on-info-soft'
                        : 'bg-accent-soft text-on-accent-soft'
                  }`}
                >
                  {act.type === 'RETOUR' ? (
                    <BookCheck className="w-4 h-4" aria-hidden="true" />
                  ) : act.type === 'EMPRUNT' ? (
                    <BookPlus className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
                <div className="flex flex-col">
                  <span className="font-body text-body-md text-on-surface">{act.titre}</span>
                  <span className="font-label text-label-sm text-on-neutral-soft">
                    {act.heure} • {act.detail}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </>
  )
}
