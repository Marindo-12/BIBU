import { useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, Bookmark, Clock3, CheckCircle2, Download } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { apiGet, apiPatch, apiDownloadPdf } from '../api'
import type { PortailAdherentData } from '../types'

export function AdherentReservationsPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<PortailAdherentData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = async () => {
    try {
      setData(await apiGet<PortailAdherentData>('/api/portail'))
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function annuler(id: number) {
    setError(null)
    setNotice(null)
    try {
      await apiPatch(`/api/reservations/${id}/annuler`)
      await load()
      window.dispatchEvent(new Event('bibu:reservation-updated'))
      setNotice('Réservation annulée.')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  if (!data) {
    return <div className="rounded-2xl border border-outline bg-surface p-6 text-sm text-on-neutral-soft">{error ?? 'Chargement des réservations…'}</div>
  }

  const stats = data.statistiques
  const reservations = data.mesReservations

  return (
    <div className="space-y-6">
      <header>
        <button type="button" onClick={() => navigate('/portail-adherent')} className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-primary">
          <ArrowLeft size={16} /> Tableau de bord
        </button>
        <p className="text-xs font-bold uppercase tracking-widest text-accent">Circulation</p>
        <h1 className="mt-1 text-2xl font-bold text-primary">Mes réservations</h1>
      </header>

      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-danger bg-danger-soft p-4 text-sm text-on-danger-soft"><AlertCircle size={18} />{error}</div>}
      {notice && <div role="status" className="flex items-center gap-2 rounded-xl border border-success bg-success-soft p-4 text-sm text-on-success-soft"><CheckCircle2 size={18} />{notice}</div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Réservations actives', value: stats.reservationsActives, icon: Bookmark },
          { label: 'Prêtes à retirer', value: stats.reservationsPretes, icon: CheckCircle2 },
          { label: 'Expirées', value: stats.reservationsExpirees, icon: Clock3 },
          { label: 'Annulées', value: stats.reservationsAnnulees, icon: AlertCircle },
        ].map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-2xl border border-outline bg-surface p-5">
            <div className="flex items-center justify-between"><span className="text-xs font-semibold text-on-neutral-soft">{label}</span><Icon size={18} className="text-primary" /></div>
            <p className="mt-3 text-3xl font-bold tabular-nums text-primary">{value}</p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-outline bg-surface shadow-sm">
        <header className="border-b border-outline px-5 py-4">
          <h2 className="text-lg font-bold text-primary">Historique des réservations</h2>
        </header>
        {reservations.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-on-neutral-soft">Aucune réservation.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-surface-container-low text-xs font-semibold text-on-neutral-soft"><tr><th className="px-5 py-3">Ouvrage</th><th className="px-4 py-3">Certificat</th><th className="px-4 py-3">Statut</th><th className="px-4 py-3">Exemplaire</th><th className="px-4 py-3">Temps / rang</th><th className="px-5 py-3 text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-outline">
                {reservations.map((reservation) => (
                  <tr key={reservation.id}>
                    <td className="px-5 py-4 font-semibold text-on-surface">{reservation.titreOuvrage}</td>
                    <td className="px-4 py-4"><span className="font-mono text-xs font-bold tracking-wide text-primary">{reservation.codeCertificat}</span></td>
                    <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${reservation.statutReservation === 'DISPONIBLE' ? 'bg-success-soft text-on-success-soft' : reservation.statutReservation === 'EN_ATTENTE' ? 'bg-warning-soft text-on-warning-soft' : 'bg-surface-container-low text-on-neutral-soft'}`}>{reservation.statutReservation}</span></td>
                    <td className="px-4 py-4 text-sm text-on-neutral-soft">{reservation.codeBarresAttribue || '—'}</td>
                    <td className="px-4 py-4 text-sm text-on-neutral-soft">{reservation.statutReservation === 'DISPONIBLE' ? `${Math.max(0, reservation.heuresRestantes ?? 0)} h restantes` : reservation.statutReservation === 'EN_ATTENTE' ? `Rang ${reservation.rangFifo}` : '—'}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void apiDownloadPdf(
                            `/api/reservations/${reservation.id}/certificat?copie=ADHERENT`,
                            `reservation-${reservation.codeCertificat}-adherent.pdf`,
                          )}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-outline px-3 text-xs font-semibold text-primary"
                        >
                          <Download className="h-3.5 w-3.5" /> PDF
                        </button>
                        {reservation.statutReservation === 'EN_ATTENTE' || reservation.statutReservation === 'DISPONIBLE'
                          ? <button type="button" onClick={() => void annuler(reservation.id)} className="h-9 rounded-lg border border-danger px-3 text-xs font-semibold text-danger">Annuler</button>
                          : <span className="text-xs text-on-neutral-soft">Clôturée</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
