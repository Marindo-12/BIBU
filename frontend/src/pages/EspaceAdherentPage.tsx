import { useState, useEffect } from 'react'
import { apiGet } from '../api'
import type { PortailAdherentData, AdherentEmpruntResume } from '../types'

export function EspaceAdherentPage() {
  const [data, setData] = useState<PortailAdherentData | null>(null)
  const [activeTab, setActiveTab] = useState<'mes-emprunts' | 'mes-reservations' | 'profil'>('mes-emprunts')

  useEffect(() => {
    apiGet<PortailAdherentData>('/api/portail').then(setData).catch(() => {})
  }, [])

  if (!data) {
    return <div className="p-gutter-lg font-body text-body-md text-on-neutral-soft">Chargement de votre espace...</div>
  }

  const adherent = data.adherent

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-xl text-primary">Mon espace adhérent</h1>
          <p className="font-body text-body-md text-on-neutral-soft">
            Bienvenue, {adherent.prenom} {adherent.nom} • {adherent.categorieNom} • {adherent.email}
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${adherent.statutAdherent === 'ACTIF' ? 'bg-on-success-soft text-success' : 'bg-on-danger-soft text-danger'}`}>
            {adherent.statutAdherent}
          </span>
        </div>
      </div>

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
                      <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-xs ${e.estEnRetard ? 'bg-on-danger-soft text-danger' : 'bg-on-success-soft text-success'}`}>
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
                      <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-xs ${r.statutReservation === 'EN_ATTENTE' ? 'bg-on-warning-soft text-warning' : r.statutReservation === 'DISPONIBLE' ? 'bg-on-success-soft text-success' : 'bg-on-neutral-soft text-on-neutral-soft'}`}>
                        {r.statutReservation === 'EN_ATTENTE' ? 'En attente' : r.statutReservation === 'DISPONIBLE' ? 'Disponible' : r.statutReservation}
                      </span>
                    </td>
                    <td className="px-gutter-md py-gutter-sm font-mono text-body-sm text-on-neutral-soft">{r.codeBarresAttribue || '—'}</td>
                    <td className="px-gutter-md py-gutter-sm font-label text-label-md">{r.dateExpiration || '—'}</td>
                    <td className="px-gutter-md py-gutter-sm">
                      {r.statutReservation === 'EN_ATTENTE' && (
                        <button className="px-gutter-sm py-gutter-xs rounded-DEFAULT border border-outline bg-surface font-label text-label-sm text-danger">
                          Annuler
                        </button>
                      )}
                      {r.statutReservation === 'DISPONIBLE' && (
                        <button className="px-gutter-sm py-gutter-xs rounded-DEFAULT bg-primary text-on-primary font-label text-label-sm">
                          Retirer
                        </button>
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
                <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${adherent.statutAdherent === 'ACTIF' ? 'bg-on-success-soft text-success' : 'bg-on-danger-soft text-danger'}`}>
                  {adherent.statutAdherent}
                </span>
              </p>
            </div>
            {adherent.estBloque && (
              <div className="sm:col-span-2 p-gutter-md bg-on-danger-soft border border-danger rounded-DEFAULT">
                <p className="font-label text-label-sm text-danger">Compte bloqué : {adherent.motifBlocage}</p>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  )
}