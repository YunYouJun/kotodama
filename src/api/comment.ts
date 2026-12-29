import type { CommentUserInfo } from './user'
import type { WalineResponse } from './waline'
import type { BoundSession } from '~/composables/axios'
import { $axios } from '~/composables/axios'

export type CommentStatus = 'approved' | 'waiting' | 'spam'

export interface CommentParams {
  page: number
  filter: {
    owner: string
    keyword: string
    status: CommentStatus
  }
}

export interface BaseItem {
  objectId: string
  /**
   * @deprecated
   * waline api 更新后，createdAt 和 updatedAt 被移除了
   */
  createdAt: string
  /**
   * @deprecated
   * waline api 更新后，createdAt 和 updatedAt 被移除了
   */
  updatedAt: string
  insertedAt: string
}

export type CommentItem = {
  comment: string
  pid: string
  rid: string
  status: CommentStatus
  ua: string
  addr?: string
  os?: string
  browser?: string
  avatar?: string
  spaceKey?: string
  threadTitle?: string
  reportCount?: number
  /**
   * 文章链接
   */
  url: string
} & CommentUserInfo & BaseItem

export interface CommentList {
  data: CommentItem[]
  page: number
  pageSize: number
  spamCount: number
  totalPages: number
  waitingCount: number
}

/**
 * 获取评论列表
 * @param params
 */
export async function getCommentList(
  params: CommentParams,
  signal?: AbortSignal,
  boundSession?: BoundSession,
): Promise<CommentList> {
  return $axios.get('/comment', {
    params: {
      type: 'list',
      ...params.filter,
      page: params.page,
    },
    boundSession,
    signal,
  })
}

export async function replyComment() {

}

/**
 * 更新评论
 * @param id
 */
export async function updateComment(
  id: string,
  data: Partial<CommentItem>,
  boundSession?: BoundSession,
): Promise<WalineResponse<null>> {
  return $axios.put(`/comment/${id}`, data, boundSession
    ? { boundSession }
    : undefined)
}

/**
 * 删除评论
 * @param id
 */
export async function deleteComment(
  id: string,
  boundSession?: BoundSession,
): Promise<WalineResponse<null>> {
  return $axios.delete(`/comment/${id}`, boundSession
    ? { boundSession }
    : undefined)
}
