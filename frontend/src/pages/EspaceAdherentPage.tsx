import { useState, useEffect, type ReactNode } from 'react'
import { apiGet, apiPatch, apiPost } from '../api'
import { AlertCircle, Bell, Bookmark, BookOpen, CalendarClock, Check, Clock3, Search, Sparkles } from 'lucide-react'
import { BookCover } from '../components/BookCover'
import type { Ouvrage, PortailAdherentData, AdherentEmpruntResume } from '../types'

function SummaryCard({ icon, label, value, detail, highlight = false }: { icon: ReactNode; label: string; value: string | number; detail: string; highlight?: boolean }) {
  return <article className={`rounded-2xl border p-4 shadow-sm ${highlight ? 'border-success bg-success-soft text-on-success-soft' : 'border-outline bg-surface'}`}>
    <div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-on-neutral-soft">{label}</span><span className="rounded-xl bg-surface-container-low p-2 text-primary">{icon}</span></div>
    <p className="mt-3 text-2xl font-bold tabular-nums text-primary">{value}</p><p className="mt-1 text-xs text-on-neutral-soft">{detail}</p>
  </article>
}

export function EspaceAdherentPage() {
  const [data, setData] = useState<PortailAdherentData | null>(null)
  const [activeTab, setActiveTab] = useState<'mes-emprunts' | 'mes-reservations' | 'profil'>('mes-emprunts')
  const [error, setError] = useState<string | null>(null)
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [search, setSearch] = useState('')
  const [reservingId, setReservingId] = useState<number | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([apiGet<PortailAdherentData>('/api/portail'), apiGet<Ouvrage[]>('/api/ouvrages')])
      .then(([portal, books]) => { setData(portal); setOuvrages(books) })
      .catch((err: Error) => setError(err.message))
  }, [])

  useEffect(() => {
    const showReservations = () => setActiveTab('mes-reservations')
    window.addEventListener('bibu:show-member-reservations', showReservations)
    return () => window.removeEventListener('bibu:show-member-reservations', showReservations)
  }, [])

  if (!data) {
    return (
      <div className="p-gutter-lg font-body text-body-md text-on-neutral-soft">
        {error ?? 'Chargement de votre espace...'}
      </div>
    )
  }

  const adherent = data.adherent
  const q = search.trim().toLocaleLowerCase('fr')
  const livresFiltres = ouvrages.filter((o) => !q || `${o.titre} ${o.auteursLabel} ${o.isbn} ${o.domaine}`.toLocaleLowerCase('fr').includes(q))
  const reservationsActives = data.mesReservations.filter((r) => r.statutReservation === 'EN_ATTENTE' || r.statutReservation === 'DISPONIBLE')
  const reservationsDisponibles = reservationsActives.filter((r) => r.statutReservation === 'DISPONIBLE')

  async function reserver(ouvrage: Ouvrage) {
    setReservingId(ouvrage.id); setError(null); setNotice(null)
    try {
      const reservation = await apiPost<{ statutReservation: string }>('/api/reservations', { idOuvrage: ouvrage.id })
      setData(await apiGet<PortailAdherentData>('/api/portail'))
      window.dispatchEvent(new Event('bibu:reservation-updated'))
      setNotice(reservation.statutReservation === 'DISPONIBLE'
        ? `« ${ouvrage.titre} » est prêt à retirer au guichet. Vous avez 48 heures.`
        : `Votre réservation de « ${ouvrage.titre} » est ajoutée à la file d’attente.`)
    } catch (err) { setError((err as Error).message) }
    finally { setReservingId(null) }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-xl text-primary">Mon espace adhérent</h1>
          <p className="font-body text-body-md text-on-neutral-soft">
            Bienvenue, {adherent.prenom} {adherent.nom} • {adherent.categorieNom} • {adherent.email}
          </p>
        </div>
        {error && <div className="p-gutter-sm rounded-DEFAULT bg-danger-soft text-on-danger-soft">{error}</div>}
        <div className="flex items-center gap-gutter-sm">
          <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${adherent.statutAdherent === 'ACTIF' ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'}`}>
            {adherent.statutAdherent}
          </span>
        </div>
      </div>

      {error && <div role="alert" className="flex items-start gap-3 rounded-2xl border border-danger bg-danger-soft p-4 text-sm text-on-danger-soft"><AlertCircle size={18} className="mt-0.5 shrink-0" />{error}</div>}
      {notice && <div role="status" className="flex items-start gap-3 rounded-2xl border border-success bg-success-soft p-4 text-sm text-on-success-soft"><Check size={18} className="mt-0.5 shrink-0" />{notice}</div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard icon={<BookOpen size={18} />} label="Emprunts en cours" value={data.mesEmprunts.length} detail={`${data.mesEmprunts.filter((e) => e.estEnRetard).length} en retard`} />
        <SummaryCard icon={<Bookmark size={18} />} label="Réservations actives" value={reservationsActives.length} detail="En attente ou à retirer" />
        <SummaryCard icon={<Bell size={18} />} label="Prêtes à retirer" value={reservationsDisponibles.length} detail={reservationsDisponibles.length ? 'Retrait sous 48 heures' : 'Aucune actuellement'} highlight={reservationsDisponibles.length > 0} />
        <SummaryCard icon={<CalendarClock size={18} />} label="Quota d’emprunt" value={`${adherent.nbEmpruntsActifs} / ${adherent.quotaEmprunt}`} detail={adherent.estBloque ? adherent.motifBlocage || 'Compte bloqué' : 'Compte actif'} />
      </section>

      {reservationsDisponibles.length > 0 && <section className="rounded-2xl border border-success bg-success-soft p-5 text-on-success-soft">
        <div className="flex items-center gap-2 font-semibold"><Sparkles size={18} />Vos livres vous attendent</div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">{reservationsDisponibles.map((r) => <li key={r.id} className="rounded-xl bg-surface/70 p-3"><strong className="block">{r.titreOuvrage}</strong><span className="mt-1 flex items-center gap-1.5 text-sm"><Clock3 size={14} />{r.heuresRestantes != null ? `À retirer dans ${Math.max(0, r.heuresRestantes)} h` : 'À retirer sous 48 heures'}{r.codeBarresAttribue ? ` · Exemplaire ${r.codeBarresAttribue}` : ''}</span></li>)}</ul>
      </section>}

      <section className="rounded-2xl border border-outline bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent"><BookOpen size={15} /> Catalogue en ligne</p><h2 className="mt-1 text-xl font-bold text-primary">Trouvez votre prochain livre</h2><p className="mt-1 text-sm text-on-neutral-soft">Réservez un ouvrage disponible ou rejoignez sa file d’attente.</p></div>
          <label className="relative block w-full sm:w-80"><Search size={17} className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" /><input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Titre, auteur, ISBN…" aria-label="Rechercher un ouvrage" className="h-11 w-full rounded-xl border border-outline bg-background ps-10 pe-3 text-sm outline-none focus:border-accent" /></label>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {livresFiltres.slice(0, 12).map((ouvrage) => {
            const dejaReserve = reservationsActives.some((r) => r.idOuvrage === ouvrage.id)
            return <article key={ouvrage.id} className="flex min-w-0 gap-3 rounded-2xl border border-outline p-3">
              <BookCover src={ouvrage.couvertureUrl} alt={`Couverture ${ouvrage.titre}`} className="h-24 w-16 shrink-0 rounded-lg border border-outline object-cover" />
              <div className="flex min-w-0 flex-1 flex-col items-start">
                <h3 className="line-clamp-2 text-sm font-bold text-on-surface">{ouvrage.titre}</h3>
                <p className="mt-1 line-clamp-1 text-xs text-on-neutral-soft">{ouvrage.auteursLabel || ouvrage.editeur}</p>
                <span className={`mt-2 rounded-full px-2 py-1 text-xs font-semibold ${ouvrage.disponibles > 0 ? 'bg-success-soft text-on-success-soft' : 'bg-warning-soft text-on-warning-soft'}`}>{ouvrage.disponibles > 0 ? `${ouvrage.disponibles} disponible(s)` : 'File d’attente'}</span>
                <button type="button" disabled={dejaReserve || reservingId === ouvrage.id || adherent.estBloque} onClick={() => void reserver(ouvrage)} className="mt-auto pt-3 text-start text-xs font-bold text-accent disabled:cursor-not-allowed disabled:text-on-neutral-soft">{dejaReserve ? 'Réservation déjà active' : reservingId === ouvrage.id ? 'Réservation…' : adherent.estBloque ? 'Compte à régulariser' : ouvrage.disponibles > 0 ? 'Réserver ce livre →' : 'Rejoindre la file →'}</button>
              </div>
            </article>
          })}
        </div>
        {livresFiltres.length === 0 && <p className="py-10 text-center text-sm text-on-neutral-soft">Aucun livre ne correspond à cette recherche.</p>}
      </section>

      <div className="flex flex-wrap gap-gutter-sm mb-gutter-lg" role="tablist">
        <button
          role="tab"
          aria-selected={activeTab === 'mes-emprunts'}
          onClick={() => setActiveTab('mes-emprunts')}
          className={`px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-md ${activeTab === 'mes-emprunts' ? 'bg-primary text-on-primary' : 'bg-surface-container-low hover:bg-surface-container'}`}
        >
          Mes emprunts ({data.mesEmprunts.length})
        </button>
        <button
          role="tab"
          aria-selected={activeTab === 'mes-reservations'}
          onClick={() => setActiveTab('mes-reservations')}
          className={`px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-md ${activeTab === 'mes-reservations' ? 'bg-primary text-on-primary' : 'bg-surface-container-low hover:bg-surface-container'}`}
        >
          Mes réservations ({data.mesReservations.length})
        </button>
        <button
          role="tab"
          aria-selected={activeTab === 'profil'}
          onClick={() => setActiveTab('profil')}
          className={`px-gutter-md py-gutter-sm rounded-DEFAULT font-label text-label-md ${activeTab === 'profil' ? 'bg-primary text-on-primary' : 'bg-surface-container-low hover:bg-surface-container'}`}
        >
          Mon profil
        </button>
      </div>

      {activeTab === 'mes-emprunts' && (
        <section className="bg-surface border border-outline rounded-md overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead className="bg-surface-container-low">
                <tr>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Ouvrage</th>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Exemplaire</th>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Date retour prévue</th>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Statut</th>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Prolongations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {data.mesEmprunts.map((e: AdherentEmpruntResume) => (
                  <tr key={e.id}>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-md">{e.titreOuvrage}</td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-body-sm text-on-neutral-soft">{e.codeBarres}</td>
                    <td className="px-gutter-md py-gutter-sm font-label text-label-md">{e.dateRetourPrevue}</td>
                    <td className="px-gutter-md py-gutter-sm">
                      <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-xs ${e.estEnRetard ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'}`}>
                        {e.estEnRetard ? `En retard (${e.joursRetard} j)` : 'En cours'}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-sm">
                      <span className="font-label text-label-md tabular-nums">{e.nombreRenouvellements} / 2</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.mesEmprunts.length === 0 && (
            <div className="p-gutter-xl text-center text-on-neutral-soft">Aucun emprunt en cours</div>
          )}
        </section>
      )}

      {activeTab === 'mes-reservations' && (
        <section className="bg-surface border border-outline rounded-md overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead className="bg-surface-container-low">
                <tr>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Ouvrage</th>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Position</th>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Statut</th>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Exemplaire</th>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Expire le</th>
                  <th className="px-gutter-md py-gutter-sm text-left font-label text-label-md text-on-neutral-soft">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {data.mesReservations.map((r) => (
                  <tr key={r.id}>
                    <td className="px-gutter-md py-gutter-sm font-body text-body-md">{r.titreOuvrage}</td>
                    <td className="px-gutter-md py-gutter-sm font-label text-label-md">#{r.rangFifo}</td>
                    <td className="px-gutter-md py-gutter-sm">
                      <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-xs ${r.statutReservation === 'EN_ATTENTE' ? 'bg-warning-soft text-warning' : r.statutReservation === 'DISPONIBLE' ? 'bg-success-soft text-success' : 'bg-on-neutral-soft text-on-neutral-soft'}`}>
                        {r.statutReservation === 'EN_ATTENTE' ? 'En attente' : r.statutReservation === 'DISPONIBLE' ? 'Disponible' : r.statutReservation}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-body-sm text-on-neutral-soft">{r.codeBarresAttribue || '—'}</td>
                    <td className="px-gutter-md py-gutter-sm font-label text-label-md">{r.statutReservation === 'DISPONIBLE' && r.heuresRestantes != null ? `${Math.max(0, r.heuresRestantes)} h restantes` : r.dateExpiration ? new Date(r.dateExpiration).toLocaleString('fr-FR') : '—'}</td>
                    <td className="px-gutter-md py-gutter-sm">
                      {(r.statutReservation === 'EN_ATTENTE' || r.statutReservation === 'DISPONIBLE') && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await apiPatch(`/api/reservations/${r.id}/annuler`)
                              setData(await apiGet<PortailAdherentData>('/api/portail'))
                              setError(null)
                            } catch (err) {
                              setError((err as Error).message)
                            }
                          }}
                          className="px-gutter-sm py-gutter-xs rounded-DEFAULT border border-outline bg-surface font-label text-label-sm text-danger"
                        >
                          Annuler
                        </button>
                      )}
                      {r.statutReservation === 'DISPONIBLE' && (
                        <span className="font-label text-label-sm text-on-neutral-soft">À retirer au guichet</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.mesReservations.length === 0 && (
            <div className="p-gutter-xl text-center text-on-neutral-soft">Aucune réservation</div>
          )}
        </section>
      )}

      {activeTab === 'profil' && (
        <section className="bg-surface border border-outline rounded-md p-gutter-lg shadow-sm max-w-xl">
          <h2 className="font-headline text-headline-sm text-primary mb-gutter-lg">Informations personnelles</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Nom</label>
              <p className="font-body text-body-md mt-gutter-xs">{adherent.nom}</p>
            </div>
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Prénom</label>
              <p className="font-body text-body-md mt-gutter-xs">{adherent.prenom}</p>
            </div>
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Email</label>
              <p className="font-body text-body-md mt-gutter-xs">{adherent.email}</p>
            </div>
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Téléphone</label>
              <p className="font-body text-body-md mt-gutter-xs">{adherent.telephone || 'Non renseigné'}</p>
            </div>
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Adresse</label>
              <p className="font-body text-body-md mt-gutter-xs">{adherent.adresse || 'Non renseignée'}</p>
            </div>
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Catégorie</label>
              <p className="font-body text-body-md mt-gutter-xs">{adherent.categorieNom}</p>
            </div>
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Date d&apos;inscription</label>
              <p className="font-body text-body-md mt-gutter-xs">{adherent.dateInscription}</p>
            </div>
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Numéro d&apos;inscription</label>
              <p className="font-body text-body-md mt-gutter-xs">{adherent.numeroInscription}</p>
            </div>
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Quota utilisé</label>
              <p className="font-body text-body-md mt-gutter-xs">{adherent.nbEmpruntsActifs} / {adherent.quotaEmprunt}</p>
            </div>
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Retards</label>
              <p className="font-body text-body-md mt-gutter-xs">{adherent.nbRetards}</p>
            </div>
            <div>
              <label className="font-label text-label-sm text-on-neutral-soft">Statut</label>
              <p className="font-body text-body-md mt-gutter-xs">
                <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${adherent.statutAdherent === 'ACTIF' ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'}`}>
                  {adherent.statutAdherent}
                </span>
              </p>
            </div>
            {adherent.estBloque && (
              <div className="sm:col-span-2 p-gutter-md bg-danger-soft border border-danger rounded-DEFAULT">
                <p className="font-label text-label-sm text-danger">Compte bloqué : {adherent.motifBlocage}</p>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  )
}
