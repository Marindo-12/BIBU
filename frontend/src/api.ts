import type {
  Ouvrage,
  Exemplaire,
  Adherent,
  EmpruntRecord,
  ReservationRecord,
  CategorieProfil,
  Parametre,
  SessionUser,
  Auteur,
} from './types'

// ============================================================================
// API Adapter - Maps frontend API calls to Spring Boot backend endpoints
// Spring Boot only has: GET /api/ouvrages, GET /api/adherents, POST /api/emprunts, POST /api/retours
// All other endpoints are mocked with realistic data matching types.ts
// ============================================================================

const BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${url}`, options)
  if (!res.ok) {
    const erreur = await res.json().catch(() => null)
    throw new Error(erreur?.detail ?? `Le serveur a répondu ${res.status}`)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

// --- Real Spring Boot endpoints ---

export async function apiGetOuvrages(): Promise<Ouvrage[]> {
  return request<Ouvrage[]>('/api/ouvrages')
}

export async function apiGetAdherents(): Promise<Adherent[]> {
  return request<Adherent[]>('/api/adherents')
}

export async function apiPostEmprunt(body: { idAdherent: number; codeBarres: string }): Promise<EmpruntRecord> {
  return request<EmpruntRecord>('/api/emprunts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export async function apiPostRetour(body: { codeBarres: string }): Promise<void> {
  return request<void>('/api/retours', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

// --- Mock data for missing endpoints ---

const MOCK_EXEMPLAIRES: Exemplaire[] = [
  { id: 1, idOuvrage: 1, titreOuvrage: 'Introduction aux algorithmes', codeBarres: 'EX-001', etat: 'NEUF', rayon: 'Rayon A1', dateAcquisition: '2025-01-15', prixAcquisition: 85.00, statutExemplaire: 'DISPONIBLE', dateRetourPrevue: null },
  { id: 2, idOuvrage: 1, titreOuvrage: 'Introduction aux algorithmes', codeBarres: 'EX-002', etat: 'BON', rayon: 'Rayon A1', dateAcquisition: '2025-01-15', prixAcquisition: 85.00, statutExemplaire: 'DISPONIBLE', dateRetourPrevue: null },
  { id: 3, idOuvrage: 1, titreOuvrage: 'Introduction aux algorithmes', codeBarres: 'EX-003', etat: 'BON', rayon: 'Rayon A1', dateAcquisition: '2025-01-15', prixAcquisition: 85.00, statutExemplaire: 'EMPRUNTE', dateRetourPrevue: '2026-12-15' },
  { id: 4, idOuvrage: 2, titreOuvrage: 'Programmation fonctionnelle en Scala', codeBarres: 'EX-004', etat: 'NEUF', rayon: 'Rayon B2', dateAcquisition: '2025-02-20', prixAcquisition: 72.00, statutExemplaire: 'DISPONIBLE', dateRetourPrevue: null },
  { id: 5, idOuvrage: 2, titreOuvrage: 'Programmation fonctionnelle en Scala', codeBarres: 'EX-005', etat: 'BON', rayon: 'Rayon B2', dateAcquisition: '2025-02-20', prixAcquisition: 72.00, statutExemplaire: 'DISPONIBLE', dateRetourPrevue: null },
  { id: 6, idOuvrage: 3, titreOuvrage: 'Base de données : concepts et pratique', codeBarres: 'EX-006', etat: 'NEUF', rayon: 'Rayon C3', dateAcquisition: '2025-03-10', prixAcquisition: 95.00, statutExemplaire: 'DISPONIBLE', dateRetourPrevue: null },
  { id: 7, idOuvrage: 3, titreOuvrage: 'Base de données : concepts et pratique', codeBarres: 'EX-007', etat: 'BON', rayon: 'Rayon C3', dateAcquisition: '2025-03-10', prixAcquisition: 95.00, statutExemplaire: 'EMPRUNTE', dateRetourPrevue: '2026-12-05' },
  { id: 8, idOuvrage: 4, titreOuvrage: 'Réseaux informatiques', codeBarres: 'EX-008', etat: 'NEUF', rayon: 'Rayon D1', dateAcquisition: '2025-01-15', prixAcquisition: 88.00, statutExemplaire: 'DISPONIBLE', dateRetourPrevue: null },
  { id: 9, idOuvrage: 5, titreOuvrage: 'Architecture des ordinateurs', codeBarres: 'EX-009', etat: 'BON', rayon: 'Rayon E2', dateAcquisition: '2025-02-20', prixAcquisition: 110.00, statutExemplaire: 'DISPONIBLE', dateRetourPrevue: null },
  { id: 10, idOuvrage: 6, titreOuvrage: 'Compilateurs : principes et techniques', codeBarres: 'EX-010', etat: 'NEUF', rayon: 'Rayon F3', dateAcquisition: '2025-03-10', prixAcquisition: 99.00, statutExemplaire: 'DISPONIBLE', dateRetourPrevue: null },
]

const MOCK_EMPRUNTS: EmpruntRecord[] = [
  { id: 1, idAdherent: 1, adherentNom: 'Dupont Jean', numeroInscription: 'ETU20260001', idExemplaire: 3, codeBarres: 'EX-003', idOuvrage: 1, titreOuvrage: 'Introduction aux algorithmes', dateEmprunt: '2026-11-15', dateRetourPrevue: '2026-12-15', dateRetourEffective: null, statut: 'EN_COURS', estEnRetard: false, joursRetard: 0, nombreRenouvellements: 0, maxRenouvellements: 2 },
  { id: 2, idAdherent: 2, adherentNom: 'Martin Sophie', numeroInscription: 'ETU20260002', idExemplaire: 7, codeBarres: 'EX-007', idOuvrage: 3, titreOuvrage: 'Base de données : concepts et pratique', dateEmprunt: '2026-11-20', dateRetourPrevue: '2026-12-05', dateRetourEffective: null, statut: 'EN_COURS', estEnRetard: true, joursRetard: 5, nombreRenouvellements: 0, maxRenouvellements: 2 },
  { id: 3, idAdherent: 3, adherentNom: 'Bernard Pierre', numeroInscription: 'ETU20260003', idExemplaire: 1, codeBarres: 'EX-001', idOuvrage: 1, titreOuvrage: 'Introduction aux algorithmes', dateEmprunt: '2026-11-28', dateRetourPrevue: '2026-12-28', dateRetourEffective: null, statut: 'EN_COURS', estEnRetard: false, joursRetard: 0, nombreRenouvellements: 0, maxRenouvellements: 2 },
  { id: 4, idAdherent: 4, adherentNom: 'Durand Marie', numeroInscription: 'ETU20260004', idExemplaire: 4, codeBarres: 'EX-004', idOuvrage: 2, titreOuvrage: 'Programmation fonctionnelle en Scala', dateEmprunt: '2026-12-01', dateRetourPrevue: '2026-12-31', dateRetourEffective: null, statut: 'EN_COURS', estEnRetard: false, joursRetard: 0, nombreRenouvellements: 0, maxRenouvellements: 2 },
  { id: 5, idAdherent: 5, adherentNom: 'Leroy Thomas', numeroInscription: 'ETU20260005', idExemplaire: 8, codeBarres: 'EX-008', idOuvrage: 4, titreOuvrage: 'Réseaux informatiques', dateEmprunt: '2026-11-10', dateRetourPrevue: '2026-12-10', dateRetourEffective: null, statut: 'EN_COURS', estEnRetard: true, joursRetard: 10, nombreRenouvellements: 1, maxRenouvellements: 2 },
  { id: 6, idAdherent: 1, adherentNom: 'Dupont Jean', numeroInscription: 'ETU20260001', idExemplaire: 5, codeBarres: 'EX-005', idOuvrage: 2, titreOuvrage: 'Programmation fonctionnelle en Scala', dateEmprunt: '2026-12-05', dateRetourPrevue: '2027-01-04', dateRetourEffective: null, statut: 'EN_COURS', estEnRetard: false, joursRetard: 0, nombreRenouvellements: 0, maxRenouvellements: 2 },
  { id: 7, idAdherent: 6, adherentNom: 'Moreau Julie', numeroInscription: 'ETU20260006', idExemplaire: 2, codeBarres: 'EX-002', idOuvrage: 1, titreOuvrage: 'Introduction aux algorithmes', dateEmprunt: '2026-12-08', dateRetourPrevue: '2027-01-07', dateRetourEffective: null, statut: 'EN_COURS', estEnRetard: false, joursRetard: 0, nombreRenouvellements: 0, maxRenouvellements: 2 },
  { id: 8, idAdherent: 7, adherentNom: 'Simon Nicolas', numeroInscription: 'ETU20260007', idExemplaire: 9, codeBarres: 'EX-009', idOuvrage: 5, titreOuvrage: 'Architecture des ordinateurs', dateEmprunt: '2026-12-09', dateRetourPrevue: '2027-01-08', dateRetourEffective: null, statut: 'EN_COURS', estEnRetard: false, joursRetard: 0, nombreRenouvellements: 0, maxRenouvellements: 2 },
]

const MOCK_RESERVATIONS: ReservationRecord[] = [
  { id: 1, rangFifo: 1, idOuvrage: 1, titreOuvrage: 'Introduction aux algorithmes', idAdherent: 3, adherentNom: 'Bernard Pierre', dateReservation: '2026-12-01', statutReservation: 'EN_ATTENTE', codeBarresAttribue: null, dateExpiration: null, heuresRestantes: null },
  { id: 2, rangFifo: 2, idOuvrage: 1, titreOuvrage: 'Introduction aux algorithmes', idAdherent: 4, adherentNom: 'Durand Marie', dateReservation: '2026-12-03', statutReservation: 'EN_ATTENTE', codeBarresAttribue: null, dateExpiration: null, heuresRestantes: null },
  { id: 3, rangFifo: 1, idOuvrage: 3, titreOuvrage: 'Base de données : concepts et pratique', idAdherent: 5, adherentNom: 'Leroy Thomas', dateReservation: '2026-12-05', statutReservation: 'EN_ATTENTE', codeBarresAttribue: null, dateExpiration: null, heuresRestantes: null },
  { id: 4, rangFifo: 1, idOuvrage: 2, titreOuvrage: 'Programmation fonctionnelle en Scala', idAdherent: 6, adherentNom: 'Moreau Julie', dateReservation: '2026-12-08', statutReservation: 'DISPONIBLE', codeBarresAttribue: 'EX-004', dateExpiration: '2026-12-12', heuresRestantes: 24 },
  { id: 5, rangFifo: 1, idOuvrage: 4, titreOuvrage: 'Réseaux informatiques', idAdherent: 7, adherentNom: 'Simon Nicolas', dateReservation: '2026-12-09', statutReservation: 'EN_ATTENTE', codeBarresAttribue: null, dateExpiration: null, heuresRestantes: null },
]

const MOCK_CATEGORIES: CategorieProfil[] = [
  { id: 1, nomCategorie: 'Étudiant Licence', description: 'Étudiants en licence', quotaEmprunt: 5, dureeEmpruntJours: 14, statutCategorie: 'ACTIVE' },
  { id: 2, nomCategorie: 'Étudiant Master', description: 'Étudiants en master', quotaEmprunt: 8, dureeEmpruntJours: 21, statutCategorie: 'ACTIVE' },
  { id: 3, nomCategorie: 'Doctorant', description: 'Doctorants', quotaEmprunt: 12, dureeEmpruntJours: 28, statutCategorie: 'ACTIVE' },
  { id: 4, nomCategorie: 'Enseignant', description: 'Enseignants-chercheurs', quotaEmprunt: 15, dureeEmpruntJours: 30, statutCategorie: 'ACTIVE' },
  { id: 5, nomCategorie: 'Personnel BIATSS', description: 'Personnel administratif', quotaEmprunt: 6, dureeEmpruntJours: 21, statutCategorie: 'ACTIVE' },
  { id: 6, nomCategorie: 'Externe', description: 'Adhérents externes', quotaEmprunt: 2, dureeEmpruntJours: 7, statutCategorie: 'ACTIVE' },
]

const MOCK_PARAMETRES: Parametre[] = [
  { codeParametre: 'biblio.nom', nomParametre: 'Nom de la bibliothèque', valeurParametre: 'Bibliothèque Universitaire', typeParametre: 'TEXTE', description: "Nom de la bibliothèque affiché dans l'interface", dateModification: '2026-01-15' },
  { codeParametre: 'biblio.email', nomParametre: 'Email de contact', valeurParametre: 'biblio@univ.fr', typeParametre: 'TEXTE', description: 'Email de contact de la bibliothèque', dateModification: '2026-01-15' },
  { codeParametre: 'pret.duree_defaut', nomParametre: 'Durée de prêt par défaut', valeurParametre: '14', typeParametre: 'ENTIER', description: 'Durée de prêt par défaut en jours', dateModification: '2026-01-15' },
  { codeParametre: 'pret.quota_defaut', nomParametre: 'Quota de prêts par défaut', valeurParametre: '5', typeParametre: 'ENTIER', description: 'Quota de prêts simultanés par défaut', dateModification: '2026-01-15' },
  { codeParametre: 'pret.prolongation_max', nomParametre: 'Prolongations max', valeurParametre: '2', typeParametre: 'ENTIER', description: 'Nombre maximum de prolongations autorisées', dateModification: '2026-01-15' },
  { codeParametre: 'reservation.delai_retrait', nomParametre: 'Délai de retrait', valeurParametre: '48', typeParametre: 'ENTIER', description: 'Délai de retrait d\'une réservation disponible (heures)', dateModification: '2026-01-15' },
  { codeParametre: 'notification.rappel_avant_retour', nomParametre: 'Rappel avant retour', valeurParametre: '3', typeParametre: 'ENTIER', description: 'Jours avant la date de retour pour envoyer un rappel', dateModification: '2026-01-15' },
  { codeParametre: 'notification.rappel_retard', nomParametre: 'Notifications de retard', valeurParametre: 'true', typeParametre: 'BOOLEEN', description: 'Activer les notifications de retard automatiques', dateModification: '2026-01-15' },
  { codeParametre: 'catalogue.afficher_couverture', nomParametre: 'Afficher couvertures', valeurParametre: 'true', typeParametre: 'BOOLEEN', description: 'Afficher les couvertures dans le catalogue', dateModification: '2026-01-15' },
  { codeParametre: 'systeme.maintenance_mode', nomParametre: 'Mode maintenance', valeurParametre: 'false', typeParametre: 'BOOLEEN', description: 'Mode maintenance (ferme l\'accès aux adhérents)', dateModification: '2026-01-15' },
]

const MOCK_AUTEURS: Auteur[] = [
  { id: 1, nomAuteur: 'Cormen', prenomAuteur: 'Thomas H.', nationalite: 'Américaine', anneeNaissance: 1956, anneeDeces: null, biographie: 'Professeur d\'informatique au MIT, co-auteur du livre de référence sur les algorithmes.', nbOuvrages: 3, roles: ['AUTEUR'] },
  { id: 2, nomAuteur: 'Leiserson', prenomAuteur: 'Charles E.', nationalite: 'Américaine', anneeNaissance: 1953, anneeDeces: null, biographie: 'Professeur au MIT, spécialiste en algorithmes parallèles.', nbOuvrages: 2, roles: ['AUTEUR'] },
  { id: 3, nomAuteur: 'Rivest', prenomAuteur: 'Ronald L.', nationalite: 'Américaine', anneeNaissance: 1947, anneeDeces: null, biographie: 'Professeur au MIT, cryptographe célèbre (RSA).', nbOuvrages: 4, roles: ['AUTEUR'] },
  { id: 4, nomAuteur: 'Stein', prenomAuteur: 'Clifford', nationalite: 'Américaine', anneeNaissance: 1965, anneeDeces: null, biographie: 'Professeur à Dartmouth College, spécialiste en algorithmes.', nbOuvrages: 2, roles: ['AUTEUR'] },
  { id: 5, nomAuteur: 'Date', prenomAuteur: 'C.J.', nationalite: 'Britannique', anneeNaissance: 1941, anneeDeces: null, biographie: 'Expert en bases de données relationnelles, auteur de nombreux ouvrages de référence.', nbOuvrages: 5, roles: ['AUTEUR'] },
  { id: 6, nomAuteur: 'Odersky', prenomAuteur: 'Martin', nationalite: 'Allemande', anneeNaissance: 1958, anneeDeces: null, biographie: 'Créateur du langage Scala, professeur à l\'EPFL.', nbOuvrages: 3, roles: ['AUTEUR'] },
  { id: 7, nomAuteur: 'Spoon', prenomAuteur: 'Lex', nationalite: 'Américaine', anneeNaissance: 1970, anneeDeces: null, biographie: 'Co-auteur de Programming in Scala, ingénieur logiciel.', nbOuvrages: 1, roles: ['COAUTEUR'] },
  { id: 8, nomAuteur: 'Venners', prenomAuteur: 'Bill', nationalite: 'Américaine', anneeNaissance: 1960, anneeDeces: null, biographie: 'Co-auteur de Programming in Scala, président d\'Artima Inc.', nbOuvrages: 1, roles: ['COAUTEUR'] },
  { id: 9, nomAuteur: 'Tanenbaum', prenomAuteur: 'Andrew S.', nationalite: 'Néerlandaise', anneeNaissance: 1944, anneeDeces: null, biographie: 'Professeur à l\'Université Libre d\'Amsterdam, auteur de manuels classiques sur les systèmes d\'exploitation et réseaux.', nbOuvrages: 6, roles: ['AUTEUR'] },
  { id: 10, nomAuteur: 'Wetherall', prenomAuteur: 'David J.', nationalite: 'Américaine', anneeNaissance: 1970, anneeDeces: null, biographie: 'Professeur à l\'Université de Washington, spécialiste en réseaux informatiques.', nbOuvrages: 2, roles: ['AUTEUR'] },
  { id: 11, nomAuteur: 'Patterson', prenomAuteur: 'David A.', nationalite: 'Américaine', anneeNaissance: 1947, anneeDeces: null, biographie: 'Professeur à UC Berkeley, prix Turing 2017, pionnier RISC.', nbOuvrages: 4, roles: ['AUTEUR'] },
  { id: 12, nomAuteur: 'Hennessy', prenomAuteur: 'John L.', nationalite: 'Américaine', anneeNaissance: 1952, anneeDeces: null, biographie: 'Président de Stanford, prix Turing 2017, pionnier RISC.', nbOuvrages: 4, roles: ['AUTEUR'] },
]

// --- Generic API functions ---

export async function apiGet<T>(url: string): Promise<T | null> {
  try {
    // Map frontend URLs to backend/mock data
    if (url === '/api/ouvrages') return (await apiGetOuvrages()) as T
    if (url === '/api/adherents') return (await apiGetAdherents()) as T
    if (url === '/api/exemplaires') return MOCK_EXEMPLAIRES as T
    if (url === '/api/emprunts') return MOCK_EMPRUNTS as T
    if (url === '/api/reservations') return MOCK_RESERVATIONS as T
    if (url === '/api/auteurs') return MOCK_AUTEURS as T
    if (url === '/api/admin/categories') return MOCK_CATEGORIES as T
    if (url === '/api/admin/parametres') return MOCK_PARAMETRES as T
    if (url === '/api/dashboard') {
      const ouvrages = await apiGetOuvrages()
      return {
        kpis: {
          totalOuvrages: ouvrages.length,
          totalExemplaires: MOCK_EXEMPLAIRES.length,
          exemplairesDisponibles: MOCK_EXEMPLAIRES.filter(e => e.statutExemplaire === 'DISPONIBLE').length,
          tauxDisponibilite: Math.round((MOCK_EXEMPLAIRES.filter(e => e.statutExemplaire === 'DISPONIBLE').length / MOCK_EXEMPLAIRES.length) * 100),
          empruntsEnCours: MOCK_EMPRUNTS.filter(e => e.statut === 'EN_COURS').length,
          empruntsEnRetard: MOCK_EMPRUNTS.filter(e => e.estEnRetard).length,
          reservationsActives: MOCK_RESERVATIONS.filter(r => r.statutReservation === 'EN_ATTENTE' || r.statutReservation === 'DISPONIBLE').length,
        },
        reservationsPrets: MOCK_RESERVATIONS.filter(r => r.statutReservation === 'DISPONIBLE').slice(0, 5).map(r => ({
          id: r.id,
          titreOuvrage: r.titreOuvrage,
          adherentNom: r.adherentNom,
          codeBarres: r.codeBarresAttribue || '',
          heuresRestantes: r.heuresRestantes || 0,
          dateExpiration: r.dateExpiration,
        })),
        overdueLoans: MOCK_EMPRUNTS.filter(e => e.estEnRetard).slice(0, 5).map(e => ({
          id: e.id,
          idAdherent: e.idAdherent,
          adherentNom: e.adherentNom,
          numeroInscription: e.numeroInscription,
          titreOuvrage: e.titreOuvrage,
          codeBarres: e.codeBarres,
          dateRetourPrevue: e.dateRetourPrevue,
          joursRetard: e.joursRetard,
        })),
        activites: [
          { id: 1, type: 'EMPRUNT', titre: 'Nouvel emprunt', detail: 'Jean Dupont a emprunté "Introduction aux algorithmes"', heure: '10:30' },
          { id: 2, type: 'RETOUR', titre: 'Retour ouvrage', detail: 'Sophie Martin a retourné "Base de données : concepts et pratique"', heure: '09:15' },
          { id: 3, type: 'RESERVATION', titre: 'Nouvelle réservation', detail: 'Pierre Bernard a réservé "Réseaux informatiques"', heure: '08:45' },
          { id: 4, type: 'EMPRUNT', titre: 'Nouvel emprunt', detail: 'Marie Durand a emprunté "Programmation fonctionnelle en Scala"', heure: '16:20' },
          { id: 5, type: 'RETOUR', titre: 'Retour ouvrage', detail: 'Thomas Leroy a retourné "Architecture des ordinateurs"', heure: '14:10' },
        ],
        serieSemaine: [
          { jour: 'Lun', emprunts: 12, retours: 8 },
          { jour: 'Mar', emprunts: 15, retours: 10 },
          { jour: 'Mer', emprunts: 18, retours: 12 },
          { jour: 'Jeu', emprunts: 14, retours: 9 },
          { jour: 'Ven', emprunts: 20, retours: 15 },
          { jour: 'Sam', emprunts: 8, retours: 5 },
          { jour: 'Dim', emprunts: 3, retours: 2 },
        ],
      } as T
    }
    if (url === '/api/statistiques') {
      return {
        totalExemplaires: MOCK_EXEMPLAIRES.length,
        repartitionExemplaires: {
          disponible: Math.round((MOCK_EXEMPLAIRES.filter(e => e.statutExemplaire === 'DISPONIBLE').length / MOCK_EXEMPLAIRES.length) * 100),
          emprunte: Math.round((MOCK_EXEMPLAIRES.filter(e => e.statutExemplaire === 'EMPRUNTE').length / MOCK_EXEMPLAIRES.length) * 100),
          reserve: Math.round((MOCK_EXEMPLAIRES.filter(e => e.statutExemplaire === 'RESERVE').length / MOCK_EXEMPLAIRES.length) * 100),
          indisponible: Math.round((MOCK_EXEMPLAIRES.filter(e => e.statutExemplaire === 'PERDU' || e.statutExemplaire === 'RETIRE').length / MOCK_EXEMPLAIRES.length) * 100),
        },
        topOuvrages: [
          { id: 1, titre: 'Introduction aux algorithmes', prets: 45 },
          { id: 2, titre: 'Programmation fonctionnelle en Scala', prets: 32 },
          { id: 3, titre: 'Base de données : concepts et pratique', prets: 28 },
          { id: 4, titre: 'Réseaux informatiques', prets: 24 },
          { id: 5, titre: 'Architecture des ordinateurs', prets: 19 },
        ],
        parCategorie: [
          { id: 1, nomCategorie: 'Étudiant Licence', prets: 120, tauxRetard: '12%', enAlerte: false },
          { id: 2, nomCategorie: 'Étudiant Master', prets: 85, tauxRetard: '8%', enAlerte: false },
          { id: 3, nomCategorie: 'Doctorant', prets: 45, tauxRetard: '4%', enAlerte: false },
          { id: 4, nomCategorie: 'Enseignant', prets: 30, tauxRetard: '2%', enAlerte: false },
          { id: 5, nomCategorie: 'Personnel BIATSS', prets: 15, tauxRetard: '15%', enAlerte: true },
          { id: 6, nomCategorie: 'Externe', prets: 5, tauxRetard: '20%', enAlerte: true },
        ],
      } as T
    }
    if (url === '/api/portail') {
      // Mock portail data for current user (adherent ID 1)
      const adherentMock: Adherent = {
        id: 1,
        idCategorie: 1,
        nom: 'Dupont',
        prenom: 'Jean',
        numero: 'ETU20260001',
        numeroInscription: 'ETU20260001',
        email: 'jean.dupont@etudiant.univ.fr',
        telephone: '06 12 34 56 78',
        adresse: '123 Rue de l\'Université, 75005 Paris',
        dateInscription: '2026-09-01',
        statutAdherent: 'ACTIF',
        categorieNom: 'Étudiant Licence',
        quotaEmprunt: 5,
        dureeEmpruntJours: 14,
        nbEmpruntsActifs: 2,
        nbRetards: 0,
        quotaAtteint: false,
        estBloque: false,
        motifBlocage: null,
        empruntsEnCours: [
          { id: 1, titreOuvrage: 'Introduction aux algorithmes', codeBarres: 'EX-003', dateRetourPrevue: '2026-12-15', estEnRetard: false, joursRetard: 0, nombreRenouvellements: 0 },
          { id: 2, titreOuvrage: 'Programmation fonctionnelle en Scala', codeBarres: 'EX-005', dateRetourPrevue: '2027-01-04', estEnRetard: false, joursRetard: 0, nombreRenouvellements: 0 },
        ],
      }
      return {
        adherent: adherentMock,
        mesEmprunts: adherentMock.empruntsEnCours,
        mesReservations: MOCK_RESERVATIONS.filter(r => r.idAdherent === 1).map(r => ({
          id: r.id,
          idOuvrage: r.idOuvrage,
          titreOuvrage: r.titreOuvrage,
          statutReservation: r.statutReservation,
          codeBarresAttribue: r.codeBarresAttribue,
          dateExpiration: r.dateExpiration,
          heuresRestantes: r.heuresRestantes,
          rangFifo: r.rangFifo || 0,
        })),
      } as T
    }
    if (url.startsWith('/api/ouvrages/')) {
      const id = parseInt(url.split('/')[3])
      const ouvrages = await apiGetOuvrages()
      return ouvrages.find(o => o.id === id) as T
    }
    if (url.startsWith('/api/adherents/')) {
      const id = parseInt(url.split('/')[3])
      const adherents = await apiGetAdherents()
      return adherents.find(a => a.id === id) as T
    }
    if (url.startsWith('/api/exemplaires/ouvrage/')) {
      const ouvrageId = parseInt(url.split('/')[4])
      return MOCK_EXEMPLAIRES.filter(e => e.idOuvrage === ouvrageId) as T
    }
    if (url.startsWith('/api/emprunts/adherent/')) {
      const adherentId = parseInt(url.split('/')[4])
      return MOCK_EMPRUNTS.filter(e => e.idAdherent === adherentId) as T
    }
    if (url.startsWith('/api/reservations/ouvrage/')) {
      const ouvrageId = parseInt(url.split('/')[4])
      return MOCK_RESERVATIONS.filter(r => r.idOuvrage === ouvrageId) as T
    }
    if (url.startsWith('/api/reservations/adherent/')) {
      const adherentId = parseInt(url.split('/')[4])
      return MOCK_RESERVATIONS.filter(r => r.idAdherent === adherentId) as T
    }
    // Default: try real request
    return request<T>(url)
  } catch (e) {
    console.error(`API GET ${url} failed:`, e)
    return null
  }
}

export async function apiPost<T>(url: string, body?: unknown): Promise<T | null> {
  try {
    if (url === '/api/emprunts') return (await apiPostEmprunt(body as { idAdherent: number; codeBarres: string })) as T
    if (url === '/api/retours') { await apiPostRetour(body as { codeBarres: string }); return undefined as T }
    if (url === '/api/ouvrages') { const o = body as Ouvrage; return { ...o, id: Date.now() } as T }
    if (url === '/api/adherents') { const a = body as Adherent; return { ...a, id: Date.now() } as T }
    if (url === '/api/exemplaires') { const e = body as Exemplaire; return { ...e, id: Date.now() } as T }
    if (url === '/api/reservations') { const r = body as ReservationRecord; return { ...r, id: Date.now() } as T }
    if (url === '/api/auteurs') { const a = body as Auteur; return { ...a, id: Date.now() } as T }
    if (url === '/api/admin/categories') { const c = body as CategorieProfil; return { ...c, id: Date.now() } as T }
    return request<T>(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body !== undefined ? JSON.stringify(body) : undefined })
  } catch (e) {
    console.error(`API POST ${url} failed:`, e)
    return null
  }
}

export async function apiPut<T>(url: string, body: unknown): Promise<T | null> {
  try {
    if (url.startsWith('/api/ouvrages/')) { const id = parseInt(url.split('/')[3]); const o = body as Ouvrage; return { ...o, id } as T }
    if (url.startsWith('/api/adherents/')) { const id = parseInt(url.split('/')[3]); const a = body as Adherent; return { ...a, id } as T }
    if (url.startsWith('/api/exemplaires/')) { const id = parseInt(url.split('/')[3]); const e = body as Exemplaire; return { ...e, id } as T }
    if (url.startsWith('/api/auteurs/')) { const id = parseInt(url.split('/')[3]); const a = body as Auteur; return { ...a, id } as T }
    if (url.startsWith('/api/admin/categories/')) { const id = parseInt(url.split('/')[4]); const c = body as CategorieProfil; return { ...c, id } as T }
    if (url.startsWith('/api/admin/parametres/')) { const id = url.split('/')[4]; const p = body as Parametre; return { ...p, codeParametre: id } as T }
    return request<T>(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  } catch (e) {
    console.error(`API PUT ${url} failed:`, e)
    return null
  }
}

export async function apiPatch<T>(url: string, body: unknown): Promise<T | null> {
  try {
    if (url.startsWith('/api/emprunts/') && url.includes('/prolonger')) {
      const id = parseInt(url.split('/')[3])
      const emprunt = MOCK_EMPRUNTS.find(e => e.id === id)
      if (emprunt) {
        emprunt.nombreRenouvellements += 1
        const newDate = new Date(emprunt.dateRetourPrevue)
        newDate.setDate(newDate.getDate() + 14)
        emprunt.dateRetourPrevue = newDate.toISOString().split('T')[0]
        emprunt.estEnRetard = false
        emprunt.joursRetard = 0
        return emprunt as T
      }
    }
    if (url.startsWith('/api/reservations/') && url.includes('/remettre')) {
      const id = parseInt(url.split('/')[3])
      const res = MOCK_RESERVATIONS.find(r => r.id === id)
      if (res) {
        res.statutReservation = 'DISPONIBLE'
        res.codeBarresAttribue = `EX-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`
        res.dateExpiration = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().split('T')[0]
        res.heuresRestantes = 48
        return res as T
      }
    }
    if (url.startsWith('/api/reservations/') && url.includes('/annuler')) {
      const id = parseInt(url.split('/')[3])
      const idx = MOCK_RESERVATIONS.findIndex(r => r.id === id)
      if (idx >= 0) {
        MOCK_RESERVATIONS.splice(idx, 1)
        return { success: true } as T
      }
    }
    if (url.startsWith('/api/adherents/') && url.includes('/statut')) {
      const id = parseInt(url.split('/')[3])
      const adherents = await apiGetAdherents()
      const a = adherents.find(ad => ad.id === id)
      if (a) {
        a.statutAdherent = a.statutAdherent === 'ACTIF' ? 'INACTIF' : 'ACTIF'
        return a as T
      }
    }
    if (url.startsWith('/api/admin/categories/')) {
      const id = parseInt(url.split('/')[4])
      const cat = MOCK_CATEGORIES.find(c => c.id === id)
      if (cat) { Object.assign(cat, body); return cat as T }
    }
    if (url.startsWith('/api/admin/parametres/')) {
      const code = url.split('/')[4]
      const param = MOCK_PARAMETRES.find(p => p.codeParametre === code)
      if (param) { Object.assign(param, body); return param as T }
    }
    return request<T>(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  } catch (e) {
    console.error(`API PATCH ${url} failed:`, e)
    return null
  }
}

// --- Auth helper ---

export async function apiLogin(_email: string, _password: string, role: 'BIBLIOTHECAIRE' | 'ADMIN' | 'ADHERENT'): Promise<SessionUser | null> {
  // Mock login - in real app would call backend
  if (role === 'ADHERENT') {
    return { role: 'ADHERENT', nomComplet: 'Jean Dupont', initiales: 'JD', titre: 'Étudiant Licence', adherentId: 1 }
  }
  return { role: 'BIBLIOTHECAIRE', nomComplet: 'Admin Bibliothécaire', initiales: 'AB', titre: 'Bibliothécaire principal', adherentId: null }
}