import type {
  CommentItem,
  CommentList,
  CommentProviderCapabilities,
  CommentStatus,
  KotodamaProvider,
  ManagedSpaceSummary,
  ProviderSession,
  WalineImportDumpPayload,
  YunleImportResult,
} from './types'

export const YUNLE_CAPABILITIES: CommentProviderCapabilities = Object.freeze({
  spaces: true,
  ownerFilter: false,
  moderation: true,
  batchModeration: true,
  inlineReply: true,
  pinning: true,
  reports: true,
  importExport: true,
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const ALLOWED_USER_FIELDS = [
  'objectId',
  'display_name',
  'email',
  'type',
  'label',
  'github',
  'url',
] as const
const ALLOWED_COMMENT_FIELDS = [
  'objectId',
  'url',
  'nick',
  'mail',
  'link',
  'comment',
  'pid',
  'rid',
  'user_id',
  'status',
  'sticky',
  'like',
  'ip',
  'ua',
  'anchor',
  'insertedAt',
  'createdAt',
  'updatedAt',
] as const
const ALLOWED_COUNTER_FIELDS = [
  'objectId',
  'url',
  'title',
  'time',
  'reaction0',
  'reaction1',
  'reaction2',
  'reaction3',
  'reaction4',
  'reaction5',
  'reaction6',
  'reaction7',
  'reaction8',
] as const

function projectRecord(record: Record<string, unknown>, keys: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of keys) {
    if (key in record && record[key] !== undefined)
      out[key] = record[key]
  }
  return out
}

function projectRecordArray(value: unknown, keys: readonly string[]): { items: Record<string, unknown>[], discarded: number } {
  if (!Array.isArray(value))
    return { items: [], discarded: 0 }
  const items: Record<string, unknown>[] = []
  let discarded = 0
  for (const entry of value) {
    if (isRecord(entry))
      items.push(projectRecord(entry, keys))
    else
      discarded += 1
  }
  return { items, discarded }
}

export interface NormalizedWalineImportDump {
  dump: WalineImportDumpPayload
  discardedCommentEntries: number
}

/**
 * Normalize LeanCloud export (`{ classes: { Comment, Counter, Users } }`),
 * Waline official admin export (`{ type: 'waline', data: { Comment, Counter, Users } }`),
 * or direct table maps (`{ Comment, Counter?, Users? }`) into the import API shape.
 * Strips unrelated account fields (e.g. `password`, `2fa`) from user records before upload.
 */
export function normalizeWalineImportDump(raw: unknown): NormalizedWalineImportDump {
  if (!isRecord(raw))
    throw new Error('INVALID_JSON_OBJECT')

  const exportedAt = typeof raw.exportedAt === 'string'
    ? raw.exportedAt
    : (typeof raw.time === 'number'
        ? new Date(raw.time).toISOString()
        : undefined)

  let source: Record<string, unknown> | null = null
  if (isRecord(raw.classes))
    source = raw.classes
  else if (isRecord(raw.data))
    source = raw.data
  else if (Array.isArray(raw.Comment))
    source = raw

  if (!source || !Array.isArray(source.Comment))
    throw new Error('MISSING_COMMENT_ARRAY')

  const comments = projectRecordArray(source.Comment, ALLOWED_COMMENT_FIELDS)
  const counters = projectRecordArray(source.Counter, ALLOWED_COUNTER_FIELDS)
  const users = projectRecordArray(source.Users, ALLOWED_USER_FIELDS)

  return {
    dump: {
      ...(exportedAt
        ? { exportedAt }
        : {}),
      classes: {
        Comment: comments.items,
        Counter: counters.items,
        Users: users.items,
      },
    },
    discardedCommentEntries: comments.discarded,
  }
}

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '')
}

async function yunleRequest<T>(
  baseUrl: string,
  token: string,
  path: string,
  init: RequestInit = {},
  signal?: AbortSignal,
): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type'))
    headers.set('Content-Type', 'application/json')
  if (token)
    headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${normalizeBaseUrl(baseUrl)}${path}`, {
    ...init,
    headers,
    signal,
  })
  const text = await res.text()
  const payload = text
    ? JSON.parse(text) as Record<string, unknown>
    : null
  if (!res.ok) {
    const code = typeof payload?.error === 'string'
      ? payload.error
      : ''
    const message = typeof payload?.message === 'string'
      ? payload.message
      : (code || `HTTP ${res.status}`)
    throw new Error(message)
  }
  return payload as T
}

function mapStatus(raw: string): CommentStatus {
  if (raw === 'waiting')
    return 'waiting'
  if (raw === 'spam' || raw === 'rejected' || raw === 'deleted')
    return 'spam'
  return 'approved'
}

export async function verifyYunleAccess(serverURL: string, token: string): Promise<ManagedSpaceSummary[]> {
  const res = await yunleRequest<{ spaces: ManagedSpaceSummary[] }>(
    serverURL,
    token,
    '/v1/comments/manage/spaces',
    { method: 'GET' },
  )
  return res.spaces ?? []
}

export function createYunleProvider(session: ProviderSession): KotodamaProvider {
  const baseUrl = normalizeBaseUrl(session.serverURL)
  const token = session.token

  return {
    kind: 'yunle',
    capabilities: YUNLE_CAPABILITIES,
    async listSpaces(signal) {
      const res = await yunleRequest<{ spaces: ManagedSpaceSummary[] }>(
        baseUrl,
        token,
        '/v1/comments/manage/spaces',
        { method: 'GET' },
        signal,
      )
      return res.spaces ?? []
    },
    async listComments(query, signal): Promise<CommentList> {
      const params = new URLSearchParams({
        page: String(query.page),
        pageSize: '20',
        status: query.filter.status,
      })
      const spaceKey = query.spaceKey ?? session.spaceKey
      if (spaceKey)
        params.set('spaceKey', spaceKey)
      if (query.filter.keyword.trim())
        params.set('keyword', query.filter.keyword.trim())

      const raw = await yunleRequest<{
        items: Array<{
          comment: {
            id: string
            authorUserId?: string | null
            guestNick?: string | null
            guestEmail?: string | null
            guestWebsite?: string | null
            contentMd: string
            contentHtml: string
            status: string
            isPinned: boolean
            ipRegion?: string | null
            uaSummary?: string | null
            createdAt: string
            updatedAt: string
            parentId?: string | null
            rootId?: string | null
          }
          spaceKey: string
          canonicalKey: string
        }>
        page: number
        pageSize: number
        totalPages: number
        waitingCount: number
        spamCount: number
      }>(baseUrl, token, `/v1/comments/manage/inbox?${params.toString()}`, { method: 'GET' }, signal)

      const data: CommentItem[] = raw.items.map(row => ({
        objectId: row.comment.id,
        createdAt: row.comment.createdAt,
        updatedAt: row.comment.updatedAt,
        insertedAt: row.comment.createdAt,
        comment: row.comment.contentMd,
        pid: row.comment.parentId ?? '',
        rid: row.comment.rootId ?? '',
        status: mapStatus(row.comment.status),
        ua: row.comment.uaSummary ?? '',
        addr: row.comment.ipRegion ?? row.spaceKey,
        url: row.canonicalKey,
        nick: row.comment.guestNick ?? '匿名',
        mail: row.comment.guestEmail ?? '',
        link: row.comment.guestWebsite ?? '',
        avatar: '',
        type: 'guest',
        label: row.comment.isPinned ? '置顶' : '',
        ip: '',
        user_id: row.comment.authorUserId ?? '',
      }))

      return {
        data,
        page: raw.page,
        pageSize: raw.pageSize,
        totalPages: raw.totalPages,
        waitingCount: raw.waitingCount,
        spamCount: raw.spamCount,
      }
    },
    async updateComment(id, patch) {
      await yunleRequest(
        baseUrl,
        token,
        `/v1/comments/manage/comments/${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            ...(patch.status
              ? { status: patch.status }
              : {}),
            ...(patch.comment !== undefined
              ? { contentMd: patch.comment }
              : {}),
            ...(typeof patch.isPinned === 'boolean'
              ? { isPinned: patch.isPinned }
              : {}),
          }),
        },
      )
    },
    async replyComment(id, contentMd) {
      await yunleRequest(
        baseUrl,
        token,
        `/v1/comments/manage/comments/${encodeURIComponent(id)}/reply`,
        {
          method: 'POST',
          body: JSON.stringify({ contentMd }),
        },
      )
    },
    async deleteComment(id) {
      await yunleRequest(
        baseUrl,
        token,
        `/v1/comments/manage/comments/${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: 'deleted' }),
        },
      )
    },
    async importWalineDump(spaceKey, dump, options = {}) {
      return await yunleRequest<YunleImportResult>(
        baseUrl,
        token,
        `/v1/comments/manage/spaces/${encodeURIComponent(spaceKey)}/import`,
        {
          method: 'POST',
          body: JSON.stringify({
            dump,
            dryRun: options.dryRun !== false,
            ...(options.legacySource
              ? { legacySource: options.legacySource }
              : {}),
          }),
        },
      )
    },
    async exportSpace(spaceKey) {
      return await yunleRequest<unknown>(
        baseUrl,
        token,
        `/v1/comments/manage/spaces/${encodeURIComponent(spaceKey)}/export`,
        { method: 'GET' },
      )
    },
  }
}
