export type PageId =
  | 'connexion'
  | 'tableau-de-bord'
  | 'catalogue'
  | 'detail-ouvrage'
  | 'exemplaires'
  | 'auteurs'
  | 'emprunts-retours'
  | 'reservations'
  | 'adherents'
  | 'statistiques'
  | 'administration'
  | 'portail-adherent'
  | 'profil'

export interface SessionUser {
  role: 'BIBLIOTHECAIRE' | 'ADMIN' | 'ADHERENT'
  nomComplet: string
  initiales: string
  titre: string
  adherentId: number | null
}

export interface ProfilUtilisateur {
  id: number
  identifiant: string
  nom: string
  prenom: string
  email: string | null
  role: SessionUser['role']
  adherentId: number | null
  numeroInscription: string | null
  categorie: string
  statutAdherent: string | null
  telephone: string | null
  adresse: string | null
  alertesRetards: boolean
  alertesReservations: boolean
  theme: 'light' | 'dark' | 'system'
  langue: 'fr' | 'en' | 'ar'
  palette: 'ocean' | 'indigo' | 'terracotta'
}

export interface AuteurLink {
  idAuteur: number
  nomComplet: string
  ordre: number
  role: 'AUTEUR' | 'COAUTEUR' | 'TRADUCTEUR' | 'DIRECTEUR'
}

export interface Ouvrage {
  id: number
  isbn: string
  titre: string
  sousTitre: string
  edition: string
  anneePublication: number
  langue: string
  editeur: string
  resume: string
  domaine: string
  classification: string
  couvertureUrl: string | null
  dureeEmpruntJours: number | null
  total: number
  disponibles: number
  tauxDisponibilite: number
  codesDisponibles: string[]
  auteurs: AuteurLink[]
  auteursLabel: string
  nbReservationsActives: number
  nbEmprunts: number
}

export interface Exemplaire {
  id: number
  idOuvrage: number
  titreOuvrage?: string
  codeBarres: string
  etat: 'NEUF' | 'BON' | 'ABIME' | 'DETERIORE'
  rayon: string
  dateAcquisition: string | null
  prixAcquisition: number | null
  statutExemplaire: 'DISPONIBLE' | 'EMPRUNTE' | 'RESERVE' | 'PERDU' | 'RETIRE'
  dateRetourPrevue?: string | null
}

export interface OuvrageDetail extends Ouvrage {
  exemplaires: Exemplaire[]
}

export interface Auteur {
  id: number
  nomAuteur: string
  prenomAuteur: string
  nationalite: string
  anneeNaissance: number | null
  anneeDeces: number | null
  biographie: string
  nbOuvrages: number
  roles: string[]
}

export interface OuvrageSimple {
  id: number
  isbn: string
  titre: string
  sousTitre: string
  anneePublication: number | null
  editeur: string
  roleAuteur: string
}

export interface AuteurDetail {
  id: number
  nomAuteur: string
  prenomAuteur: string
  nationalite: string
  anneeNaissance: number | null
  anneeDeces: number | null
  biographie: string
  ouvrages: OuvrageSimple[]
}

export interface AdherentEmpruntResume {
  id: number
  codeCertificat: string
  titreOuvrage: string
  codeBarres: string
  dateRetourPrevue: string
  estEnRetard: boolean
  joursRetard: number
  nombreRenouvellements: number
}

export interface Adherent {
  id: number
  idCategorie: number
  nom: string
  prenom: string
  numero: string
  numeroInscription: string
  email: string
  telephone: string
  adresse: string
  dateInscription: string
  statutAdherent: 'ACTIF' | 'SUSPENDU' | 'INACTIF'
  categorieNom: string
  quotaEmprunt: number
  dureeEmpruntJours: number
  nbEmpruntsActifs: number
  nbRetards: number
  quotaAtteint: boolean
  estBloque: boolean
  motifBlocage: string | null
  empruntsEnCours: AdherentEmpruntResume[]
}

export interface EmpruntRecord {
  id: number
  codeCertificat: string
  idAdherent: number
  adherentNom: string
  numeroInscription: string
  idExemplaire: number
  codeBarres: string
  idOuvrage: number
  titreOuvrage: string
  dateEmprunt: string
  dateRetourPrevue: string
  dateRetourEffective: string | null
  statut: 'EN_COURS' | 'RETOURNE' | 'PERDU'
  estEnRetard: boolean
  joursRetard: number
  nombreRenouvellements: number
  maxRenouvellements: number
  dureeEmpruntJours: number | null
  joursAvantRetour: number
}

export interface ReservationRecord {
  id: number
  codeCertificat: string
  rangFifo: number | null
  idOuvrage: number
  titreOuvrage: string
  idAdherent: number
  adherentNom: string
  dateReservation: string
  statutReservation: 'EN_ATTENTE' | 'DISPONIBLE' | 'SATISFAITE' | 'EXPIREE' | 'ANNULEE'
  codeBarresAttribue: string | null
  dateExpiration: string | null
  heuresRestantes: number | null
}

export interface DashboardData {
  kpis: {
    totalOuvrages: number
    totalExemplaires: number
    exemplairesDisponibles: number
    tauxDisponibilite: number
    empruntsEnCours: number
    empruntsEnRetard: number
    reservationsActives: number
    totalAdherents: number
  }
  reservationsPrets: Array<{
    id: number
    titreOuvrage: string
    adherentNom: string
    codeBarres: string
    heuresRestantes: number
    dateExpiration: string | null
  }>
  overdueLoans: Array<{
    id: number
    idAdherent: number
    adherentNom: string
    numeroInscription: string
    titreOuvrage: string
    codeBarres: string
    dateRetourPrevue: string
    joursRetard: number
  }>
  activites: Array<{
    id: number
    type: 'RETOUR' | 'EMPRUNT' | 'ADHERENT' | 'RESERVATION'
    titre: string
    detail: string
    heure: string
  }>
  serieSemaine: Array<{ jour: string; emprunts: number; retours: number }>
}

export interface StatistiquesData {
  totalExemplaires: number
  repartitionExemplaires: {
    disponible: number
    emprunte: number
    reserve: number
    indisponible: number
  }
  topOuvrages: Array<{ id: number; titre: string; prets: number }>
  parCategorie: Array<{ id: number; nomCategorie: string; prets: number; retards?: number; tauxRetard: string; enAlerte: boolean }>
  serieEmprunts?: Array<{ jour: string; emprunts: number; retours: number }>
}

export interface CategorieProfil {
  id: number
  nomCategorie: string
  description: string
  quotaEmprunt: number
  dureeEmpruntJours: number
  statutCategorie: 'ACTIVE' | 'INACTIVE'
}

export interface Parametre {
  codeParametre: string
  nomParametre: string
  valeurParametre: string
  typeParametre: 'ENTIER' | 'TEXTE' | 'BOOLEEN' | 'DATE'
  description: string
  dateModification: string
}

export interface ComptePersonnel {
  id: number
  identifiant: string
  email: string | null
  nom: string
  prenom: string
  role: 'ADMIN' | 'BIBLIOTHECAIRE'
  codeEmailActif: boolean
  actif: boolean
}

export interface PortailAdherentData {
  adherent: Adherent
  mesEmprunts: AdherentEmpruntResume[]
  mesReservations: Array<{
    id: number
    codeCertificat: string
    idOuvrage: number
    titreOuvrage: string
    statutReservation: string
    codeBarresAttribue: string | null
    dateExpiration: string | null
    heuresRestantes: number | null
    rangFifo: number
  }>
  statistiques: {
    empruntsTotal: number
    empruntsRetournes: number
    empruntsEnCours: number
    empruntsEnRetard: number
    reservationsActives: number
    reservationsPretes: number
    reservationsExpirees: number
    reservationsAnnulees: number
  }
}
