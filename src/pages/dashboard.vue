<script setup lang="ts">
import YlfBadge from '@yunlefun/vue/components/YlfBadge.vue'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import { useCommentStore } from '~/stores/comment'
import { useUserStore } from '~/stores/user'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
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

function resolveQuerySpace(): string {
  return typeof route.query.space === 'string'
    ? route.query.space.trim()
    : ''
}

function redirectToLogin() {
  const provider = route.query.provider === 'waline'
    ? 'waline'
    : (route.query.provider === 'yunle' || uStore.provider === 'yunle'
        ? 'yunle'
        : 'waline')
  const space = resolveQuerySpace()
  void router.replace({
    path: '/login',
    query: {
      provider,
      ...(space
        ? { space }
        : {}),
    },
  })
}

if (uStore.token && uStore.provider === 'yunle') {
  const querySpace = resolveQuerySpace()
  if (querySpace)
    commentStore.setSelectedSpaceKey(querySpace, { silent: true })
  else if (route.query.provider === 'yunle')
    commentStore.setSelectedSpaceKey('', { silent: true })
}

onMounted(() => {
  if (!uStore.token)
    redirectToLogin()
})

watch(() => commentStore.authExpiredTick, () => {
  redirectToLogin()
})

watch(() => commentStore.selectedSpaceKey, (next) => {
  if (typeof window === 'undefined' || !uStore.token || uStore.provider !== 'yunle')
    return
  const current = resolveQuerySpace()
  if (current === next)
    return
  const nextQuery = { ...route.query }
  if (next)
    nextQuery.space = next
  else
    delete nextQuery.space
  void router.replace({ query: nextQuery })
})

watch(() => route.query.space, () => {
  if (!uStore.token || uStore.provider !== 'yunle')
    return
  const next = resolveQuerySpace()
  if (next !== commentStore.selectedSpaceKey)
    commentStore.setSelectedSpaceKey(next)
})

async function handleRefresh() {
  await Promise.all([
    commentStore.fetchSpaces(),
    commentStore.fetchCommentList(),
  ])
}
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
          <SpaceSwitcher v-if="commentStore.capabilities.spaces" />
          <YlfBadge v-else variant="neutral">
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
          @click="handleRefresh"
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
