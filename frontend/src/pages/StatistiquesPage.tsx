import { useCallback, useEffect, useState } from 'react'
import { apiGet } from '../api'
import type { StatistiquesData } from '../types'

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

  const maxPrets = Math.max(...data.topOuvrages.map((t) => t.prets), 1)
  const circ = 339.29 // 2 * pi * 54
  const total = data.totalExemplaires
  const pourcentage = (nombre: number) => total > 0 ? (nombre / total) * 100 : 0
  const disponiblePct = pourcentage(data.repartitionExemplaires.disponible)
  const empruntePct = pourcentage(data.repartitionExemplaires.emprunte)
  const reservePct = pourcentage(data.repartitionExemplaires.reserve)
  const indisponiblePct = pourcentage(data.repartitionExemplaires.indisponible)
  const d1 = (disponiblePct / 100) * circ
  const d2 = (empruntePct / 100) * circ
  const d3 = (reservePct / 100) * circ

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
          <div className="flex flex-col gap-gutter-md">
            {data.topOuvrages.map((item, idx) => {
              const pct = Math.round((item.prets / maxPrets) * 92)
              return (
                <div key={item.id} className="flex flex-col gap-gutter-xs">
                  <div className="flex justify-between font-label text-label-md">
                    <span>{item.titre}</span>
                    <span className="tabular-nums text-primary">{item.prets} prêts</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className={`h-full rounded-full ${idx < 2 ? 'bg-accent' : 'bg-primary'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </article>

        <article className="lg:col-span-5 bg-surface border border-outline rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <header>
            <h2 className="font-headline text-headline-sm text-primary">Répartition des exemplaires</h2>
            <p className="font-label text-label-md text-on-neutral-soft">
              Taux d&apos;occupation du fonds ({data.totalExemplaires} copies suivies)
            </p>
          </header>
          <div className="flex flex-wrap items-center justify-around gap-gutter-lg py-gutter-sm">
            <svg width="148" height="148" viewBox="0 0 148 148" role="img" aria-label="Répartition des exemplaires par statut">
              <circle cx="74" cy="74" r="54" fill="none" stroke="#E2E8F0" strokeWidth="20" />
              <circle
                cx="74"
                cy="74"
                r="54"
                fill="none"
                stroke="#16845B"
                strokeWidth="20"
                strokeDasharray={`${d1} ${circ}`}
                transform="rotate(-90 74 74)"
              />
              <circle
                cx="74"
                cy="74"
                r="54"
                fill="none"
                stroke="#2563A6"
                strokeWidth="20"
                strokeDasharray={`${d2} ${circ}`}
                strokeDashoffset={-d1}
                transform="rotate(-90 74 74)"
              />
              <circle
                cx="74"
                cy="74"
                r="54"
                fill="none"
                stroke="#B96B12"
                strokeWidth="20"
                strokeDasharray={`${d3} ${circ}`}
                strokeDashoffset={-(d1 + d2)}
                transform="rotate(-90 74 74)"
              />
              <text x="74" y="70" textAnchor="middle" fill="#17324D" fontSize="18" fontWeight="700" fontFamily="Manrope, sans-serif">
                {disponiblePct.toFixed(1).replace('.', ',')}%
              </text>
              <text x="74" y="88" textAnchor="middle" fill="#64748B" fontSize="11" fontFamily="Inter, sans-serif">
                Disponibles
              </text>
            </svg>
            <ul className="flex flex-col gap-gutter-sm font-label text-label-md">
              <li className="flex items-center gap-gutter-sm">
                <span className="w-3 h-3 rounded-full bg-success" /> Disponible ({disponiblePct.toFixed(1).replace('.', ',')} %)
              </li>
              <li className="flex items-center gap-gutter-sm">
                <span className="w-3 h-3 rounded-full bg-info" /> Emprunté ({empruntePct.toFixed(1).replace('.', ',')} %)
              </li>
              <li className="flex items-center gap-gutter-sm">
                <span className="w-3 h-3 rounded-full bg-warning" /> Réservé ({reservePct.toFixed(1).replace('.', ',')} %)
              </li>
              <li className="flex items-center gap-gutter-sm">
                <span className="w-3 h-3 rounded-full bg-outline-strong" /> Indisponible ({indisponiblePct.toFixed(1).replace('.', ',')} %)
              </li>
            </ul>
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
