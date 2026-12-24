import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Download, FileJson2, Globe2, LoaderCircle, Search, Upload, X } from 'lucide-react'
import { apiGet, apiPost, ApiError } from '../api'
import { ModalShell } from './ModalShell'
import type { Exemplaire, Ouvrage, SessionUser } from '../types'
import { validateOuvragesImport } from '../utils/ouvrageImport'

interface ImportOuvragesModalProps {
  existingOuvrages: Ouvrage[]
  onClose: () => void
  onImported: () => void
  role: SessionUser['role']
}

interface ImportReport {
  ouvragesImportes: number
  auteursCrees: number
  auteursReutilises: number
  exemplairesCrees: number
  elementsIgnores: number
  erreurs: string[]
}

interface ExternalBook {
  isbn: string
  title: string
  publicationYear: number | null
  language: string
  publisher: string
  authors: string
  subject: string
  coverUrl: string | null
}

const SAMPLE_JSON = {
  ouvrages: [
    {
      isbn: '9782100821234',
      titre: 'Architecture des systèmes informatiques',
      sousTitre: 'Conception et organisation',
      edition: '2e édition',
      anneePublication: 2024,
      langue: 'Français',
      editeur: 'Dunod',
      resume: 'Introduction à l’architecture informatique.',
      domaine: 'Informatique',
      classification: '004.2',
      auteurs: [
        {
          nomAuteur: 'Dupont',
          prenomAuteur: 'Jean',
          nationalite: 'Française',
          dateNaissance: '1980-05-12',
          dateDeces: null,
          biographie: 'Auteur spécialisé en informatique.',
          roleAuteur: 'AUTEUR',
        },
      ],
      exemplaires: [
        {
          codeBarres: 'EX000001',
          etat: 'NEUF',
          rayon: 'RAY-A01',
          dateAcquisition: '2026-01-15',
          prixAcquisition: 250,
          statutExemplaire: 'DISPONIBLE',
        },
      ],
    },
  ],
}

export function ImportOuvragesModal({
  existingOuvrages,
  onClose,
  onImported,
  role,
}: ImportOuvragesModalProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [fileText, setFileText] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [codesBarres, setCodesBarres] = useState<string[] | null>(null)
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importErrors, setImportErrors] = useState<string[]>([])
  const [report, setReport] = useState<ImportReport | null>(null)
  const [source, setSource] = useState<'fichier' | 'externe'>('fichier')
  const [externalQuery, setExternalQuery] = useState('')
  const [externalBooks, setExternalBooks] = useState<ExternalBook[]>([])
  const [externalLoading, setExternalLoading] = useState(false)

  useEffect(() => {
    let active = true
    apiGet<Exemplaire[]>('/api/exemplaires')
      .then((exemplaires) => {
        if (active) setCodesBarres((exemplaires ?? []).map((item) => item.codeBarres))
      })
      .catch((error: Error) => {
        if (active) setLookupError(`Impossible de vérifier les codes-barres existants : ${error.message}`)
      })
    return () => {
      active = false
    }
  }, [])

  const validation = useMemo(() => {
    if (fileText === null || codesBarres === null) return null
    return validateOuvragesImport(fileText, existingOuvrages, codesBarres)
  }, [codesBarres, existingOuvrages, fileText])

  async function selectFile(file: File | undefined) {
    if (!file) return
    setFileName(file.name)
    setFileText(null)
    setFileError(null)
    setImportErrors([])
    setReport(null)
    if (!file.name.toLocaleLowerCase().endsWith('.json')) {
      setFileError('Sélectionnez un fichier portant l’extension .json.')
      return
    }
    try {
      setFileText(await file.text())
    } catch (error) {
      setFileError(`Impossible de lire le fichier : ${error instanceof Error ? error.message : 'erreur inconnue'}`)
    }
  }

  function downloadExample() {
    const blob = new Blob([JSON.stringify(SAMPLE_JSON, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'exemple-import-ouvrages.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  async function searchExternal() {
    if (!externalQuery.trim()) return
    setExternalLoading(true)
    setImportErrors([])
    setReport(null)
    try {
      const books = await apiGet<ExternalBook[]>(
        `/api/ouvrages/import-externe?query=${encodeURIComponent(externalQuery.trim())}&limit=12`,
      )
      setExternalBooks(books ?? [])
    } catch (error) {
      setImportErrors([error instanceof Error ? error.message : 'Recherche externe impossible.'])
      setExternalBooks([])
    } finally {
      setExternalLoading(false)
    }
  }

  async function importExternalBooks() {
    if (externalBooks.length === 0) return
    setImporting(true)
    setImportErrors([])
    try {
      const imported = await apiPost<ImportReport>('/api/ouvrages/import', {
        ouvrages: externalBooks.map((book, index) => ({
          isbn: book.isbn,
          titre: book.title,
          edition: null,
          anneePublication: book.publicationYear,
          langue: book.language || 'Français',
          editeur: book.publisher,
          resume: book.subject ? `Sujet principal : ${book.subject}.` : null,
          domaine: book.subject || null,
          classification: null,
          couvertureUrl: book.coverUrl,
          dureeEmpruntJours: 14,
          auteurs: book.authors
            ? [{ nomAuteur: book.authors, prenomAuteur: '', roleAuteur: 'AUTEUR' }]
            : [],
          exemplaires: [{
            codeBarres: `EX-OL-${Date.now()}-${String(index + 1).padStart(2, '0')}`,
            etat: 'NEUF',
            rayon: 'RAY-EXTERNE',
            dateAcquisition: new Date().toISOString().slice(0, 10),
            prixAcquisition: null,
            statutExemplaire: 'DISPONIBLE',
          }],
        })),
      })
      setReport(imported)
      onImported()
    } catch (error) {
      setImportErrors([error instanceof Error ? error.message : 'Échec de l’importation externe.'])
    } finally {
      setImporting(false)
    }
  }

  async function importOuvrages() {
    if (!validation || validation.erreurs.length > 0 || validation.ouvrages.length === 0) return
    setImporting(true)
    setImportErrors([])
    try {
      const imported = await apiPost<ImportReport>('/api/ouvrages/import', {
        ouvrages: validation.ouvrages,
      })
      setReport(imported)
      onImported()
    } catch (error) {
      if (error instanceof ApiError && error.details.length > 0) {
        setImportErrors(error.details)
      } else {
        setImportErrors([error instanceof Error ? error.message : 'Échec de l’importation.'])
      }
    } finally {
      setImporting(false)
    }
  }

  const invalidCount = validation
    ? Math.max(0, validation.total - validation.ouvrages.length)
    : 0

  return (
    <ModalShell
      title="Importer des ouvrages"
      onClose={onClose}
      size="max-w-4xl"
      panelClassName="gap-0 overflow-hidden p-0"
      closeOnBackdrop={!importing}
      closeOnEscape={!importing}
    >
      <section
        aria-labelledby="import-ouvrages-title"
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <header className="flex items-start justify-between gap-gutter-md border-b border-outline px-gutter-lg py-gutter-md">
          <div>
            <h2 id="import-ouvrages-title" className="font-headline text-headline-md text-primary">
              Importer des ouvrages
            </h2>
            <p className="mt-1 text-body-sm text-on-neutral-soft">
              Prévisualisez et validez les données avant leur enregistrement.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer la fenêtre d’importation"
            onClick={onClose}
            disabled={importing}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-DEFAULT border border-outline text-on-neutral-soft hover:bg-surface-container-low disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-gutter-md overflow-y-auto p-gutter-lg">
          {!report && role === 'ADMIN' && (
            <div className="flex gap-gutter-xs rounded-DEFAULT bg-surface-container-low p-gutter-xs">
              <button
                type="button"
                onClick={() => setSource('fichier')}
                className={`h-9 flex-1 rounded-DEFAULT px-gutter-sm font-label text-label-md ${source === 'fichier' ? 'bg-surface text-primary shadow-sm' : 'text-on-neutral-soft'}`}
              >
                <FileJson2 className="mr-2 inline h-4 w-4" aria-hidden="true" />
                Fichier JSON
              </button>
              <button
                type="button"
                onClick={() => setSource('externe')}
                className={`h-9 flex-1 rounded-DEFAULT px-gutter-sm font-label text-label-md ${source === 'externe' ? 'bg-surface text-primary shadow-sm' : 'text-on-neutral-soft'}`}
              >
                <Globe2 className="mr-2 inline h-4 w-4" aria-hidden="true" />
                Open Library
              </button>
            </div>
          )}

          {!report && source === 'externe' && role === 'ADMIN' && (
            <section className="space-y-gutter-md">
              <div className="flex flex-col gap-gutter-sm sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-gutter-sm top-1/2 h-4 w-4 -translate-y-1/2 text-on-neutral-soft" aria-hidden="true" />
                  <input
                    type="search"
                    value={externalQuery}
                    onChange={(event) => setExternalQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        void searchExternal()
                      }
                    }}
                    placeholder="Titre, auteur ou ISBN"
                    className="h-11 w-full rounded-DEFAULT border border-outline-strong bg-surface pl-9 pr-gutter-sm text-on-surface"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void searchExternal()}
                  disabled={!externalQuery.trim() || externalLoading}
                  className="h-11 rounded-DEFAULT bg-accent px-gutter-md font-label text-label-md text-on-accent disabled:opacity-50"
                >
                  {externalLoading ? 'Recherche…' : 'Rechercher'}
                </button>
              </div>

              {externalBooks.length > 0 && (
                <ul className="divide-y divide-outline rounded-DEFAULT border border-outline">
                  {externalBooks.map((book) => (
                    <li key={`${book.isbn}-${book.title}`} className="flex items-center gap-gutter-md px-gutter-sm py-gutter-sm">
                      {book.coverUrl
                        ? <img src={book.coverUrl} alt="" className="h-16 w-12 rounded object-cover" />
                        : <div className="h-16 w-12 rounded bg-surface-container-high" />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-label text-label-md text-on-surface">{book.title}</p>
                        <p className="text-label-sm text-on-neutral-soft">{book.authors || 'Auteur inconnu'} · {book.publicationYear || 'Année inconnue'}</p>
                        <p className="truncate text-label-sm text-on-neutral-soft">ISBN {book.isbn}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {!report && source === 'fichier' && (
            <>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault()
                  setDragging(false)
                  void selectFile(event.dataTransfer.files[0])
                }}
                className={`flex min-h-40 w-full flex-col items-center justify-center gap-gutter-sm rounded-md border-2 border-dashed p-gutter-lg text-center transition-colors ${
                  dragging ? 'border-primary bg-info-soft' : 'border-outline-strong bg-surface-container-low hover:border-primary'
                }`}
              >
                <Upload className="h-7 w-7 text-primary" aria-hidden="true" />
                <span className="font-label text-label-lg text-primary">
                  Déposez votre fichier JSON ici
                </span>
                <span className="text-body-sm text-on-neutral-soft">
                  ou cliquez pour le sélectionner sur votre ordinateur
                </span>
                <span className="rounded-full bg-surface px-gutter-sm py-gutter-xs text-label-sm text-on-neutral-soft">
                  Format accepté : .json
                </span>
              </button>
              <input
                ref={fileInput}
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  void selectFile(file)
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex min-w-0 items-center gap-gutter-sm text-body-sm text-on-neutral-soft">
                  <FileJson2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{fileName || 'Aucun fichier sélectionné'}</span>
                </div>
                <button
                  type="button"
                  onClick={downloadExample}
                  className="inline-flex h-9 items-center gap-gutter-xs rounded-DEFAULT border border-outline-strong px-gutter-sm font-label text-label-sm text-primary hover:bg-surface-container-low"
                >
                  <Download className="h-4 w-4" aria-hidden="true" /> Télécharger un exemple
                </button>
              </div>

              {lookupError && (
                <div role="alert" className="rounded-DEFAULT bg-danger-soft p-gutter-sm text-body-sm text-on-danger-soft">
                  {lookupError}
                </div>
              )}
              {fileError && (
                <div role="alert" className="rounded-DEFAULT bg-danger-soft p-gutter-sm text-body-sm text-on-danger-soft">
                  {fileError}
                </div>
              )}
              {fileText !== null && codesBarres === null && !lookupError && (
                <p role="status" className="text-body-sm text-on-neutral-soft">
                  Vérification des codes-barres en base…
                </p>
              )}

              {validation && (
                <section aria-labelledby="import-preview-title" className="space-y-gutter-sm">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <h3 id="import-preview-title" className="font-label text-label-lg text-primary">
                      Prévisualisation
                    </h3>
                    <div className="flex flex-wrap gap-gutter-xs text-label-sm">
                      <span className="rounded-full bg-surface-container-low px-gutter-sm py-gutter-xs">
                        {validation.total} détecté(s)
                      </span>
                      <span className="rounded-full bg-success-soft px-gutter-sm py-gutter-xs text-on-success-soft">
                        {validation.ouvrages.length} valide(s)
                      </span>
                      <span className="rounded-full bg-danger-soft px-gutter-sm py-gutter-xs text-on-danger-soft">
                        {invalidCount} avec erreur(s)
                      </span>
                    </div>
                  </div>

                  {validation.apercu.length > 0 && (
                    <ul className="divide-y divide-outline rounded-DEFAULT border border-outline">
                      {validation.apercu.slice(0, 8).map((item) => (
                        <li key={item.index} className="flex items-center justify-between gap-gutter-sm px-gutter-sm py-2">
                          <div className="min-w-0">
                            <p className="truncate font-label text-label-md text-on-surface">
                              {item.index}. {item.titre}
                            </p>
                            <p className="text-label-sm text-on-neutral-soft">
                              {item.auteurs} auteur(s) · {item.exemplaires} exemplaire(s)
                            </p>
                          </div>
                          {item.valide
                            ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-label="Valide" />
                            : <AlertCircle className="h-4 w-4 shrink-0 text-danger" aria-label="Contient des erreurs" />}
                        </li>
                      ))}
                    </ul>
                  )}
                  {validation.total > 8 && (
                    <p className="text-label-sm text-on-neutral-soft">
                      Affichage des 8 premiers ouvrages sur {validation.total}.
                    </p>
                  )}

                  {validation.erreurs.length > 0 && (
                    <div role="alert" className="space-y-1 rounded-DEFAULT border border-danger-soft bg-danger-soft p-gutter-sm">
                      <h4 className="font-label text-label-md text-on-danger-soft">
                        Corrigez ces erreurs avant l’importation
                      </h4>
                      <ul className="max-h-40 list-inside list-disc overflow-y-auto text-body-sm text-on-danger-soft">
                        {validation.erreurs.map((error, index) => <li key={`${index}-${error}`}>{error}</li>)}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {importErrors.length > 0 && (
                <div role="alert" className="space-y-1 rounded-DEFAULT bg-danger-soft p-gutter-sm text-body-sm text-on-danger-soft">
                  {importErrors.map((error, index) => <p key={`${index}-${error}`}>{error}</p>)}
                </div>
              )}
            </>
          )}

          {report && (
            <div className="space-y-gutter-md" role="status" aria-live="polite">
              <div className="flex items-start gap-gutter-sm rounded-md border border-success-soft bg-success-soft p-gutter-md">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
                <div>
                  <h3 className="font-label text-label-lg text-on-success-soft">Importation terminée</h3>
                  <p className="text-body-sm text-on-surface">
                    {report.ouvragesImportes} ouvrage(s), {report.auteursCrees} auteur(s) créé(s),{' '}
                    {report.auteursReutilises} réutilisé(s), {report.exemplairesCrees} exemplaire(s).
                  </p>
                  <p className="text-body-sm text-on-neutral-soft">
                    Éléments ignorés : {report.elementsIgnores}.
                  </p>
                </div>
              </div>
              {report.erreurs.length > 0 && (
                <ul className="list-inside list-disc text-body-sm text-on-danger-soft">
                  {report.erreurs.map((error, index) => <li key={`${index}-${error}`}>{error}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-gutter-sm border-t border-outline bg-surface-container-low px-gutter-lg py-gutter-md">
          <button
            type="button"
            onClick={onClose}
            disabled={importing}
            className="h-10 rounded-md border border-outline-strong bg-surface px-gutter-md font-label text-label-md text-primary disabled:opacity-50"
          >
            {report ? 'Fermer' : 'Annuler'}
          </button>
          {!report && (
            <button
              type="button"
              onClick={() => void (source === 'externe'
                ? importExternalBooks()
                : importOuvrages())}
              disabled={
                importing
                || (source === 'fichier'
                  ? codesBarres === null || Boolean(lookupError)
                    || !validation || validation.erreurs.length > 0
                    || validation.ouvrages.length === 0
                  : externalBooks.length === 0)
              }
              className="inline-flex h-10 items-center gap-gutter-xs rounded-md bg-accent px-gutter-md font-label text-label-md text-on-accent hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {importing && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {importing ? 'Importation en cours…' : 'Importer les ouvrages'}
            </button>
          )}
        </footer>
      </section>
    </ModalShell>
  )
}
