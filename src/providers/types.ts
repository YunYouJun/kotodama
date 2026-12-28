import type { CommentItem, CommentList, CommentParams, CommentStatus } from '~/api/comment'

export type ProviderKind = 'waline' | 'yunle'

export interface CommentProviderCapabilities {
  spaces: boolean
  ownerFilter: boolean
  moderation: boolean
  batchModeration: boolean
  inlineReply: boolean
  pinning: boolean
  reports: boolean
}

export interface ManagedSpaceSummary {
  id: string
  spaceKey: string
  name: string
  kind: 'blog' | 'site' | 'app' | 'cms'
  role: 'owner' | 'moderator' | 'viewer'
  readonlyMode: boolean
  waitingCount: number
  spamCount: number
  reportedCount: number
}

export interface ProviderSession {
  serverURL: string
  token: string
  spaceKey?: string
}

export interface ProviderListQuery {
  page: number
  filter: CommentParams['filter']
  spaceKey?: string
}

export interface KotodamaProvider {
  kind: ProviderKind
  readonly capabilities: CommentProviderCapabilities
  listSpaces?: (signal?: AbortSignal) => Promise<ManagedSpaceSummary[]>
  listComments: (query: ProviderListQuery, signal?: AbortSignal) => Promise<CommentList>
  updateComment: (id: string, patch: { status?: CommentStatus, comment?: string, isPinned?: boolean }) => Promise<void>
  replyComment?: (id: string, contentMd: string, context?: { url?: string }) => Promise<void>
  deleteComment: (id: string) => Promise<void>
}

export type { CommentItem, CommentList, CommentStatus }
