import type { CommentItem, CommentList, CommentParams } from '~/api/comment'
import type { BoundSession } from '~/composables/axios'
import { watchDebounced } from '@vueuse/core'
import axios from 'axios'
import { acceptHMRUpdate, defineStore } from 'pinia'
import { getCommentList } from '~/api/comment'
import { toast } from '~/composables/toast'
import { useUserStore } from '~/stores/user'

export const useCommentStore = defineStore('comment', () => {
  const { t } = useI18n()
  const uStore = useUserStore()

  const loading = ref(true)
  const currentPage = ref(1)

  const filter = reactive<CommentParams['filter']>({
    owner: 'all',
    status: 'approved',
    keyword: '',
  })

  const commentListInfo = ref<CommentList>()
  const loadedSessionKey = ref('')
  const activeSessionKey = computed(() => uStore.sessionKey)

  let latestRequestId = 0
  let activeController: AbortController | undefined

  function resetComments(): void {
    activeController?.abort()
    activeController = undefined
    latestRequestId++
    loadedSessionKey.value = ''
    commentListInfo.value = undefined
    loading.value = false
  }

  watch(activeSessionKey, () => {
    currentPage.value = 1
    resetComments()
  }, { flush: 'sync' })

  const fetchCommentList = async (allowPageClamp = true): Promise<void> => {
    activeController?.abort()
    const controller = new AbortController()
    activeController = controller
    const requestId = ++latestRequestId
    const requestSessionKey = activeSessionKey.value
    const requestSession: BoundSession = {
      serverURL: uStore.serverURL,
      token: uStore.token,
    }
    const requestedPage = currentPage.value

    if (loadedSessionKey.value !== requestSessionKey)
      commentListInfo.value = undefined

    loading.value = true

    try {
      const data = await getCommentList({
        page: requestedPage,
        filter,
      }, controller.signal, requestSession.serverURL ? requestSession : undefined)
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
      if (axios.isCancel(error) || requestId !== latestRequestId || requestSessionKey !== activeSessionKey.value)
        return
      if (!axios.isAxiosError(error))
        toast.error(t('message.load_error'))
    }
    finally {
      if (requestId === latestRequestId)
        loading.value = false
    }
  }

  watchDebounced(
    () => [filter.status, filter.owner, filter.keyword],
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
    commentListInfo,
    loadedSessionKey,
    fetchCommentList,
    resetComments,
    updateLocalComment,
  }
})

if (import.meta.hot)
  import.meta.hot.accept(acceptHMRUpdate(useCommentStore, import.meta.hot))
