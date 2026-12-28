import type { CommentProviderCapabilities, KotodamaProvider, ProviderSession } from './types'
import { deleteComment, getCommentList, updateComment } from '~/api/comment'

export const WALINE_CAPABILITIES: CommentProviderCapabilities = Object.freeze({
  spaces: false,
  ownerFilter: true,
  moderation: true,
  batchModeration: false,
  inlineReply: false,
  pinning: false,
  reports: false,
  importExport: false,
})

export function createWalineProvider(session: ProviderSession): KotodamaProvider {
  const boundSession = session.serverURL
    ? { serverURL: session.serverURL, token: session.token }
    : undefined

  return {
    kind: 'waline',
    capabilities: WALINE_CAPABILITIES,
    listComments(query, signal) {
      return getCommentList({ page: query.page, filter: query.filter }, signal, boundSession)
    },
    async updateComment(id, patch) {
      const data = await updateComment(id, {
        ...(patch.status
          ? { status: patch.status }
          : {}),
        ...(patch.comment !== undefined
          ? { comment: patch.comment }
          : {}),
      }, boundSession)
      if (data.errno !== 0)
        throw new Error(data.errmsg || 'Update failed')
    },
    async deleteComment(id) {
      const data = await deleteComment(id, boundSession)
      if (data.errno !== 0)
        throw new Error(data.errmsg || 'Delete failed')
    },
  }
}
