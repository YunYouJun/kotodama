import type { WalineResponse } from './waline'
import type { UserInfo } from '~/api/user'
import { $publicAxios } from '~/composables/axios'
import { useUserStore } from '~/stores/user'
import { clearWalineClientSession } from '~/utils'

export interface LoginParams {
  email: string
  password: string
  /**
   * 2FA TODO
   */
  code?: string
  /**
   * recaptcha v3 verify response
   */
  recaptchaV3?: string
}

export interface TokenData {
  createdAt: string
  updatedAt: string
  display_name: string
  email: string
  github: string
  mailMd5: string
  token: string
  type: 'administrator'
  url: string
}

/**
 * Login against a specific Waline server without mutating shared `$axios` state prematurely.
 */
export async function login(payload: LoginParams, baseURL?: string) {
  return await $publicAxios.post<LoginParams, WalineResponse<TokenData>>(
    '/token',
    payload,
    baseURL
      ? { baseURL }
      : undefined,
  )
}

/**
 * Logout and clear persisted session state atomically.
 */
export function logout(): void {
  const uStore = useUserStore()
  uStore.clearToken()
  clearWalineClientSession()
}

export type RegisterParams = Omit<UserInfo, 'github' | 'type'> & { password: string }

/**
 * Register an account on the target Waline server without stale bearer tokens.
 */
export async function register(payload: RegisterParams, baseURL?: string) {
  return await $publicAxios.post<RegisterParams, WalineResponse<TokenData>>(
    '/user',
    payload,
    baseURL
      ? { baseURL }
      : undefined,
  )
}
