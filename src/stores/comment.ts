import type { CommentItem, CommentList, CommentParams, CommentStatus } from '~/api/comment'
import type { ManagedSpaceSummary } from '~/providers'
import { watchDebounced } from '@vueuse/core'
import axios from 'axios'
import { acceptHMRUpdate, defineStore } from 'pinia'
import { toast } from '~/composables/toast'
import { createProvider } from '~/providers'
import { useUserStore } from '~/stores/user'

export const useCommentStore = defineStore('comment', () => {
  const { t } = useI18n()
  const uStore = useUserStore()

  const loading = ref(true)
  const currentPage = ref(1)
  const spaces = ref<ManagedSpaceSummary[]>([])
  const selectedSpaceKey = ref('')

  const filter = reactive<CommentParams['filter']>({
    owner: 'all',
    status: 'approved',
    keyword: '',
  })

  const commentListInfo = ref<CommentList>()
  const loadedSessionKey = ref('')
  const activeSessionKey = computed(() => uStore.sessionKey)

  const activeProvider = computed(() => createProvider(uStore.provider, {
    serverURL: uStore.serverURL,
    token: uStore.token,
    spaceKey: selectedSpaceKey.value || uStore.spaceKey || undefined,
  }))

  const capabilities = computed(() => activeProvider.value.capabilities)

  let latestRequestId = 0
  let activeController: AbortController | undefined

  function resetComments(): void {
    activeController?.abort()
    activeController = undefined
    latestRequestId++
    loadedSessionKey.value = ''
    commentListInfo.value = undefined
    spaces.value = []
    loading.value = false
  }

  watch(activeSessionKey, () => {
    currentPage.value = 1
    selectedSpaceKey.value = uStore.spaceKey || ''
    resetComments()
  }, { flush: 'sync' })

  const fetchSpaces = async (): Promise<void> => {
    const provider = activeProvider.value
    if (!provider.capabilities.spaces || !provider.listSpaces) {
      spaces.value = []
      return
    }
    try {
      spaces.value = await provider.listSpaces()
    }
    catch {
      spaces.value = []
    }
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
        spaceKey: selectedSpaceKey.value || undefined,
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

  watchDebounced(
    () => [
      filter.status,
      filter.owner,
      filter.keyword,
      selectedSpaceKey.value,
    ],
    () => {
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
    capabilities,
    commentListInfo,
    loadedSessionKey,
    fetchSpaces,
    fetchCommentList,
    moderateComment,
    replyToComment,
    removeComment,
    resetComments,
    updateLocalComment,
  }
})

if (import.meta.hot)
  import.meta.hot.accept(acceptHMRUpdate(useCommentStore, import.meta.hot))
