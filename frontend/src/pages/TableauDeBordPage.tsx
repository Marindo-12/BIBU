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
import type { DashboardData, PageId, SessionUser } from '../types'

interface TableauDeBordPageProps {
  onNavigate: (page: PageId) => void
  role: SessionUser['role']
}

export function TableauDeBordPage({ onNavigate, role }: TableauDeBordPageProps) {
  const isAdmin = role === 'ADMIN'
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

  const maxY = 160
  const toY = (val: number) => 155 - Math.min(135, (val / maxY) * 135)
  const ptsEmprunts = data.serieSemaine.map((p, i) => `${80 + i * 80},${Math.round(toY(p.emprunts))}`).join(' ')
  const ptsRetours = data.serieSemaine.map((p, i) => `${80 + i * 80},${Math.round(toY(p.retours))}`).join(' ')

  return (
    <>
      {/* Quick Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <p className="font-body text-body-md text-on-neutral-soft">
          {isAdmin
            ? 'Pilotage des ressources, des comptes et des paramètres de la bibliothèque.'
            : 'Suivi du catalogue et des opérations de prêt et de retour.'}
        </p>
        <div className="flex items-center gap-gutter-sm">
          {isAdmin ? (
            <>
              <button type="button" onClick={() => onNavigate('administration')} className="inline-flex items-center gap-gutter-sm px-gutter-md h-10 rounded-md bg-surface text-primary border border-outline-strong font-label text-label-lg hover:bg-surface-container-low transition-colors duration-state-change">
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>Gérer les comptes</span>
              </button>
              <button type="button" onClick={() => onNavigate('statistiques')} className="inline-flex items-center gap-gutter-sm px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90 transition-colors duration-state-change">
                <LibraryBig className="w-4 h-4" aria-hidden="true" />
                <span>Voir les statistiques</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex items-center gap-gutter-sm px-gutter-md h-10 rounded-md bg-surface text-primary border border-outline-strong font-label text-label-lg hover:bg-surface-container-low transition-colors duration-state-change">
                <BookCheck className="w-4 h-4" aria-hidden="true" />
                <span>Enregistrer un retour</span>
              </button>
              <button type="button" onClick={() => onNavigate('emprunts-retours')} className="inline-flex items-center gap-gutter-sm px-gutter-md h-10 rounded-md bg-accent text-on-accent font-label text-label-lg hover:opacity-90 transition-colors duration-state-change">
                <BookPlus className="w-4 h-4" aria-hidden="true" />
                <span>Nouveau prêt</span>
              </button>
            </>
          )}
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
            <div className="flex items-center gap-gutter-md">
              <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-on-neutral-soft">
                <span className="w-2.5 h-2.5 rounded-full bg-accent" /> Emprunts
              </span>
              <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-on-neutral-soft">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" /> Retours
              </span>
            </div>
          </header>

          <div className="w-full pt-gutter-sm">
            <svg viewBox="0 0 600 200" className="w-full h-48 overflow-visible" role="img" aria-label="Courbe des emprunts et retours sur 7 jours">
              <g stroke="#E2E8F0" strokeWidth="1">
                <line x1="40" y1="20" x2="580" y2="20" />
                <line x1="40" y1="65" x2="580" y2="65" />
                <line x1="40" y1="110" x2="580" y2="110" />
                <line x1="40" y1="155" x2="580" y2="155" />
              </g>
              <g fill="#64748B" fontSize="11" fontFamily="Inter, sans-serif">
                <text x="10" y="24">160</text>
                <text x="10" y="69">120</text>
                <text x="16" y="114">80</text>
                <text x="16" y="159">40</text>
                {data.serieSemaine.map((p, i) => (
                  <text key={p.jour} x={65 + i * 80} y="182">{p.jour}</text>
                ))}
              </g>
              <polyline fill="none" stroke="#17324D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={ptsRetours} />
              <polyline fill="none" stroke="#0F8B8D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={ptsEmprunts} />
              <g fill="#0F8B8D">
                {data.serieSemaine.map((p, i) => (
                  <circle key={p.jour} cx={80 + i * 80} cy={Math.round(toY(p.emprunts))} r="4" />
                ))}
              </g>
            </svg>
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
