<script setup lang="ts">
import { isClient } from '@vueuse/core'
import { Waline } from '@waline/client/component'
import YlfBadge from '@yunlefun/vue/components/YlfBadge.vue'
import YlfCard from '@yunlefun/vue/components/YlfCard.vue'
import { onWatcherCleanup } from 'vue'
import { isDark } from '~/composables'
import { useUserStore } from '~/stores/user'
import { clearWalineClientSession, syncWalineClientSession } from '~/utils'
import { toSafeHttpUrl } from '~/utils/validate'

import '@waline/client/style'
import '~/styles/waline.css'

const props = defineProps<{
  path: string
}>()

const { t, locale } = useI18n()
const uStore = useUserStore()
const route = useRoute()
const router = useRouter()
const curPath = computed(() => route.query.url?.toString() || '')
const walineReady = ref(false)
let disposed = false
let mountSeq = 0

async function prepareWalineMount(): Promise<void> {
  if (!isClient)
    return

  const seq = ++mountSeq
  walineReady.value = false

  // Strip `?token=` via Vue Router before mounting `@waline/client` so Waline neither
  // consumes arbitrary URL tokens nor allows Router history to restore them later.
  if ('token' in route.query) {
    const nextQuery = { ...route.query }
    delete nextQuery.token
    await router.replace({
      path: route.path,
      query: nextQuery,
      hash: route.hash,
    })
    if (disposed || seq !== mountSeq)
      return
  }

  if (uStore.serverURL && uStore.token)
    syncWalineClientSession(uStore.session)
  else
    clearWalineClientSession()

  if (!disposed && seq === mountSeq)
    walineReady.value = Boolean(uStore.serverURL)
}

onBeforeMount(() => {
  prepareWalineMount()
})

onBeforeUnmount(() => {
  disposed = true
  clearWalineClientSession()
})

watch(
  [
    () => uStore.sessionKey,
    () => route.query.token,
  ],
  () => {
    prepareWalineMount()
  },
  { flush: 'sync' },
)

const cdnPrefix = 'https://unpkg.com/'
const emoji = computed<(`https://${string}`)[]>(() => [
  `${cdnPrefix}@waline/emojis/bilibili`,
  `${cdnPrefix}@waline/emojis/qq`,
  `${cdnPrefix}@waline/emojis/weibo`,
])

const safeTargetUrl = computed(() => {
  if (!curPath.value)
    return undefined
  return toSafeHttpUrl(curPath.value, uStore.url)
})

const safeDisplayHref = computed(() => {
  return toSafeHttpUrl(curPath.value || props.path, uStore.url)
})

const title = ref('')

watch(
  safeTargetUrl,
  async (targetUrl) => {
    if (!isClient || !targetUrl) {
      title.value = ''
      return
    }

    const controller = new AbortController()
    onWatcherCleanup(() => controller.abort())

    try {
      const html = await fetch(targetUrl, { signal: controller.signal }).then(res => res.text())
      if (controller.signal.aborted)
        return
      const doc = new DOMParser().parseFromString(html, 'text/html')
      title.value = doc.title || ''
    }
    catch {
      if (!controller.signal.aborted)
        title.value = ''
    }
  },
  { immediate: true },
)
</script>

<template>
  <YlfCard v-if="uStore.serverURL" id="waline-wrapper" :hoverable="false" class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
      <div class="min-w-0 space-y-1">
        <div class="flex items-center gap-2">
          <YlfBadge variant="brand" appearance="soft">
            <span class="i-ri-reply-line" />
            <span>{{ t('dashboard.reply_target') }}</span>
          </YlfBadge>
          <h2 v-if="title" class="truncate text-base text-fg font-semibold">
            {{ title }}
          </h2>
        </div>

        <a
          v-if="safeDisplayHref"
          class="max-w-full inline-flex items-center gap-1 truncate text-xs text-brand font-mono hover:underline"
          :href="safeDisplayHref"
          target="_blank"
          rel="noreferrer"
        >
          <span class="i-ri-link flex-none" />
          <span class="truncate">{{ safeDisplayHref }}</span>
        </a>
        <span v-else class="max-w-full inline-flex items-center gap-1 truncate text-xs text-fg-muted font-mono">
          <span class="i-ri-link flex-none" />
          <span class="truncate">{{ curPath || path }}</span>
        </span>
      </div>
    </div>

    <ClientOnly>
      <Waline
        v-if="walineReady"
        :key="uStore.sessionKey"
        :server-u-r-l="uStore.serverURL"
        :lang="locale"
        :path="path"
        :dark="isDark"
        :emoji="emoji"
        login="disable"
      />
    </ClientOnly>
  </YlfCard>
</template>
