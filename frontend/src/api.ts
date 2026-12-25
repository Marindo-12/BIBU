import type { SessionUser } from './types'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || ''
const TOKEN_KEY = 'bibu_token'
const TRUSTED_DEVICE_KEY = 'bibu_trusted_device'

export function resolveApiAssetUrl(url: string | null | undefined): string {
  if (!url) return ''
  if (/^(https?:|data:|blob:)/i.test(url)) return url
  return `${BASE_URL}${url}`
}

export class ApiError extends Error {
  readonly status: number
  readonly details: string[]

  constructor(
    message: string,
    status: number,
    details: string[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export interface AuthResponse {
  token: string
  role: SessionUser['role']
  configuration2faRequise: boolean
  verification2faRequise: boolean
  trustedDeviceToken: string | null
  utilisateur: {
    id: number
    identifiant: string
    nom: string
    prenom: string
    email: string | null
    role: SessionUser['role']
    adherentId: number | null
    categorie: string
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function clearAccessToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(url: string, options: RequestInit = {}, authenticate = true): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const token = authenticate ? getAccessToken() : null
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${BASE_URL}${url}`, { ...options, headers })
  if (!response.ok) {
    const text = await response.text()
    let message = text
    let details: string[] = []
    try {
      const body: unknown = JSON.parse(text)
      if (typeof body === 'object' && body !== null && !Array.isArray(body)) {
        const payload = body as {
          error?: unknown
          detail?: unknown
          message?: unknown
          errors?: unknown
        }
        message = [payload.error, payload.detail, payload.message].find(
          (value): value is string => typeof value === 'string',
        ) ?? text
        details = Array.isArray(payload.errors)
          ? payload.errors.filter((value): value is string => typeof value === 'string')
          : []
      }
    } catch {
      // The response body was not JSON; keep its text as the error.
    }
    if (response.status === 401 && authenticate) clearAccessToken()
    const readableStatus: Record<number, string> = {
      400: 'Certaines informations sont invalides. Vérifiez les champs et réessayez.',
      401: 'Votre session a expiré. Reconnectez-vous puis réessayez.',
      403: 'Votre compte ne dispose pas des droits nécessaires pour effectuer cette action.',
      404: 'La page ou l’élément demandé est introuvable.',
      409: 'Cette opération ne peut pas être effectuée avec les informations actuelles.',
      413: 'Le fichier envoyé est trop volumineux.',
      429: 'Trop de tentatives. Attendez un moment avant de réessayer.',
      500: 'Une erreur interne est survenue. Réessayez plus tard ou contactez un administrateur.',
      502: 'Le serveur est temporairement indisponible. Réessayez dans quelques instants.',
      503: 'Le service est momentanément indisponible. Réessayez dans quelques instants.',
    }
    const genericMessages = new Set(['', text, `Le serveur a répondu ${response.status}`, 'Internal Server Error'])
    const friendlyMessage = genericMessages.has(message.trim())
      ? readableStatus[response.status] || 'Une erreur est survenue. Réessayez ou contactez un administrateur.'
      : message
    throw new ApiError(friendlyMessage, response.status, details)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export function apiGet<T>(url: string): Promise<T> {
  return request<T>(url)
}

export function apiPost<T>(url: string, body?: unknown): Promise<T> {
  return request<T>(url, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  }, url !== '/api/auth/login')
}

export function apiUploadCover(file: File): Promise<{ url: string }> {
  const form = new FormData()
  form.append('file', file)
  return request<{ url: string }>('/api/ouvrages/couvertures', { method: 'POST', body: form })
}

export function apiPut<T>(url: string, body: unknown): Promise<T> {
  return request<T>(url, { method: 'PUT', body: JSON.stringify(body) })
}

export function apiPatch<T>(url: string, body?: unknown): Promise<T> {
  return request<T>(url, {
    method: 'PATCH',
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export function apiDelete<T = void>(url: string): Promise<T> {
  return request<T>(url, { method: 'DELETE' })
}

export async function apiDownloadPdf(url: string, filename: string): Promise<void> {
  const token = getAccessToken()
  const headers = new Headers()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(url, { headers })
  if (!response.ok) throw new ApiError('Impossible de télécharger le certificat.', response.status)
  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(objectUrl)
}

export async function apiLogin(identifiant: string, password: string): Promise<AuthResponse> {
  const result = await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifiant, password, trustedDeviceToken: localStorage.getItem(TRUSTED_DEVICE_KEY) }),
  }, false)
  localStorage.setItem(TOKEN_KEY, result.token)
  return result
}

export async function apiRequestPasswordReset(email: string): Promise<void> {
  await request('/api/auth/password-reset/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }, false)
}

export async function apiResetPassword(token: string, nouveauMotDePasse: string): Promise<void> {
  await request('/api/auth/password-reset/confirm', {
    method: 'POST',
    body: JSON.stringify({ token, nouveauMotDePasse }),
  }, false)
}

export async function apiResendTwoFactorCode(): Promise<void> {
  await apiPost<{ message: string }>('/api/auth/resend-2fa')
}

export async function apiVerifyTwoFactor(code: string, rememberDevice: boolean): Promise<SessionUser> {
  const result = await apiPost<AuthResponse>('/api/auth/verify-2fa', { code, rememberDevice })
  localStorage.setItem(TOKEN_KEY, result.token)
  if (result.trustedDeviceToken) localStorage.setItem(TRUSTED_DEVICE_KEY, result.trustedDeviceToken)
  return toSessionUser(result)
}

export async function apiGetCurrentUser(): Promise<SessionUser> {
  const result = await apiGet<AuthResponse['utilisateur']>('/api/auth/me')
  return {
    role: result.role,
    nomComplet: `${result.prenom} ${result.nom}`.trim(),
    initiales: `${result.prenom[0] ?? ''}${result.nom[0] ?? ''}`.toUpperCase(),
    titre: result.categorie,
    adherentId: result.adherentId,
  }
}

export async function apiLogout(): Promise<void> {
  try {
    await apiPost('/api/auth/logout')
  } finally {
    clearAccessToken()
  }
}

function toSessionUser(result: AuthResponse): SessionUser {
  const user = result.utilisateur
  return {
    role: result.role,
    nomComplet: `${user.prenom} ${user.nom}`.trim(),
    initiales: `${user.prenom[0] ?? ''}${user.nom[0] ?? ''}`.toUpperCase(),
    titre: user.categorie,
    adherentId: user.adherentId,
  }
}
