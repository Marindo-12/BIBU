import { useCallback, useEffect, useState, type SyntheticEvent } from 'react'
import { api, type Adherent, type Emprunt, type Ouvrage } from './api'

export default function App() {
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([])
  const [adherents, setAdherents] = useState<Adherent[]>([])
  const [idAdherent, setIdAdherent] = useState('')
  const [codeBarres, setCodeBarres] = useState('')
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null)
  const [envoi, setEnvoi] = useState(false)

  const charger = useCallback(() => {
    Promise.all([api<Ouvrage[]>('/api/ouvrages'), api<Adherent[]>('/api/adherents')])
      .then(([o, a]) => { setOuvrages(o); setAdherents(a) })
      .catch((e: Error) => setMessage({ ok: false, texte: `Chargement impossible : ${e.message}` }))
  }, [])

  useEffect(charger, [charger])

  async function emprunter(event: SyntheticEvent) {
    event.preventDefault()
    setEnvoi(true)
    try {
      const e = await api<Emprunt>('/api/emprunts', { idAdherent: Number(idAdherent), codeBarres })
      const date = new Date(e.dateRetourPrevue).toLocaleDateString('fr-FR')
      setMessage({ ok: true, texte: `Emprunt enregistré. Retour prévu le ${date}.` })
      setCodeBarres('')
      charger()
    } catch (erreur) {
      setMessage({ ok: false, texte: (erreur as Error).message })
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <main>
      <h1>Bibliothèque universitaire</h1>
      <div className="colonnes">
        <section>
          <h2>Catalogue</h2>
          {ouvrages.length === 0 && <p>Aucun ouvrage à afficher.</p>}
          <ul>
            {ouvrages.map((o) => (
              <li key={o.id}>
                <h3>{o.titre}</h3>
                <div className="dos" aria-hidden="true">
                  {Array.from({ length: o.total }, (_, i) => (
                    <span key={i} className={i < o.codesDisponibles.length ? 'libre' : ''} />
                  ))}
                </div>
                <p>{o.codesDisponibles.length} disponible(s) sur {o.total}</p>
                {o.codesDisponibles.map((code) => (
                  <button key={code} type="button" className="code" onClick={() => setCodeBarres(code)}>
                    Choisir {code}
                  </button>
                ))}
              </li>
            ))}
          </ul>
        </section>

        <form onSubmit={emprunter}>
          <h2>Nouvel emprunt</h2>
          <label>
            Adhérent
            <select required value={idAdherent} onChange={(e) => setIdAdherent(e.target.value)}>
              <option value="">Choisir un adhérent</option>
              {adherents.map((a) => (
                <option key={a.id} value={a.id}>{a.nom} {a.prenom} ({a.numero})</option>
              ))}
            </select>
          </label>
          <label>
            Code-barres
            <input required value={codeBarres} onChange={(e) => setCodeBarres(e.target.value)} />
          </label>
          <button disabled={envoi}>Enregistrer l’emprunt</button>
          {message && <p role="status" className={message.ok ? 'succes' : 'erreur'}>{message.texte}</p>}
        </form>
      </div>
    </main>
  )
}
