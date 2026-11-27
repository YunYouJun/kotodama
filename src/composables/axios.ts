import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import type { StoredSession } from '~/utils'
import { isClient } from '@vueuse/core'
import axios from 'axios'
import { toast } from '~/composables/toast'
import { SESSION_STORAGE_KEY } from '~/utils'
import { normalizeServerUrl } from '~/utils/validate'

export interface BoundSession {
  serverURL: string
  token: string
}

declare module 'axios' {
  export interface AxiosRequestConfig {
    /**
     * Explicitly pin an authenticated request to the session snapshot active when loaded.
     */
    boundSession?: BoundSession
  }
}

const defaultBaseUrl = normalizeServerUrl(import.meta.env.VITE_API_BASE_URL?.toString() || '')

export function getStoredSession(): BoundSession {
  if (!isClient)
    return { serverURL: defaultBaseUrl, token: '' }

  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredSession>
      const serverURL = normalizeServerUrl(parsed.serverURL || '')
      if (serverURL) {
        return {
          serverURL,
          token: typeof parsed.token === 'string'
            ? parsed.token
            : '',
        }
      }
      // Reject stored token if bound serverURL is invalid or missing even when falling back
      return {
        serverURL: defaultBaseUrl,
        token: '',
      }
    }
  }
  catch {
    // Fall through to unauthenticated default fallback
  }

  return { serverURL: defaultBaseUrl, token: '' }
}

function attachResponseInterceptor(instance: AxiosInstance) {
  instance.interceptors.response.use((response) => {
    if (response.data && response.data.errmsg)
      toast.error(response.data.errmsg)
    return response.data
  }, (error) => {
    if (!axios.isCancel(error))
      toast.error(error?.message || 'Request failed')
    return Promise.reject(error)
  })
}

export const $axios = axios.create()

// Bind every request dynamically to its explicit session snapshot or latest atomic
// storage session so cross-tab switches never pair Server A's token with Server B's URL.
$axios.interceptors.request.use((requestConfig: InternalAxiosRequestConfig) => {
  if (requestConfig.boundSession) {
    const boundUrl = normalizeServerUrl(requestConfig.boundSession.serverURL)
    requestConfig.baseURL = boundUrl || undefined
    if (boundUrl && requestConfig.boundSession.token)
      requestConfig.headers.set('Authorization', `Bearer ${requestConfig.boundSession.token}`)
    else
      requestConfig.headers.delete('Authorization')
    return requestConfig
  }

  const session = getStoredSession()
  requestConfig.baseURL = session.serverURL || undefined
  if (session.serverURL && session.token)
    requestConfig.headers.set('Authorization', `Bearer ${session.token}`)
  else
    requestConfig.headers.delete('Authorization')
  return requestConfig
})

/**
 * Unauthenticated client for login and registration requests so stale tokens
 * or baseURLs never leak across Waline servers.
 */
export const $publicAxios = axios.create()

attachResponseInterceptor($axios)
attachResponseInterceptor($publicAxios)
