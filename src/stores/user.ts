import type { StoredSession } from '~/utils'
import { acceptHMRUpdate, defineStore } from 'pinia'
import { getNsName, SESSION_STORAGE_KEY } from '~/utils'

function emptySession(): StoredSession {
  return {
    serverURL: '',
    token: '',
    email: '',
    url: '',
    displayName: '',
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
  }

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

  const recaptchaV3Key = useStorage(getNsName('recaptchaV3Key'), '')
  const sessionKey = computed(() => `${session.value.serverURL}|${session.value.token}`)

  function setSession(next: StoredSession): void {
    commitSession({
      serverURL: next.serverURL,
      token: next.token,
      email: next.email,
      url: next.url,
      displayName: next.displayName || '',
    })
  }

  function clearToken(): void {
    commitSession({
      ...session.value,
      token: '',
    })
  }

  return {
    session,
    sessionKey,
    token,
    serverURL,
    /**
     * user website url
     */
    url,
    email,
    displayName,
    recaptchaV3Key,
    setSession,
    clearToken,
  }
})

if (import.meta.hot)
  import.meta.hot.accept(acceptHMRUpdate(useUserStore, import.meta.hot))
