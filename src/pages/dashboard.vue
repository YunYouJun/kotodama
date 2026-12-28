<script setup lang="ts">
import YlfBadge from '@yunlefun/vue/components/YlfBadge.vue'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import { useCommentStore } from '~/stores/comment'
import { useUserStore } from '~/stores/user'

const { t } = useI18n()
const route = useRoute()
const uStore = useUserStore()
const commentStore = useCommentStore()

const pageUrl = computed(() => route.query.url?.toString() || '/')
const serverHost = computed(() => {
  if (!uStore.serverURL)
    return ''
  try {
    return new URL(uStore.serverURL).host
  }
  catch {
    return uStore.serverURL
  }
})
</script>

<template>
  <div
    data-ylf-profile="admin"
    class="mx-auto max-w-[var(--ylf-layout-page,1200px)] w-full px-4 py-6 text-left space-y-6 sm:px-6"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-2.5">
          <h1 class="text-2xl text-fg font-bold font-heading">
            {{ t('dashboard.title') }}
          </h1>
          <YlfBadge variant="neutral">
            <span>{{ uStore.provider === 'yunle' ? t('provider.yunle') : 'Waline' }}</span>
          </YlfBadge>
          <YlfBadge v-if="serverHost" variant="neutral">
            <span class="i-ri-server-line" />
            <span>{{ serverHost }}</span>
          </YlfBadge>
        </div>
        <p class="text-sm text-fg-muted">
          {{ t('dashboard.subtitle') }}
        </p>
      </div>

      <div class="flex items-center gap-2">
        <ImportExportDialog />
        <YlfButton
          variant="secondary"
          size="sm"
          :loading="commentStore.loading"
          @click="commentStore.fetchCommentList()"
        >
          <template #icon>
            <span v-if="!commentStore.loading" class="i-ri-refresh-line" />
          </template>
          {{ t('button.refresh') }}
        </YlfButton>
      </div>
    </div>

    <CommentTable />

    <WalineClient v-if="uStore.provider === 'waline'" :path="pageUrl" />
  </div>
</template>
