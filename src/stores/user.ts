import type { ProviderKind } from '~/providers/types'
import type { StoredSession } from '~/utils'
import { acceptHMRUpdate, defineStore } from 'pinia'
import { clearWalineClientSession, getNsName, SESSION_STORAGE_KEY } from '~/utils'

function emptySession(): StoredSession {
  return {
    provider: 'waline',
    sessionId: '',
    serverURL: '',
    token: '',
    refreshToken: '',
    expiresAt: 0,
    oidcIssuer: '',
    oidcClientId: '',
    oidcResource: '',
    email: '',
    url: '',
    displayName: '',
    spaceKey: '',
  }
}

function persistSessionSync(next: StoredSession): void {
  if (typeof window === 'undefined')
    return

  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next))
  }
  catch {
    // Ignore storage access errors in restricted contexts
  }
}

export const useUserStore = defineStore('user', () => {
  const session = useStorage<StoredSession>(
    SESSION_STORAGE_KEY,
    emptySession(),
    undefined,
    { flush: 'sync' },
  )

  function commitSession(next: StoredSession): void {
    // Write synchronously to storage before returning so consecutive same-tick writes
    // (such as `setSession` followed by `clearToken`) stay durable even if VueUse pauses watches.
    persistSessionSync(next)
    session.value = next
    if (next.provider === 'yunle')
      clearWalineClientSession()
  }

  const provider = computed<ProviderKind>({
    get: () => session.value.provider === 'yunle'
      ? 'yunle'
      : 'waline',
    set: (value: ProviderKind) => {
      commitSession({
        ...session.value,
        provider: value,
      })
    },
  })

  const serverURL = computed({
    get: () => session.value.serverURL,
    set: (value: string) => {
      commitSession({
        ...session.value,
        serverURL: value,
      })
    },
  })

  const token = computed({
    get: () => session.value.token,
    set: (value: string) => {
      commitSession({
        ...session.value,
        token: value,
      })
    },
  })

  const url = computed({
    get: () => session.value.url,
    set: (value: string) => {
      commitSession({
        ...session.value,
        url: value,
      })
    },
  })

  const email = computed({
    get: () => session.value.email,
    set: (value: string) => {
      commitSession({
        ...session.value,
        email: value,
      })
    },
  })

  const displayName = computed({
    get: () => session.value.displayName || '',
    set: (value: string) => {
      commitSession({
        ...session.value,
        displayName: value,
      })
    },
  })

  const spaceKey = computed({
    get: () => session.value.spaceKey || '',
    set: (value: string) => {
      commitSession({
        ...session.value,
        spaceKey: value,
      })
    },
  })

  const refreshToken = computed(() => session.value.refreshToken || '')
  const expiresAt = computed(() => session.value.expiresAt || 0)
  const oidcIssuer = computed(() => session.value.oidcIssuer || '')
  const oidcClientId = computed(() => session.value.oidcClientId || '')
  const oidcResource = computed(() => session.value.oidcResource || '')

  const recaptchaV3Key = useStorage(getNsName('recaptchaV3Key'), '')
  const sessionKey = computed(() => {
    if (provider.value === 'yunle')
      return `${provider.value}|${session.value.serverURL}|${session.value.sessionId || (session.value.token ? 'active' : '')}`
    return `${provider.value}|${session.value.serverURL}|${session.value.token}`
  })

  function setSession(next: StoredSession): void {
    const nextToken = next.token || ''
    commitSession({
      provider: next.provider === 'yunle'
        ? 'yunle'
        : 'waline',
      sessionId: next.sessionId || (nextToken
        ? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        : ''),
      serverURL: next.serverURL,
      token: nextToken,
      refreshToken: next.refreshToken || '',
      expiresAt: next.expiresAt || 0,
      oidcIssuer: next.oidcIssuer || '',
      oidcClientId: next.oidcClientId || '',
      oidcResource: next.oidcResource || '',
      email: next.email,
      url: next.url,
      displayName: next.displayName || '',
      spaceKey: next.spaceKey || '',
    })
  }

  function updateTokens(patch: { token: string, refreshToken?: string, expiresAt?: number }): void {
    commitSession({
      ...session.value,
      token: patch.token,
      refreshToken: patch.refreshToken !== undefined
        ? patch.refreshToken
        : (session.value.refreshToken || ''),
      expiresAt: patch.expiresAt !== undefined
        ? patch.expiresAt
        : (session.value.expiresAt || 0),
    })
  }

  function clearToken(): void {
    commitSession({
      ...session.value,
      sessionId: '',
      token: '',
      refreshToken: '',
      expiresAt: 0,
    })
  }

  return {
    session,
    sessionKey,
    provider,
    token,
    refreshToken,
    expiresAt,
    oidcIssuer,
    oidcClientId,
    oidcResource,
    serverURL,
    /**
     * user website url
     */
    url,
    email,
    displayName,
    spaceKey,
    recaptchaV3Key,
    setSession,
    updateTokens,
    clearToken,
  }
})

if (import.meta.hot)
  import.meta.hot.accept(acceptHMRUpdate(useUserStore, import.meta.hot))
