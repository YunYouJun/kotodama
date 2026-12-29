import { normalizeServerUrl } from '~/utils/validate'

export const DEFAULT_YUNLE_API_URL = 'https://api.yunle.fun'
export const DEFAULT_YUNLE_AUTH_ISSUER = (import.meta.env.VITE_YUNLE_OIDC_ISSUER as string | undefined)?.trim() || 'https://auth.yunle.fun/api/auth'
export const DEFAULT_YUNLE_CLIENT_ID = (import.meta.env.VITE_YUNLE_OIDC_CLIENT_ID as string | undefined)?.trim() || 'kotodama-web'
export const DEFAULT_YUNLE_RESOURCE = (import.meta.env.VITE_YUNLE_OIDC_RESOURCE as string | undefined)?.trim() || 'https://api.yunle.fun'
export const DEFAULT_YUNLE_SCOPE = 'openid profile email offline_access'
export const OIDC_TX_STORAGE_KEY = 'kotodama:yunle-oidc-tx'

const TRANSACTION_TTL_MS = 10 * 60_000
const LOOPBACK_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '[::1]',
  '::1',
])
const CALLBACK_QUERY_KEYS = [
  'code',
  'state',
  'iss',
  'error',
  'error_description',
  'session_state',
] as const

interface StoredOidcTransaction {
  v: 1
  serverURL: string
  issuer: string
  clientId: string
  redirectUri: string
  resource: string
  scope: string
  state: string
  codeVerifier: string
  returnSpace?: string
  expiresAt: number
}

export interface StartYunleOidcOptions {
  serverURL: string
  issuer?: string
  clientId?: string
  resource?: string
  scope?: string
  returnSpace?: string
}

export interface YunleOidcSessionResult {
  serverURL: string
  accessToken: string
  refreshToken?: string
  expiresIn?: number
  expiresAt?: number
  issuer: string
  clientId: string
  resource: string
  displayName: string
  email: string
  returnSpace?: string
}

export interface RefreshYunleOidcOptions {
  issuer: string
  clientId: string
  resource: string
  refreshToken: string
}

export type RefreshYunleOidcResult
  = | {
    ok: true
    accessToken: string
    refreshToken?: string
    expiresIn?: number
    expiresAt?: number
  }
  | {
    ok: false
    invalidGrant: boolean
    message: string
  }

const inFlightRefresh = new Map<string, Promise<RefreshYunleOidcResult>>()

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1)
    binary += String.fromCharCode(bytes[i]!)
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function generateRandomBase64Url(byteLength = 32): string {
  if (!globalThis.crypto?.getRandomValues)
    throw new Error('Web Crypto API is unavailable')
  const bytes = new Uint8Array(byteLength)
  globalThis.crypto.getRandomValues(bytes)
  return encodeBase64Url(bytes)
}

async function derivePkceChallenge(verifier: string): Promise<string> {
  if (!globalThis.crypto?.subtle?.digest)
    throw new Error('Web Crypto SHA-256 is unavailable')
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return encodeBase64Url(new Uint8Array(digest))
}

function normalizeIssuer(raw: string): string {
  const url = new URL(raw.trim())
  const isLoopback = url.protocol === 'http:' && LOOPBACK_HOSTS.has(url.hostname.toLowerCase())
  if ((url.protocol !== 'https:' && !isLoopback) || url.username || url.password || url.hash || url.search)
    throw new Error(`Invalid OIDC issuer URL: ${raw}`)
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`
}

function scrubCallbackUrl(): void {
  if (typeof window === 'undefined' || typeof window.history?.replaceState !== 'function')
    return
  try {
    const url = new URL(window.location.href)
    let modified = false
    for (const key of CALLBACK_QUERY_KEYS) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key)
        modified = true
      }
    }
    if (modified)
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }
  catch {
    // Ignore history restrictions
  }
}

function readStoredTransaction(): StoredOidcTransaction | null {
  try {
    const raw = sessionStorage.getItem(OIDC_TX_STORAGE_KEY)
    if (!raw)
      return null
    const parsed = JSON.parse(raw) as Partial<StoredOidcTransaction>
    if (
      parsed.v !== 1
      || typeof parsed.serverURL !== 'string'
      || typeof parsed.issuer !== 'string'
      || typeof parsed.clientId !== 'string'
      || typeof parsed.redirectUri !== 'string'
      || typeof parsed.resource !== 'string'
      || typeof parsed.scope !== 'string'
      || typeof parsed.state !== 'string'
      || typeof parsed.codeVerifier !== 'string'
      || typeof parsed.expiresAt !== 'number'
      || !Number.isFinite(parsed.expiresAt)
    ) {
      return null
    }
    return parsed as StoredOidcTransaction
  }
  catch {
    return null
  }
}

export async function startYunleOidcLogin(options: StartYunleOidcOptions): Promise<void> {
  if (typeof window === 'undefined')
    throw new Error('OIDC login requires a browser environment')

  const serverURL = normalizeServerUrl(options.serverURL)
  if (!serverURL)
    throw new Error('Invalid Yunle Comments server URL')

  const issuer = normalizeIssuer(options.issuer ?? DEFAULT_YUNLE_AUTH_ISSUER)
  const clientId = (options.clientId ?? DEFAULT_YUNLE_CLIENT_ID).trim()
  const resource = (options.resource ?? DEFAULT_YUNLE_RESOURCE).trim()
  const scope = (options.scope ?? DEFAULT_YUNLE_SCOPE).trim()
  const redirectUri = `${window.location.origin}/auth/callback`

  const state = generateRandomBase64Url(32)
  const codeVerifier = generateRandomBase64Url(32)
  const codeChallenge = await derivePkceChallenge(codeVerifier)

  const returnSpace = options.returnSpace?.trim() || undefined
  const tx: StoredOidcTransaction = {
    v: 1,
    serverURL,
    issuer,
    clientId,
    redirectUri,
    resource,
    scope,
    state,
    codeVerifier,
    ...(returnSpace
      ? { returnSpace }
      : {}),
    expiresAt: Date.now() + TRANSACTION_TTL_MS,
  }
  sessionStorage.setItem(OIDC_TX_STORAGE_KEY, JSON.stringify(tx))

  const authorizeUrl = new URL(`${issuer}/oauth2/authorize`)
  authorizeUrl.searchParams.set('response_type', 'code')
  authorizeUrl.searchParams.set('client_id', clientId)
  authorizeUrl.searchParams.set('redirect_uri', redirectUri)
  authorizeUrl.searchParams.set('scope', scope)
  authorizeUrl.searchParams.set('state', state)
  authorizeUrl.searchParams.set('code_challenge', codeChallenge)
  authorizeUrl.searchParams.set('code_challenge_method', 'S256')
  authorizeUrl.searchParams.set('resource', resource)

  window.location.assign(authorizeUrl.toString())
}

export async function completeYunleOidcCallback(search = typeof window !== 'undefined'
  ? window.location.search
  : ''): Promise<YunleOidcSessionResult> {
  const params = new URLSearchParams(search)
  const error = params.get('error')?.trim()
  const errorDescription = params.get('error_description')?.trim()
  const code = params.get('code')?.trim()
  const state = params.get('state')?.trim()
  const iss = params.get('iss')?.trim()

  scrubCallbackUrl()

  const tx = readStoredTransaction()
  const now = Date.now()
  if (tx && (now > tx.expiresAt || (state && state === tx.state)))
    sessionStorage.removeItem(OIDC_TX_STORAGE_KEY)
  else if (!tx)
    sessionStorage.removeItem(OIDC_TX_STORAGE_KEY)

  if (error)
    throw new Error(errorDescription || error)

  if (!code)
    throw new Error('Authorization callback is missing code')

  if (!tx)
    throw new Error('OIDC login session was not found or already consumed')

  if (!state || state !== tx.state)
    throw new Error('OIDC state mismatch; please try signing in again')

  if (now > tx.expiresAt)
    throw new Error('OIDC login session expired; please try signing in again')

  const expectedIssuer = normalizeIssuer(tx.issuer)
  if (iss) {
    const callbackIssuer = normalizeIssuer(iss)
    if (callbackIssuer !== expectedIssuer)
      throw new Error('OIDC issuer mismatch')
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: tx.clientId,
    redirect_uri: tx.redirectUri,
    resource: tx.resource,
    code_verifier: tx.codeVerifier,
  })

  const tokenRes = await fetch(`${expectedIssuer}/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json',
    },
    body: body.toString(),
    credentials: 'omit',
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  })

  const tokenText = await tokenRes.text()
  const tokenPayload = tokenText
    ? JSON.parse(tokenText) as Record<string, unknown>
    : {}
  if (!tokenRes.ok) {
    const message = typeof tokenPayload.error_description === 'string'
      ? tokenPayload.error_description
      : typeof tokenPayload.error === 'string'
        ? tokenPayload.error
        : `Token exchange failed (HTTP ${tokenRes.status})`
    throw new Error(message)
  }

  const accessToken = typeof tokenPayload.access_token === 'string'
    ? tokenPayload.access_token.trim()
    : ''
  if (!accessToken)
    throw new Error('Token endpoint did not return access_token')

  const refreshToken = typeof tokenPayload.refresh_token === 'string' && tokenPayload.refresh_token.trim()
    ? tokenPayload.refresh_token.trim()
    : undefined
  const expiresIn = typeof tokenPayload.expires_in === 'number' && Number.isFinite(tokenPayload.expires_in) && tokenPayload.expires_in > 0
    ? tokenPayload.expires_in
    : undefined
  const expiresAt = expiresIn !== undefined
    ? Date.now() + expiresIn * 1000
    : undefined
  const returnSpace = typeof tx.returnSpace === 'string' && tx.returnSpace.trim()
    ? tx.returnSpace.trim()
    : undefined

  let displayName = ''
  let email = ''
  try {
    const userinfoRes = await fetch(`${expectedIssuer}/oauth2/userinfo`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(5_000),
    })
    if (userinfoRes.ok) {
      const info = await userinfoRes.json() as Record<string, unknown>
      if (typeof info.name === 'string' && info.name.trim())
        displayName = info.name.trim()
      else if (typeof info.preferred_username === 'string' && info.preferred_username.trim())
        displayName = info.preferred_username.trim()
      if (typeof info.email === 'string' && info.email.trim())
        email = info.email.trim()
    }
  }
  catch {
    // Non-fatal: fall back to provider display label
  }

  return {
    serverURL: tx.serverURL,
    accessToken,
    ...(refreshToken
      ? { refreshToken }
      : {}),
    ...(expiresIn !== undefined
      ? { expiresIn }
      : {}),
    ...(expiresAt !== undefined
      ? { expiresAt }
      : {}),
    issuer: expectedIssuer,
    clientId: tx.clientId,
    resource: tx.resource,
    displayName,
    email,
    ...(returnSpace
      ? { returnSpace }
      : {}),
  }
}

export async function refreshYunleOidcToken(options: RefreshYunleOidcOptions): Promise<RefreshYunleOidcResult> {
  const tokenKey = options.refreshToken.trim()
  if (!tokenKey) {
    return {
      ok: false,
      invalidGrant: true,
      message: 'Missing refresh token',
    }
  }

  const existing = inFlightRefresh.get(tokenKey)
  if (existing)
    return existing

  const work = (async (): Promise<RefreshYunleOidcResult> => {
    try {
      const expectedIssuer = normalizeIssuer(options.issuer)
      const body = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: tokenKey,
        client_id: options.clientId.trim(),
        resource: options.resource.trim(),
      })

      const tokenRes = await fetch(`${expectedIssuer}/oauth2/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
        },
        body: body.toString(),
        credentials: 'omit',
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      })

      const tokenText = await tokenRes.text()
      let tokenPayload: Record<string, unknown> = {}
      if (tokenText) {
        try {
          tokenPayload = JSON.parse(tokenText) as Record<string, unknown>
        }
        catch {
          tokenPayload = {}
        }
      }

      if (!tokenRes.ok) {
        const errorCode = typeof tokenPayload.error === 'string'
          ? tokenPayload.error
          : ''
        const message = typeof tokenPayload.error_description === 'string'
          ? tokenPayload.error_description
          : (errorCode || `Token refresh failed (HTTP ${tokenRes.status})`)
        const invalidGrant = tokenRes.status === 400
          || tokenRes.status === 401
          || errorCode === 'invalid_grant'
          || errorCode === 'invalid_token'
        return { ok: false, invalidGrant, message }
      }

      const accessToken = typeof tokenPayload.access_token === 'string'
        ? tokenPayload.access_token.trim()
        : ''
      if (!accessToken) {
        return {
          ok: false,
          invalidGrant: false,
          message: 'Token endpoint did not return access_token',
        }
      }

      const refreshToken = typeof tokenPayload.refresh_token === 'string' && tokenPayload.refresh_token.trim()
        ? tokenPayload.refresh_token.trim()
        : undefined
      const expiresIn = typeof tokenPayload.expires_in === 'number' && Number.isFinite(tokenPayload.expires_in) && tokenPayload.expires_in > 0
        ? tokenPayload.expires_in
        : undefined
      const expiresAt = expiresIn !== undefined
        ? Date.now() + expiresIn * 1000
        : undefined

      return {
        ok: true,
        accessToken,
        ...(refreshToken
          ? { refreshToken }
          : {}),
        ...(expiresIn !== undefined
          ? { expiresIn }
          : {}),
        ...(expiresAt !== undefined
          ? { expiresAt }
          : {}),
      }
    }
    catch (err) {
      return {
        ok: false,
        invalidGrant: false,
        message: err instanceof Error && err.message
          ? err.message
          : 'Token refresh failed',
      }
    }
  })()

  inFlightRefresh.set(tokenKey, work)
  try {
    return await work
  }
  finally {
    if (inFlightRefresh.get(tokenKey) === work)
      inFlightRefresh.delete(tokenKey)
  }
}
