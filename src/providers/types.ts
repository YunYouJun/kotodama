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
  importExport: boolean
}

export interface WalineImportDumpPayload {
  exportedAt?: string
  classes: {
    Comment?: Record<string, unknown>[]
    Counter?: Record<string, unknown>[]
    Users?: Record<string, unknown>[]
  }
}

export interface YunleImportResult {
  dryRun: boolean
  spaceKey: string
  legacySource: string
  threadsInserted: number
  threadsExisting: number
  aliasesInserted: number
  aliasesExisting: number
  commentsInserted: number
  commentsExisting: number
  stats: {
    totalComments: number
    approvedComments: number
    waitingComments: number
    spamComments: number
    nestedReplies: number
    flattenedReplies: number
    danglingParentRefs: number
    danglingRootRefs: number
    danglingUserRefs: number
    totalThreads: number
    totalAliases: number
    totalUsers: number
    skippedCommentsWithoutId: number
    skippedCommentsWithoutUrl: number
  }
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
  getAccessToken?: () => Promise<string>
  refreshAccessToken?: () => Promise<string | null>
  onAuthExpired?: () => void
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
  importWalineDump?: (spaceKey: string, dump: WalineImportDumpPayload, options?: { dryRun?: boolean, legacySource?: string }) => Promise<YunleImportResult>
  exportSpace?: (spaceKey: string) => Promise<unknown>
}

export type { CommentItem, CommentList, CommentStatus }
