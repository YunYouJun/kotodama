import type { CommentItem, CommentList, CommentParams, CommentStatus } from '~/api/comment'
import type { ManagedSpaceSummary, WalineImportDumpPayload, YunleImportResult } from '~/providers'
import { watchDebounced } from '@vueuse/core'
import axios from 'axios'
import { acceptHMRUpdate, defineStore } from 'pinia'
import { toast } from '~/composables/toast'
import {
  DEFAULT_YUNLE_AUTH_ISSUER,
  DEFAULT_YUNLE_CLIENT_ID,
  DEFAULT_YUNLE_RESOURCE,
  refreshYunleOidcToken,
} from '~/composables/yunle-oidc'
import { createProvider } from '~/providers'
import { useUserStore } from '~/stores/user'

const TOKEN_REFRESH_SKEW_MS = 30_000

export const useCommentStore = defineStore('comment', () => {
  const { t } = useI18n()
  const uStore = useUserStore()

  const loading = ref(true)
  const currentPage = ref(1)
  const spaces = ref<ManagedSpaceSummary[]>([])
  const selectedSpaceKey = ref('')
  const authExpiredTick = ref(0)
  let authExpiredHandled = false

  const filter = reactive<CommentParams['filter']>({
    owner: 'all',
    status: 'approved',
    keyword: '',
  })

  const commentListInfo = ref<CommentList>()
  const loadedSessionKey = ref('')
  const activeSessionKey = computed(() => uStore.sessionKey)

  async function refreshAccessToken(): Promise<string | null> {
    if (!uStore.refreshToken)
      return null
    const result = await refreshYunleOidcToken({
      issuer: uStore.oidcIssuer || DEFAULT_YUNLE_AUTH_ISSUER,
      clientId: uStore.oidcClientId || DEFAULT_YUNLE_CLIENT_ID,
      resource: uStore.oidcResource || DEFAULT_YUNLE_RESOURCE,
      refreshToken: uStore.refreshToken,
    })
    if (result.ok) {
      authExpiredHandled = false
      uStore.updateTokens({
        token: result.accessToken,
        refreshToken: result.refreshToken,
        expiresAt: result.expiresAt,
      })
      return result.accessToken
    }
    if (result.invalidGrant) {
      uStore.clearToken()
      return null
    }
    return null
  }

  async function getAccessToken(): Promise<string> {
    if (uStore.refreshToken && uStore.expiresAt && Date.now() >= uStore.expiresAt - TOKEN_REFRESH_SKEW_MS) {
      const refreshed = await refreshAccessToken()
      if (refreshed)
        return refreshed
    }
    return uStore.token
  }

  function onAuthExpired(): void {
    if (authExpiredHandled)
      return
    authExpiredHandled = true
    if (uStore.token || uStore.refreshToken)
      uStore.clearToken()
    toast.error(t('message.session_expired'))
    authExpiredTick.value += 1
  }

  const activeProvider = computed(() => createProvider(uStore.provider, {
    serverURL: uStore.serverURL,
    token: uStore.provider === 'yunle'
      ? ''
      : uStore.token,
    spaceKey: selectedSpaceKey.value || undefined,
    ...(uStore.provider === 'yunle'
      ? {
          getAccessToken,
          refreshAccessToken,
          onAuthExpired,
        }
      : {}),
  }))

  const capabilities = computed(() => activeProvider.value.capabilities)

  let latestRequestId = 0
  let activeController: AbortController | undefined
  let inFlightSpaces: Promise<void> | null = null
  let suppressNextFilterFetch = false

  function resetComments(): void {
    activeController?.abort()
    activeController = undefined
    inFlightSpaces = null
    latestRequestId++
    loadedSessionKey.value = ''
    commentListInfo.value = undefined
    spaces.value = []
    loading.value = false
  }

  function setSpaces(nextSpaces: ManagedSpaceSummary[]): void {
    spaces.value = nextSpaces
  }

  function setSelectedSpaceKey(spaceKey: string, options?: { silent?: boolean }): void {
    const normalized = spaceKey.trim()
    if (selectedSpaceKey.value === normalized)
      return
    if (options?.silent)
      suppressNextFilterFetch = true
    selectedSpaceKey.value = normalized
  }

  watch(activeSessionKey, () => {
    if (uStore.token)
      authExpiredHandled = false
    currentPage.value = 1
    if (selectedSpaceKey.value !== (uStore.spaceKey || '')) {
      suppressNextFilterFetch = true
      selectedSpaceKey.value = uStore.spaceKey || ''
    }
    resetComments()
  }, { flush: 'sync' })

  const fetchSpaces = async (): Promise<void> => {
    const provider = activeProvider.value
    if (!provider.capabilities.spaces || !provider.listSpaces) {
      spaces.value = []
      return
    }
    if (inFlightSpaces)
      return inFlightSpaces
    const requestSessionKey = activeSessionKey.value
    inFlightSpaces = provider.listSpaces()
      .then((list) => {
        if (requestSessionKey === activeSessionKey.value)
          spaces.value = list
      })
      .catch(() => {
        if (requestSessionKey === activeSessionKey.value)
          spaces.value = []
      })
      .finally(() => {
        inFlightSpaces = null
      })
    return inFlightSpaces
  }

  const fetchCommentList = async (allowPageClamp = true): Promise<void> => {
    activeController?.abort()
    const controller = new AbortController()
    activeController = controller
    const requestId = ++latestRequestId
    const requestSessionKey = activeSessionKey.value
    const requestedPage = currentPage.value
    const provider = activeProvider.value

    if (loadedSessionKey.value !== requestSessionKey)
      commentListInfo.value = undefined

    loading.value = true

    try {
      if (provider.capabilities.spaces && spaces.value.length === 0)
        void fetchSpaces()

      const data = await provider.listComments({
        page: requestedPage,
        filter,
        spaceKey: selectedSpaceKey.value,
      }, controller.signal)
      if (requestId !== latestRequestId || requestSessionKey !== activeSessionKey.value)
        return

      loadedSessionKey.value = requestSessionKey
      const totalPages = Math.max(0, data.totalPages || 0)

      if (totalPages === 0) {
        currentPage.value = 1
        commentListInfo.value = data
        return
      }

      if (requestedPage > totalPages) {
        currentPage.value = totalPages
        if (allowPageClamp) {
          await fetchCommentList(false)
          return
        }
      }

      commentListInfo.value = data
    }
    catch (error) {
      if (axios.isCancel(error) || (error instanceof DOMException && error.name === 'AbortError') || requestId !== latestRequestId || requestSessionKey !== activeSessionKey.value)
        return
      if (!axios.isAxiosError(error)) {
        toast.error(error instanceof Error && error.message
          ? error.message
          : t('message.load_error'))
      }
    }
    finally {
      if (requestId === latestRequestId)
        loading.value = false
    }
  }

  async function moderateComment(id: string, patch: { status?: CommentStatus, comment?: string, isPinned?: boolean }): Promise<void> {
    await activeProvider.value.updateComment(id, patch)
  }

  async function replyToComment(id: string, contentMd: string, context?: { url?: string }): Promise<void> {
    if (!activeProvider.value.replyComment)
      throw new Error('Inline reply is not supported by current provider')
    await activeProvider.value.replyComment(id, contentMd, context)
  }

  async function removeComment(id: string): Promise<void> {
    await activeProvider.value.deleteComment(id)
  }

  async function importWalineDump(
    spaceKey: string,
    dump: WalineImportDumpPayload,
    options?: { dryRun?: boolean, legacySource?: string },
  ): Promise<YunleImportResult> {
    if (!activeProvider.value.importWalineDump)
      throw new Error('Import is not supported by current provider')
    return await activeProvider.value.importWalineDump(spaceKey, dump, options)
  }

  async function exportSpace(spaceKey: string): Promise<unknown> {
    if (!activeProvider.value.exportSpace)
      throw new Error('Export is not supported by current provider')
    return await activeProvider.value.exportSpace(spaceKey)
  }

  watchDebounced(
    () => [
      filter.status,
      filter.owner,
      filter.keyword,
      selectedSpaceKey.value,
    ],
    () => {
      if (suppressNextFilterFetch) {
        suppressNextFilterFetch = false
        return
      }
      currentPage.value = 1
      fetchCommentList()
    },
    { debounce: 250, maxWait: 600 },
  )

  function updateLocalComment(id: string, patch: Partial<CommentItem>): void {
    const list = commentListInfo.value?.data
    if (!list)
      return
    const index = list.findIndex(item => item.objectId === id)
    if (index !== -1) {
      list[index] = {
        ...list[index],
        ...patch,
      }
    }
  }

  return {
    loading,
    filter,
    currentPage,
    spaces,
    selectedSpaceKey,
    authExpiredTick,
    capabilities,
    commentListInfo,
    loadedSessionKey,
    setSpaces,
    setSelectedSpaceKey,
    fetchSpaces,
    fetchCommentList,
    moderateComment,
    replyToComment,
    removeComment,
    importWalineDump,
    exportSpace,
    resetComments,
    updateLocalComment,
  }
})

if (import.meta.hot)
  import.meta.hot.accept(acceptHMRUpdate(useCommentStore, import.meta.hot))
