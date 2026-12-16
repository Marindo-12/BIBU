export interface Auteur {
  id: number
  nomAuteur: string
  prenomAuteur: string
  nationalite: string
  anneeNaissance: number | null
  anneeDeces: number | null
  biographie: string
  photoUrl?: string | null        // ← nouvelle champ (optionnel)
  nbOuvrages: number
  roles: string[]
}

export interface AuteurOuvrage {
  id: number
  titre: string
  sousTitre: string | null
  isbn: string
  anneePublication: number | null
  editeur: string | null
  roleAuteur: string
}

export interface AuteurDetail extends Auteur {
  ouvrages: AuteurOuvrage[]
}