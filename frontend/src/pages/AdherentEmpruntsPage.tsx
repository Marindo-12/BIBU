import { useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, BookOpen, CalendarClock, CheckCircle2, Download } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { apiGet, apiPatch, apiDownloadPdf } from '../api'
import type { PortailAdherentData, AdherentEmpruntResume } from '../types'

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function AdherentEmpruntsPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<PortailAdherentData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [renewingId, setRenewingId] = useState<number | null>(null)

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

  async function prolonger(emprunt: AdherentEmpruntResume) {
    setRenewingId(emprunt.id)
    setError(null)
    setNotice(null)
    try {
      const result = await apiPatch<{ dateRetourPrevue: string }>(`/api/emprunts/${emprunt.id}/prolonger`)
      await load()
      setNotice(`Échéance prolongée jusqu’au ${formatDate(result.dateRetourPrevue)} pour « ${emprunt.titreOuvrage} ».`)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setRenewingId(null)
    }
  }

  if (!data) {
    return <div className="rounded-2xl border border-outline bg-surface p-6 text-sm text-on-neutral-soft">{error ?? 'Chargement des emprunts…'}</div>
  }

  const stats = data.statistiques

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <button type="button" onClick={() => navigate('/portail-adherent')} className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-primary">
            <ArrowLeft size={16} /> Tableau de bord
          </button>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">Circulation</p>
          <h1 className="mt-1 text-2xl font-bold text-primary">Mes emprunts</h1>
        </div>
      </header>

      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-danger bg-danger-soft p-4 text-sm text-on-danger-soft"><AlertCircle size={18} />{error}</div>}
      {notice && <div role="status" className="flex items-center gap-2 rounded-xl border border-success bg-success-soft p-4 text-sm text-on-success-soft"><CheckCircle2 size={18} />{notice}</div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Emprunts en cours', value: stats.empruntsEnCours, icon: BookOpen },
          { label: 'Emprunts retournés', value: stats.empruntsRetournes, icon: CheckCircle2 },
          { label: 'Total historique', value: stats.empruntsTotal, icon: CalendarClock },
          { label: 'Emprunts en retard', value: stats.empruntsEnRetard, icon: AlertCircle },
        ].map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-2xl border border-outline bg-surface p-5">
            <div className="flex items-center justify-between"><span className="text-xs font-semibold text-on-neutral-soft">{label}</span><Icon size={18} className="text-primary" /></div>
            <p className="mt-3 text-3xl font-bold tabular-nums text-primary">{value}</p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-outline bg-surface shadow-sm">
        <header className="border-b border-outline px-5 py-4">
          <h2 className="text-lg font-bold text-primary">Prêts actuellement en cours</h2>
        </header>
        {data.mesEmprunts.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-on-neutral-soft">Aucun emprunt en cours.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-surface-container-low text-xs font-semibold text-on-neutral-soft">
                <tr><th className="px-5 py-3">Ouvrage</th><th className="px-4 py-3">Certificat</th><th className="px-4 py-3">Exemplaire</th><th className="px-4 py-3">Échéance</th><th className="px-4 py-3">Statut</th><th className="px-5 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {data.mesEmprunts.map((emprunt) => (
                  <tr key={emprunt.id}>
                    <td className="px-5 py-4 font-semibold text-on-surface">{emprunt.titreOuvrage}</td>
                    <td className="px-4 py-4 font-mono text-xs font-bold text-primary">{emprunt.codeCertificat}</td>
                    <td className="px-4 py-4 text-sm text-on-neutral-soft">{emprunt.codeBarres}</td>
                    <td className={`px-4 py-4 text-sm ${emprunt.estEnRetard ? 'font-semibold text-danger' : 'text-on-surface'}`}>{formatDate(emprunt.dateRetourPrevue)}</td>
                    <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${emprunt.estEnRetard ? 'bg-danger-soft text-danger' : 'bg-success-soft text-on-success-soft'}`}>{emprunt.estEnRetard ? `Retard ${emprunt.joursRetard} j` : 'Dans les délais'}</span></td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void apiDownloadPdf(
                            `/api/emprunts/${emprunt.id}/certificat?copie=ADHERENT`,
                            `emprunt-${emprunt.codeCertificat}-adherent.pdf`,
                          )}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-outline px-3 text-xs font-semibold text-primary"
                        >
                          <Download className="h-3.5 w-3.5" /> PDF
                        </button>
                        <button type="button" disabled={renewingId === emprunt.id} onClick={() => void prolonger(emprunt)} className="h-9 rounded-lg border border-outline-strong px-3 text-xs font-semibold text-primary disabled:opacity-40">{renewingId === emprunt.id ? 'Prolongation…' : 'Prolonger'}</button>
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
