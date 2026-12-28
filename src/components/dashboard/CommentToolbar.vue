<script lang="ts" setup>
import type { CommentStatus } from '~/api/comment'
import YlfInput from '@yunlefun/vue/components/YlfInput.vue'
import YlfSegmentedControl from '@yunlefun/vue/components/YlfSegmentedControl.vue'
import { useCommentStore } from '~/stores/comment'

const localSearch = defineModel<string>('localSearch', { default: '' })

const { t } = useI18n()
const commentStore = useCommentStore()

const statusIcons: Record<CommentStatus, string> = {
  approved: 'i-ri-chat-check-line',
  waiting: 'i-ri-message-line',
  spam: 'i-ri-chat-delete-line',
}

const statusOptions = computed(() => [
  {
    label: t('status.approved'),
    value: 'approved' as CommentStatus,
  },
  {
    label: t('status.waiting'),
    value: 'waiting' as CommentStatus,
    count: commentStore.commentListInfo?.waitingCount,
  },
  {
    label: t('status.spam'),
    value: 'spam' as CommentStatus,
    count: commentStore.commentListInfo?.spamCount,
  },
])

const ownerOptions = computed(() => [
  {
    label: t('owner.all'),
    value: 'all',
  },
  {
    label: t('owner.mine'),
    value: 'mine',
  },
])
</script>

<template>
  <div class="border-b border-border bg-surface-inset/70 p-4 space-y-3 sm:px-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <YlfSegmentedControl
        v-model="commentStore.filter.status"
        :options="statusOptions"
        :label="t('dashboard.title')"
        size="sm"
      >
        <template #icon="{ option }">
          <span :class="statusIcons[option.value]" />
        </template>
      </YlfSegmentedControl>

      <YlfSegmentedControl
        v-if="commentStore.capabilities.ownerFilter"
        v-model="commentStore.filter.owner"
        :options="ownerOptions"
        :label="t('owner.all')"
        size="sm"
      />

      <select
        v-else-if="commentStore.capabilities.spaces"
        v-model="commentStore.selectedSpaceKey"
        :aria-label="t('dashboard.space')"
        class="h-8 border border-border rounded-ylf-sm bg-surface px-2.5 text-sm text-fg"
      >
        <option value="">
          {{ t('dashboard.all_spaces') }}
        </option>
        <option v-for="space in commentStore.spaces" :key="space.id" :value="space.spaceKey">
          {{ space.name }} ({{ space.spaceKey }})
        </option>
      </select>
    </div>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div class="relative flex items-center">
        <span class="i-ri-search-line pointer-events-none absolute left-3 text-sm text-fg-subtle" />
        <YlfInput
          v-model="commentStore.filter.keyword"
          size="sm"
          :aria-label="t('placeholder.keyword')"
          :placeholder="t('placeholder.keyword')"
          class="!pl-9 !pr-8"
        />
        <button
          v-if="commentStore.filter.keyword"
          type="button"
          class="absolute right-2 h-6 w-6 inline-flex items-center justify-center rounded-ylf-2xs border-none bg-transparent text-fg-subtle hover:text-fg"
          :aria-label="t('button.clear')"
          @click="commentStore.filter.keyword = ''"
        >
          <span class="i-ri-close-line text-sm" />
        </button>
      </div>

      <div class="relative flex items-center">
        <span class="i-ri-filter-3-line pointer-events-none absolute left-3 text-sm text-fg-subtle" />
        <YlfInput
          v-model="localSearch"
          size="sm"
          :aria-label="t('placeholder.search')"
          :placeholder="t('placeholder.search')"
          class="!pl-9 !pr-8"
        />
        <button
          v-if="localSearch"
          type="button"
          class="absolute right-2 h-6 w-6 inline-flex items-center justify-center rounded-ylf-2xs border-none bg-transparent text-fg-subtle hover:text-fg"
          :aria-label="t('button.clear')"
          @click="localSearch = ''"
        >
          <span class="i-ri-close-line text-sm" />
        </button>
      </div>
    </div>
  </div>
</template>
