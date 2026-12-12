import type { SessionUser } from './types'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || ''
const TOKEN_KEY = 'bibu_token'

export interface AuthResponse {
  token: string
  role: SessionUser['role']
  configuration2faRequise: boolean
  verification2faRequise: boolean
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

export interface TwoFactorSetup {
  secret: string
  qrCodeBase64: string
  qrCodeUrl: string
}

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function clearAccessToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(url: string, options: RequestInit = {}, authenticate = true): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const token = authenticate ? getAccessToken() : null
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${BASE_URL}${url}`, { ...options, headers })
  if (!response.ok) {
    const text = await response.text()
    let message = text
    try {
      const body: { error?: string; detail?: string; message?: string } = JSON.parse(text)
      message = body.error ?? body.detail ?? body.message ?? text
    } catch {
      // The response body was not JSON; keep its text as the error.
    }
    if (response.status === 401 && authenticate) clearAccessToken()
    throw new Error(message || `Le serveur a répondu ${response.status}`)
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

export function apiPut<T>(url: string, body: unknown): Promise<T> {
  return request<T>(url, { method: 'PUT', body: JSON.stringify(body) })
}

export function apiPatch<T>(url: string, body?: unknown): Promise<T> {
  return request<T>(url, {
    method: 'PATCH',
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export async function apiLogin(identifiant: string, password: string): Promise<AuthResponse> {
  const result = await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifiant, password }),
  }, false)
  localStorage.setItem(TOKEN_KEY, result.token)
  return result
}

export async function apiGetTwoFactorSetup(): Promise<TwoFactorSetup> {
  return request<TwoFactorSetup>('/api/2fa/setup')
}

export async function apiVerifyTwoFactor(code: string): Promise<SessionUser> {
  const result = await apiPost<AuthResponse>('/api/auth/verify-2fa', { code })
  localStorage.setItem(TOKEN_KEY, result.token)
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
