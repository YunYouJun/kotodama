<script lang="ts" setup>
import type { CommentItem } from '~/api/comment'
import YlfAvatar from '@yunlefun/vue/components/YlfAvatar.vue'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfCard from '@yunlefun/vue/components/YlfCard.vue'
import { useCommentStore } from '~/stores/comment'
import { useUserStore } from '~/stores/user'
import { getAvatarUrl } from '~/utils'
import { toSafeHttpUrl } from '~/utils/validate'

const { t } = useI18n()
const uStore = useUserStore()
const commentStore = useCommentStore()
const search = ref('')

function getAuthorHref(link?: string) {
  const trimmed = (link || '').trim()
  if (!trimmed)
    return undefined
  return toSafeHttpUrl(trimmed.includes('://')
    ? trimmed
    : `https://${trimmed}`)
}

onBeforeMount(() => {
  if (uStore.token && uStore.serverURL)
    commentStore.fetchCommentList()
})

watch(
  () => uStore.sessionKey,
  (next, prev) => {
    if (next !== prev && uStore.serverURL && uStore.token)
      commentStore.fetchCommentList()
  },
)

async function toggleCurrentPage(page: number) {
  commentStore.currentPage = page
  await commentStore.fetchCommentList()
}

const displayedData = computed(() => {
  const list = commentStore.commentListInfo?.data || []
  const searchContent = search.value.trim().toLowerCase()
  if (!searchContent)
    return list

  const fields: (keyof CommentItem)[] = [
    'mail',
    'ip',
    'nick',
    'comment',
    'url',
    'spaceKey',
  ]
  return list.filter(data =>
    fields.some(field => String(data[field] || '').toLowerCase().includes(searchContent)),
  )
})

const hasActiveSearch = computed(() => Boolean(search.value.trim() || commentStore.filter.keyword.trim()))

function resetFilters() {
  search.value = ''
  commentStore.filter.keyword = ''
}
</script>

<template>
  <YlfCard :hoverable="false" padding="0" class="overflow-hidden">
    <CommentToolbar v-model:local-search="search" />

    <!-- Loading skeleton -->
    <div v-if="commentStore.loading" class="divide-y divide-border">
      <div
        v-for="n in 4"
        :key="n"
        class="grid grid-cols-1 gap-4 p-4 md:grid-cols-[240px_minmax(0,1fr)] sm:p-5"
      >
        <div class="flex items-start gap-3">
          <div class="h-8 w-8 flex-none rounded-full bg-bg-soft motion-safe:animate-pulse" />
          <div class="flex-1 space-y-2">
            <div class="h-4 w-24 rounded-ylf-2xs bg-bg-soft motion-safe:animate-pulse" />
            <div class="h-3 w-36 rounded-ylf-2xs bg-bg-soft motion-safe:animate-pulse" />
          </div>
        </div>
        <div class="space-y-2.5">
          <div class="h-4 w-48 rounded-ylf-2xs bg-bg-soft motion-safe:animate-pulse" />
          <div class="h-4 w-full rounded-ylf-2xs bg-bg-soft motion-safe:animate-pulse" />
          <div class="h-4 w-3/4 rounded-ylf-2xs bg-bg-soft motion-safe:animate-pulse" />
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div
      v-else-if="!displayedData.length"
      class="flex flex-col items-center justify-center px-6 py-16 text-center space-y-3"
    >
      <div class="h-12 w-12 flex items-center justify-center rounded-full bg-surface-inset text-fg-subtle">
        <span class="i-ri-chat-off-line text-2xl" />
      </div>
      <p class="text-base text-fg font-medium">
        {{ t('placeholder.empty') }}
      </p>
      <p class="text-sm text-fg-muted">
        {{ t('dashboard.empty_hint') }}
      </p>
      <YlfButton
        v-if="hasActiveSearch"
        variant="secondary"
        size="sm"
        @click="resetFilters"
      >
        {{ t('button.reset_filter') }}
      </YlfButton>
    </div>

    <!-- Comment rows -->
    <div v-else class="divide-y divide-border">
      <article
        v-for="item in displayedData"
        :key="item.objectId"
        class="grid grid-cols-1 gap-4 p-4 transition-colors md:grid-cols-[240px_minmax(0,1fr)] hover:bg-surface-raised/60 sm:p-5"
      >
        <div class="min-w-0 space-y-2">
          <div class="flex items-center gap-2.5">
            <YlfAvatar
              size="sm"
              :src="item.avatar || getAvatarUrl(item.mail || '')"
              :alt="item.nick"
              :fallback="(item.nick || '?').slice(0, 1).toUpperCase()"
            />
            <div class="min-w-0 flex-1">
              <a
                v-if="getAuthorHref(item.link)"
                class="block truncate text-sm text-brand font-semibold hover:underline"
                :href="getAuthorHref(item.link)"
                target="_blank"
                rel="noreferrer"
              >{{ item.nick }}</a>
              <span v-else class="block truncate text-sm text-fg font-semibold">{{ item.nick }}</span>
            </div>
          </div>

          <a
            v-if="item.mail"
            class="block break-all text-xs text-fg-muted font-mono hover:text-brand"
            :href="`mailto:${item.mail}`"
            target="_blank"
            rel="noreferrer"
          >{{ item.mail }}</a>

          <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-subtle font-mono">
            <span v-if="item.addr">{{ item.addr }}</span>
            <span v-if="item.ip">{{ item.ip }}</span>
          </div>

          <SystemBadge :ua="item.ua" :os="item.os" :browser="item.browser" />
        </div>

        <CommentControl :item="item" />
      </article>
    </div>

    <div
      v-if="commentStore.commentListInfo && commentStore.commentListInfo.totalPages > 1"
      class="border-t border-border bg-surface-inset/50 px-4"
    >
      <AppPagination
        v-model:page="commentStore.currentPage"
        :page-count="commentStore.commentListInfo.totalPages"
        :page-size="commentStore.commentListInfo.pageSize || 10"
        @update:page="toggleCurrentPage"
      />
    </div>
  </YlfCard>
</template>
