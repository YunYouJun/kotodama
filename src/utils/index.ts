import type { ProviderKind } from '~/providers/types'
import { normalizeServerUrl } from './validate'

export * from './helper'

export const namespace = 'kotodama'
export const getNsName = (name: string) => `${namespace}:${name}`

export const LOGIN_FORM_STORAGE_KEY = getNsName('login-form')
export const SESSION_STORAGE_KEY = getNsName('session')

export interface StoredSession {
  provider?: ProviderKind
  sessionId?: string
  serverURL: string
  token: string
  refreshToken?: string
  expiresAt?: number
  oidcIssuer?: string
  oidcClientId?: string
  oidcResource?: string
  email: string
  url: string
  displayName?: string
  spaceKey?: string
}

const LEGACY_KEYS = ['serverURL', 'token', 'email', 'url'] as const

function dispatchWalineStorageEvent(oldValue: string | null, newValue: string | null): void {
  if (typeof window === 'undefined')
    return

  window.dispatchEvent(new StorageEvent('storage', {
    key: 'WALINE_USER',
    oldValue,
    newValue,
    storageArea: window.localStorage,
  }))
}

/**
 * Remove any cached `@waline/client` auth token so switching Waline servers
 * or leaving the dashboard never leaves an unisolated token in browser storage.
 */
export function clearWalineClientSession(): void {
  if (typeof window === 'undefined')
    return

  try {
    const previousLocal = localStorage.getItem('WALINE_USER')
    localStorage.removeItem('WALINE_USER')
    sessionStorage.removeItem('WALINE_USER')
    dispatchWalineStorageEvent(previousLocal, null)
  }
  catch {
    // Ignore storage access errors in restricted contexts
  }
}

/**
 * Populate `@waline/client`'s session store directly from Kotodama's active
 * authenticated session so replies succeed on login-enforced Waline servers.
 */
export function syncWalineClientSession(session?: Partial<StoredSession>): void {
  if (typeof window === 'undefined')
    return

  if (!session?.token || !normalizeServerUrl(session.serverURL || '')) {
    clearWalineClientSession()
    return
  }

  try {
    const previousLocal = localStorage.getItem('WALINE_USER')
    const serialized = JSON.stringify({
      token: session.token,
      display_name: session.displayName || session.email || 'Admin',
      email: session.email || '',
      url: session.url || '',
    })
    localStorage.setItem('WALINE_USER', serialized)
    dispatchWalineStorageEvent(previousLocal, serialized)
  }
  catch {
    // Ignore storage access errors in restricted contexts
  }
}

/**
 * Remove legacy plaintext secrets (`password`, `recaptchaV3`), migrate legacy
 * split session keys into an atomic `kotodama:session` entry, and clear
 * unisolated `@waline/client` user tokens at startup.
 */
export function scrubLegacyStorage(): void {
  if (typeof window === 'undefined')
    return

  try {
    const raw = localStorage.getItem(LOGIN_FORM_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>
      if ('password' in parsed || 'recaptchaV3' in parsed) {
        delete parsed.password
        delete parsed.recaptchaV3
        localStorage.setItem(LOGIN_FORM_STORAGE_KEY, JSON.stringify(parsed))
      }
    }
  }
  catch {
    try {
      localStorage.removeItem(LOGIN_FORM_STORAGE_KEY)
    }
    catch {
      // Ignore storage access errors in restricted contexts
    }
  }

  try {
    if (!localStorage.getItem(SESSION_STORAGE_KEY)) {
      const legacyServer = normalizeServerUrl(localStorage.getItem(getNsName('serverURL')) || '')
      const legacyToken = localStorage.getItem(getNsName('token')) || ''
      const legacyEmail = localStorage.getItem(getNsName('email')) || ''
      const legacyUrl = localStorage.getItem(getNsName('url')) || ''

      if (legacyServer || legacyEmail || legacyUrl) {
        const migrated: StoredSession = {
          serverURL: legacyServer,
          // Never preserve a token without a validated server URL
          token: legacyServer ? legacyToken : '',
          email: legacyEmail,
          url: legacyUrl,
        }
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(migrated))
      }
    }

    for (const key of LEGACY_KEYS)
      localStorage.removeItem(getNsName(key))
  }
  catch {
    // Ignore storage access errors in restricted contexts
  }

  clearWalineClientSession()
}
