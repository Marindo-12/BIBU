export type Ouvrage = { id: number; titre: string; total: number; codesDisponibles: string[] }
export type Adherent = { id: number; nom: string; prenom: string; numero: string }
export type Emprunt = { id: number; dateRetourPrevue: string }

export async function api<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, body === undefined ? undefined : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const erreur = await res.json().catch(() => null)
    throw new Error(erreur?.detail ?? `Le serveur a répondu ${res.status}`)
  }
  return res.json()
}
