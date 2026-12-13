import type { Ouvrage } from '../types'

export interface OuvrageImportAuteur {
  nomAuteur: string
  prenomAuteur?: string
  nationalite?: string
  dateNaissance?: string
  dateDeces?: string
  biographie?: string
  roleAuteur?: 'AUTEUR' | 'COAUTEUR' | 'TRADUCTEUR' | 'DIRECTEUR'
}

export interface OuvrageImportExemplaire {
  codeBarres: string
  etat: 'NEUF' | 'BON' | 'ABIME' | 'DETERIORE'
  rayon: string
  dateAcquisition: string
  prixAcquisition?: number
  statutExemplaire: 'DISPONIBLE' | 'PERDU' | 'RETIRE'
}

export interface OuvrageImport {
  isbn?: string
  titre: string
  sousTitre?: string
  edition?: string
  anneePublication?: number
  langue?: string
  editeur?: string
  resume?: string
  domaine?: string
  classification?: string
  auteurs: OuvrageImportAuteur[]
  exemplaires: OuvrageImportExemplaire[]
}

export interface ImportPreviewRow {
  index: number
  titre: string
  auteurs: number
  exemplaires: number
  valide: boolean
}

export interface OuvrageImportValidation {
  ouvrages: OuvrageImport[]
  apercu: ImportPreviewRow[]
  erreurs: string[]
  total: number
}

const ETATS = ['NEUF', 'BON', 'ABIME', 'DETERIORE'] as const
const STATUTS = ['DISPONIBLE', 'EMPRUNTE', 'RESERVE', 'PERDU', 'RETIRE'] as const
const ROLES_AUTEUR = ['AUTEUR', 'COAUTEUR', 'TRADUCTEUR', 'DIRECTEUR'] as const
const MAX_PRICE = 99_999_999.99

type JsonObject = Record<string, unknown>

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function addUnknownPropertyErrors(
  value: JsonObject,
  allowed: readonly string[],
  path: string,
  errors: string[],
) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) errors.push(`${path}.${key} : propriété inconnue.`)
  }
}

function readField(
  value: JsonObject,
  name: string,
  alias: string | undefined,
  path: string,
  errors: string[],
): unknown {
  const hasName = Object.prototype.hasOwnProperty.call(value, name)
  const hasAlias = alias !== undefined && Object.prototype.hasOwnProperty.call(value, alias)
  if (hasName && hasAlias) errors.push(`${path}.${name} : utilisez un seul nom de propriété, pas les deux variantes.`)
  return hasName ? value[name] : alias && hasAlias ? value[alias] : undefined
}

function optionalString(
  value: JsonObject,
  name: string,
  alias: string | undefined,
  maxLength: number,
  path: string,
  errors: string[],
): string | undefined {
  const raw = readField(value, name, alias, path, errors)
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'string') {
    errors.push(`${path}.${name} : une chaîne de caractères est attendue.`)
    return undefined
  }
  const result = raw.trim()
  if (result.length > maxLength) errors.push(`${path}.${name} : maximum ${maxLength} caractères.`)
  return result || undefined
}

function requiredString(
  value: JsonObject,
  name: string,
  alias: string | undefined,
  maxLength: number,
  path: string,
  errors: string[],
): string {
  const result = optionalString(value, name, alias, maxLength, path, errors)
  if (!result) {
    errors.push(`${path}.${name} : ce champ est obligatoire.`)
    return ''
  }
  return result
}

function optionalYear(
  value: JsonObject,
  path: string,
  errors: string[],
): number | undefined {
  const raw = readField(value, 'anneePublication', 'annee_publication', path, errors)
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1 || raw > 32767) {
    errors.push(`${path}.anneePublication : l'année doit être un entier entre 1 et 32767.`)
    return undefined
  }
  return raw
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

function optionalDate(
  value: JsonObject,
  name: string,
  alias: string,
  path: string,
  errors: string[],
  required: boolean,
): string | undefined {
  const raw = readField(value, name, alias, path, errors)
  if (raw === undefined || raw === null || raw === '') {
    if (required) errors.push(`${path}.${name} : une date au format AAAA-MM-JJ est obligatoire.`)
    return undefined
  }
  if (typeof raw !== 'string' || !isIsoDate(raw)) {
    errors.push(`${path}.${name} : utilisez une date valide au format AAAA-MM-JJ.`)
    return undefined
  }
  return raw
}

function normalizeEnum(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/[\s-]+/g, '_')
    .toUpperCase()
}

function isbnKey(value: string): string {
  return value.replace(/[^a-z0-9]/gi, '').toUpperCase()
}

function barcodeKey(value: string): string {
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase()
}

function readAuteur(value: unknown, path: string, errors: string[]): OuvrageImportAuteur | null {
  if (!isObject(value)) {
    errors.push(`${path} : un objet auteur est attendu.`)
    return null
  }
  const before = errors.length
  addUnknownPropertyErrors(value, [
    'nomAuteur', 'nom_auteur', 'prenomAuteur', 'prenom_auteur', 'nationalite',
    'dateNaissance', 'date_naissance', 'dateDeces', 'date_deces', 'biographie',
    'roleAuteur', 'role_auteur',
  ], path, errors)
  const nomAuteur = requiredString(value, 'nomAuteur', 'nom_auteur', 100, path, errors)
  const prenomAuteur = optionalString(value, 'prenomAuteur', 'prenom_auteur', 100, path, errors)
  const nationalite = optionalString(value, 'nationalite', undefined, 50, path, errors)
  const biographie = optionalString(value, 'biographie', undefined, 2000, path, errors)
  const dateNaissance = optionalDate(value, 'dateNaissance', 'date_naissance', path, errors, false)
  const dateDeces = optionalDate(value, 'dateDeces', 'date_deces', path, errors, false)
  const roleRaw = optionalString(value, 'roleAuteur', 'role_auteur', 20, path, errors)
  let roleAuteur: OuvrageImportAuteur['roleAuteur']
  if (roleRaw) {
    const normalized = normalizeEnum(roleRaw)
    if (!ROLES_AUTEUR.includes(normalized as (typeof ROLES_AUTEUR)[number])) {
      errors.push(`${path}.roleAuteur : rôle inconnu.`)
    } else {
      roleAuteur = normalized as OuvrageImportAuteur['roleAuteur']
    }
  }
  if (dateNaissance && dateDeces && dateDeces < dateNaissance) {
    errors.push(`${path}.dateDeces : la date de décès précède la date de naissance.`)
  }
  if (errors.length !== before) return null
  return { nomAuteur, prenomAuteur, nationalite, dateNaissance, dateDeces, biographie, roleAuteur }
}

function readExemplaire(
  value: unknown,
  path: string,
  errors: string[],
  codesConnus: Set<string>,
): OuvrageImportExemplaire | null {
  if (!isObject(value)) {
    errors.push(`${path} : un objet exemplaire est attendu.`)
    return null
  }
  const before = errors.length
  addUnknownPropertyErrors(value, [
    'codeBarres', 'code_barres', 'etat', 'rayon', 'dateAcquisition', 'date_acquisition',
    'prixAcquisition', 'prix_acquisition', 'statutExemplaire', 'statut_exemplaire',
  ], path, errors)
  const codeBarres = requiredString(value, 'codeBarres', 'code_barres', 30, path, errors)
  if (codeBarres) {
    const key = barcodeKey(codeBarres)
    if (codesConnus.has(key)) errors.push(`${path}.codeBarres : code-barres déjà présent dans la base ou le fichier.`)
    codesConnus.add(key)
  }
  const etatRaw = requiredString(value, 'etat', undefined, 20, path, errors)
  const rayon = requiredString(value, 'rayon', undefined, 30, path, errors)
  const dateAcquisition = optionalDate(value, 'dateAcquisition', 'date_acquisition', path, errors, true)
  const priceRaw = readField(value, 'prixAcquisition', 'prix_acquisition', path, errors)
  let prixAcquisition: number | undefined
  if (priceRaw !== undefined && priceRaw !== null) {
    if (
      typeof priceRaw !== 'number'
      || !Number.isFinite(priceRaw)
      || priceRaw < 0
      || priceRaw > MAX_PRICE
      || Math.round(priceRaw * 100) !== priceRaw * 100
    ) {
      errors.push(`${path}.prixAcquisition : le prix doit être positif ou nul, avec au plus deux décimales.`)
    } else {
      prixAcquisition = priceRaw
    }
  }
  const statusRaw = optionalString(value, 'statutExemplaire', 'statut_exemplaire', 15, path, errors)
  const normalizedEtat = normalizeEnum(etatRaw)
  const normalizedStatus = normalizeEnum(statusRaw ?? 'DISPONIBLE')
  if (!ETATS.includes(normalizedEtat as (typeof ETATS)[number])) {
    errors.push(`${path}.etat : état non autorisé (NEUF, BON, ABIME, DETERIORE).`)
  }
  if (!STATUTS.includes(normalizedStatus as (typeof STATUTS)[number])) {
    errors.push(`${path}.statutExemplaire : statut non autorisé.`)
  } else if (normalizedStatus === 'EMPRUNTE' || normalizedStatus === 'RESERVE') {
    errors.push(`${path}.statutExemplaire : EMPRUNTE et RESERVE nécessitent des données de prêt/réservation absentes du format.`);
  }
  if (errors.length !== before || !dateAcquisition) return null
  return {
    codeBarres,
    etat: normalizedEtat as OuvrageImportExemplaire['etat'],
    rayon,
    dateAcquisition,
    prixAcquisition,
    statutExemplaire: normalizedStatus as OuvrageImportExemplaire['statutExemplaire'],
  }
}

export function validateOuvragesImport(
  jsonText: string,
  existingOuvrages: Ouvrage[],
  existingCodesBarres: string[],
): OuvrageImportValidation {
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText) as unknown
  } catch {
    return { ouvrages: [], apercu: [], erreurs: ['Le fichier ne contient pas un JSON valide.'], total: 0 }
  }
  if (!isObject(parsed)) {
    return { ouvrages: [], apercu: [], erreurs: ['La racine du JSON doit être un objet.'], total: 0 }
  }

  const erreurs: string[] = []
  addUnknownPropertyErrors(parsed, ['ouvrages'], 'racine', erreurs)
  if (!Array.isArray(parsed.ouvrages)) {
    erreurs.push('La propriété « ouvrages » doit être un tableau.')
    return { ouvrages: [], apercu: [], erreurs, total: 0 }
  }
  if (parsed.ouvrages.length === 0) {
    erreurs.push('Le tableau « ouvrages » doit contenir au moins un ouvrage.')
  }

  const isbnConnus = new Set(existingOuvrages.flatMap((ouvrage) => ouvrage.isbn ? [isbnKey(ouvrage.isbn)] : []))
  const codesConnus = new Set(existingCodesBarres.map(barcodeKey))
  const ouvrages: OuvrageImport[] = []
  const apercu: ImportPreviewRow[] = []

  parsed.ouvrages.forEach((value: unknown, index: number) => {
    const chemin = `ouvrages[${index}]`
    const before = erreurs.length
    if (!isObject(value)) {
      erreurs.push(`${chemin} : un objet ouvrage est attendu.`)
      apercu.push({ index: index + 1, titre: `Ouvrage ${index + 1}`, auteurs: 0, exemplaires: 0, valide: false })
      return
    }

    addUnknownPropertyErrors(value, [
      'isbn', 'titre', 'sousTitre', 'sous_titre', 'edition', 'anneePublication', 'annee_publication',
      'langue', 'editeur', 'resume', 'domaine', 'classification', 'auteurs', 'exemplaires',
    ], chemin, erreurs)
    const titre = requiredString(value, 'titre', undefined, 200, chemin, erreurs)
    const isbn = optionalString(value, 'isbn', undefined, 17, chemin, erreurs)
    const sousTitre = optionalString(value, 'sousTitre', 'sous_titre', 200, chemin, erreurs)
    const edition = optionalString(value, 'edition', undefined, 50, chemin, erreurs)
    const anneePublication = optionalYear(value, chemin, erreurs)
    const langue = optionalString(value, 'langue', undefined, 30, chemin, erreurs)
    const editeur = optionalString(value, 'editeur', undefined, 100, chemin, erreurs)
    const resume = optionalString(value, 'resume', undefined, 2000, chemin, erreurs)
    const domaine = optionalString(value, 'domaine', undefined, 100, chemin, erreurs)
    const classification = optionalString(value, 'classification', undefined, 30, chemin, erreurs)

    if (isbn) {
      const key = isbnKey(isbn)
      if (isbnConnus.has(key)) erreurs.push(`${chemin}.isbn : ISBN déjà présent dans la base ou le fichier.`)
      isbnConnus.add(key)
    }

    const auteursRaw = value.auteurs
    const auteurs: OuvrageImportAuteur[] = []
    if (auteursRaw !== undefined && !Array.isArray(auteursRaw)) {
      erreurs.push(`${chemin}.auteurs : un tableau est attendu.`)
    } else if (Array.isArray(auteursRaw)) {
      auteursRaw.forEach((auteur: unknown, auteurIndex: number) => {
        const parsedAuteur = readAuteur(auteur, `${chemin}.auteurs[${auteurIndex}]`, erreurs)
        if (parsedAuteur) auteurs.push(parsedAuteur)
      })
    }

    const exemplairesRaw = value.exemplaires
    const exemplaires: OuvrageImportExemplaire[] = []
    if (exemplairesRaw !== undefined && !Array.isArray(exemplairesRaw)) {
      erreurs.push(`${chemin}.exemplaires : un tableau est attendu.`)
    } else if (Array.isArray(exemplairesRaw)) {
      exemplairesRaw.forEach((exemplaire: unknown, exemplaireIndex: number) => {
        const parsedExemplaire = readExemplaire(
          exemplaire,
          `${chemin}.exemplaires[${exemplaireIndex}]`,
          erreurs,
          codesConnus,
        )
        if (parsedExemplaire) {
          exemplaires.push(parsedExemplaire)
        }
      })
    }

    const valide = erreurs.length === before
    apercu.push({ index: index + 1, titre: titre || `Ouvrage ${index + 1}`, auteurs: auteurs.length, exemplaires: exemplaires.length, valide })
    if (valide) {
      ouvrages.push({
        isbn, titre, sousTitre, edition, anneePublication, langue, editeur, resume, domaine, classification,
        auteurs, exemplaires,
      })
    }
  })

  return { ouvrages, apercu, erreurs, total: parsed.ouvrages.length }
}
