import type { WalineResponse } from './waline'
import type { BoundSession } from '~/composables/axios'
import { $axios } from '~/composables/axios'

export interface CommentUserInfo {
  user_id: string
  nick: string
  ip: string
  mail: string
  link: string
}

interface BaseUserInfo {
  display_name: string
  url: string
  github: string
}

export interface UserInfo extends BaseUserInfo {
  email: string
  type: 'administrator' | 'guest'
}

export interface UserProfile extends BaseUserInfo {
  password: string
}

/**
 * 更新用户信息
 */
export async function updateUser(
  user: Partial<UserProfile>,
  boundSession?: BoundSession,
): Promise<WalineResponse<null>> {
  return $axios.put('/user', user, boundSession
    ? { boundSession }
    : undefined)
}

/**
 * 获取用户信息
 */
export async function getUserInfo(
  boundSession?: BoundSession,
  signal?: AbortSignal,
): Promise<WalineResponse<UserInfo>> {
  return $axios.get('/token', {
    boundSession,
    signal,
  })
}
