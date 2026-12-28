<script lang="ts" setup>
import type { CommentItem, CommentStatus } from '~/api/comment'
import YlfBadge from '@yunlefun/vue/components/YlfBadge.vue'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfTooltip from '@yunlefun/vue/components/YlfTooltip.vue'
import dayjs from 'dayjs'
import { toast } from '~/composables/toast'
import { useCommentStore } from '~/stores/comment'
import { useUserStore } from '~/stores/user'
import { parseMarkdown } from '~/utils/markdown'
import { toSafeHttpUrl } from '~/utils/validate'

const props = defineProps<{
  item: CommentItem
}>()

const router = useRouter()
const uStore = useUserStore()
const commentStore = useCommentStore()
const { t } = useI18n()

const loading = ref(false)
const isEditing = ref(false)
const isReplying = ref(false)
const draftComment = ref(props.item.comment)
const replyDraft = ref('')
const renderedComment = ref(props.item.comment)
const textareaRef = ref<{ focus: () => void } | null>(null)
const editButtonId = computed(() => `comment-edit-${props.item.objectId}`)

watch(() => props.item, (next) => {
  isEditing.value = false
  isReplying.value = false
  draftComment.value = next.comment
  replyDraft.value = ''
  renderedComment.value = next.comment
})

const previewedHtml = computedAsync(async () => {
  return await parseMarkdown(renderedComment.value)
}, '')

const articleHref = computed(() => toSafeHttpUrl(props.item.url, uStore.url))

const statusBadgeVariant = computed(() => {
  const map: Record<CommentStatus, 'success' | 'warning' | 'danger'> = {
    approved: 'success',
    waiting: 'warning',
    spam: 'danger',
  }
  return map[props.item.status]
})

const statusLabel = computed(() => t(`status.${props.item.status}`))

async function reconcileCommentList(actedPage: number) {
  const remaining = commentStore.commentListInfo?.data.length || 0
  if (commentStore.currentPage === actedPage && remaining <= 1 && commentStore.currentPage > 1)
    commentStore.currentPage -= 1
  await commentStore.fetchCommentList()
}

async function triggerDeleteComment(id: string) {
  const actedPage = commentStore.currentPage
  const sessionKeyAtStart = uStore.sessionKey
  loading.value = true
  try {
    await commentStore.removeComment(id)
    if (uStore.sessionKey === sessionKeyAtStart) {
      toast.success(t('message.delete_success'))
      await reconcileCommentList(actedPage)
    }
  }
  catch (err) {
    if (uStore.sessionKey === sessionKeyAtStart) {
      toast.error(t('message.delete_error') + (err instanceof Error
        ? ` ${err.message}`
        : ''))
    }
  }
  finally {
    loading.value = false
  }
}

async function restoreEditFocus() {
  await nextTick()
  document.getElementById(editButtonId.value)?.focus()
}

async function startEditing() {
  draftComment.value = renderedComment.value
  isEditing.value = true
  isReplying.value = false
  await nextTick()
  textareaRef.value?.focus()
}

async function cancelEditing() {
  draftComment.value = renderedComment.value
  isEditing.value = false
  await restoreEditFocus()
}

async function saveComment() {
  const sessionKeyAtStart = uStore.sessionKey
  loading.value = true
  let saved = false
  try {
    await commentStore.moderateComment(props.item.objectId, {
      comment: draftComment.value,
    })
    if (uStore.sessionKey === sessionKeyAtStart) {
      renderedComment.value = draftComment.value
      commentStore.updateLocalComment(props.item.objectId, {
        comment: draftComment.value,
      })
      toast.success(t('message.update_success'))
      isEditing.value = false
      saved = true
    }
  }
  catch (err) {
    if (uStore.sessionKey === sessionKeyAtStart) {
      toast.error(err instanceof Error
        ? err.message
        : t('message.update_error'))
    }
  }
  finally {
    loading.value = false
  }
  if (saved)
    await restoreEditFocus()
}

async function submitInlineReply() {
  const text = replyDraft.value.trim()
  if (!text)
    return
  const sessionKeyAtStart = uStore.sessionKey
  loading.value = true
  try {
    await commentStore.replyToComment(props.item.objectId, text, { url: props.item.url })
    if (uStore.sessionKey === sessionKeyAtStart) {
      replyDraft.value = ''
      isReplying.value = false
      toast.success(t('dashboard.reply_sent'))
      await commentStore.fetchCommentList()
    }
  }
  catch (err) {
    if (uStore.sessionKey === sessionKeyAtStart) {
      toast.error(err instanceof Error
        ? err.message
        : t('message.update_error'))
    }
  }
  finally {
    loading.value = false
  }
}

async function changeStatus(status: CommentStatus) {
  const actedPage = commentStore.currentPage
  const sessionKeyAtStart = uStore.sessionKey
  loading.value = true
  try {
    await commentStore.moderateComment(props.item.objectId, { status })
    if (uStore.sessionKey === sessionKeyAtStart) {
      toast.success(t('dashboard.status_updated'))
      await reconcileCommentList(actedPage)
    }
  }
  catch (err) {
    if (uStore.sessionKey === sessionKeyAtStart) {
      toast.error(err instanceof Error
        ? err.message
        : t('message.update_error'))
    }
  }
  finally {
    loading.value = false
  }
}

const controlItems = computed(() => [
  {
    id: undefined,
    title: t('button.approve'),
    show: props.item.status !== 'approved',
    icon: 'i-ri-check-line',
    onClick: () => changeStatus('approved'),
  },
  {
    id: undefined,
    title: t('button.move_to_waiting'),
    show: props.item.status !== 'waiting',
    icon: 'i-ri-todo-line',
    onClick: () => changeStatus('waiting'),
  },
  {
    id: undefined,
    title: t('button.move_to_spam'),
    show: props.item.status !== 'spam',
    icon: 'i-ri-chat-delete-line',
    onClick: () => changeStatus('spam'),
  },
  {
    id: editButtonId.value,
    title: t('button.edit'),
    show: !isEditing.value,
    icon: 'i-ri-edit-line',
    onClick: startEditing,
  },
  {
    id: undefined,
    title: t('button.reply'),
    show: true,
    icon: 'i-ri-reply-line',
    onClick: () => {
      if (commentStore.capabilities.inlineReply) {
        isReplying.value = !isReplying.value
        isEditing.value = false
        return
      }
      router.push({
        query: {
          url: props.item.url,
        },
      })
      scrollTo({
        top: document.getElementById('waline-wrapper')?.offsetTop || 0,
        behavior: 'smooth',
      })
    },
  },
])
</script>

<template>
  <div class="min-w-0 flex flex-col justify-between gap-3">
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-fg-muted">
      <YlfBadge :variant="statusBadgeVariant" appearance="soft">
        {{ statusLabel }}
      </YlfBadge>

      <span class="inline-flex items-center gap-1" :title="t('dashboard.createdAt')">
        <span class="i-ri-time-line" />
        <span class="tabular-nums">{{ dayjs(item.insertedAt || item.createdAt).format('YYYY-MM-DD HH:mm') }}</span>
      </span>

      <a
        v-if="articleHref"
        class="max-w-full inline-flex items-center gap-1 truncate text-brand hover:underline"
        :href="articleHref"
        target="_blank"
        rel="noreferrer"
      >
        <span class="i-ri-link flex-none" />
        <span class="truncate">{{ item.url }}</span>
      </a>
      <span v-else class="max-w-full inline-flex items-center gap-1 truncate text-fg-muted">
        <span class="i-ri-link flex-none" />
        <span class="truncate">{{ item.url }}</span>
      </span>

      <span
        v-if="item.createdAt && item.updatedAt && item.createdAt !== item.updatedAt"
        class="inline-flex items-center gap-1 text-fg-subtle"
        :title="t('dashboard.updatedAt')"
      >
        <span class="i-ri-refresh-line" />
        <span class="tabular-nums">{{ dayjs(item.updatedAt).format('YYYY-MM-DD HH:mm') }}</span>
      </span>
    </div>

    <div v-if="isEditing" class="space-y-3">
      <AppTextarea
        ref="textareaRef"
        v-model="draftComment"
        :aria-label="t('placeholder.edit_content')"
        :placeholder="t('placeholder.edit_content')"
        :disabled="loading"
      />
      <div class="flex flex-wrap items-center justify-end gap-2">
        <YlfButton variant="secondary" size="sm" :disabled="loading" @click="cancelEditing">
          {{ t('button.cancel') }}
        </YlfButton>
        <YlfButton variant="primary" size="sm" :loading="loading" @click="saveComment">
          {{ t('button.save') }}
        </YlfButton>
      </div>
    </div>

    <div
      v-else
      class="comment-markdown max-w-none text-sm text-fg prose prose-sm"
      v-html="previewedHtml"
    />

    <div v-if="isReplying" class="border-t border-border/60 pt-2.5 space-y-2.5">
      <AppTextarea
        v-model="replyDraft"
        :aria-label="t('button.reply')"
        :placeholder="t('placeholder.reply_content')"
        :disabled="loading"
      />
      <div class="flex flex-wrap items-center justify-end gap-2">
        <YlfButton variant="secondary" size="sm" :disabled="loading" @click="isReplying = false">
          {{ t('button.cancel') }}
        </YlfButton>
        <YlfButton variant="primary" size="sm" :loading="loading" :disabled="!replyDraft.trim()" @click="submitInlineReply">
          {{ t('button.send_reply') }}
        </YlfButton>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
      <div class="flex flex-wrap items-center gap-1">
        <template v-for="controlItem in controlItems" :key="controlItem.title">
          <YlfTooltip v-if="controlItem.show" :content="controlItem.title">
            <YlfButton
              :id="controlItem.id"
              variant="ghost"
              size="sm"
              icon-only
              :disabled="loading"
              :aria-label="controlItem.title"
              @click="controlItem.onClick"
            >
              <span :class="controlItem.icon" />
            </YlfButton>
          </YlfTooltip>
        </template>
      </div>

      <AppConfirmPopover
        :title="t('message.delete')"
        :confirm-text="t('button.delete')"
        @confirm="triggerDeleteComment(item.objectId)"
      >
        <template #trigger>
          <YlfButton
            variant="ghost"
            size="sm"
            icon-only
            :disabled="loading"
            :aria-label="t('button.delete')"
            class="hover:!bg-danger-soft hover:!text-danger"
          >
            <span class="i-ri-delete-bin-line" />
          </YlfButton>
        </template>
      </AppConfirmPopover>
    </div>
  </div>
</template>
