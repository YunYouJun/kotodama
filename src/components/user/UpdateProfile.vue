<script lang="ts" setup>
import type { UserInfo } from '~/api/user'
import type { BoundSession } from '~/composables/axios'
import { isClient } from '@vueuse/core'
import YlfAvatar from '@yunlefun/vue/components/YlfAvatar.vue'
import YlfBadge from '@yunlefun/vue/components/YlfBadge.vue'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfInput from '@yunlefun/vue/components/YlfInput.vue'
import axios from 'axios'
import { getUserInfo, updateUser } from '~/api/user'
import { toast } from '~/composables/toast'
import { useUserStore } from '~/stores/user'
import { getAvatarUrl } from '~/utils'
import { toSafeHttpUrl, validateUrl } from '~/utils/validate'

const { t } = useI18n()
const uStore = useUserStore()

const loading = ref(true)
const saving = ref(false)
const urlError = ref('')

function emptyProfile(): UserInfo {
  return {
    email: '',
    github: '',
    type: 'administrator',
    url: '',
    display_name: '',
  }
}

const userInfo = ref<UserInfo>(emptyProfile())
const loadedSession = ref<BoundSession | null>(null)
let activeController: AbortController | undefined
let loadSeq = 0

const githubHref = computed(() => {
  const handle = (userInfo.value.github || '').trim()
  return handle
    ? `https://github.com/${encodeURIComponent(handle)}`
    : undefined
})

const siteHref = computed(() => toSafeHttpUrl(userInfo.value.url))

async function loadProfile(): Promise<void> {
  activeController?.abort()
  activeController = undefined
  const reqId = ++loadSeq

  userInfo.value = emptyProfile()
  loadedSession.value = null
  urlError.value = ''

  const targetSession: BoundSession = {
    serverURL: uStore.serverURL,
    token: uStore.token,
  }
  const sessionKeyAtStart = uStore.sessionKey

  if (!isClient || !targetSession.serverURL || !targetSession.token) {
    loading.value = false
    return
  }

  const controller = new AbortController()
  activeController = controller
  loading.value = true

  try {
    const { data } = await getUserInfo(targetSession, controller.signal)
    if (reqId !== loadSeq || uStore.sessionKey !== sessionKeyAtStart)
      return
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      userInfo.value = {
        ...emptyProfile(),
        ...data,
      }
      loadedSession.value = targetSession
      if (data.display_name)
        uStore.displayName = data.display_name
    }
  }
  catch (error) {
    if (axios.isCancel(error) || reqId !== loadSeq)
      return
    // Other errors handled by axios interceptor
  }
  finally {
    if (reqId === loadSeq)
      loading.value = false
  }
}

watch(
  () => uStore.sessionKey,
  () => {
    loadProfile()
  },
  { flush: 'sync' },
)

onBeforeMount(() => {
  loadProfile()
})

onBeforeUnmount(() => {
  activeController?.abort()
})

async function update() {
  if (saving.value)
    return

  const bound = loadedSession.value
  if (!bound || !bound.serverURL || !bound.token
    || bound.serverURL !== uStore.serverURL || bound.token !== uStore.token) {
    toast.error(t('message.load_error'))
    await loadProfile()
    return
  }

  urlError.value = validateUrl(userInfo.value.url, t, false)
  if (urlError.value)
    return

  saving.value = true
  try {
    const res = await updateUser({
      display_name: userInfo.value.display_name,
      url: userInfo.value.url,
      github: userInfo.value.github,
    }, bound)
    if (res.errno === 0 && uStore.sessionKey === `${bound.serverURL}|${bound.token}`) {
      uStore.displayName = userInfo.value.display_name
      uStore.url = userInfo.value.url
      toast.success(t('message.update_success'))
    }
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <div v-if="loading" class="py-4 space-y-4">
    <div class="mx-auto h-16 w-16 rounded-full bg-bg-soft motion-safe:animate-pulse" />
    <div class="h-9 w-full rounded-ylf bg-bg-soft motion-safe:animate-pulse" />
    <div class="h-9 w-full rounded-ylf bg-bg-soft motion-safe:animate-pulse" />
    <div class="h-9 w-full rounded-ylf bg-bg-soft motion-safe:animate-pulse" />
  </div>

  <form v-else class="space-y-4" novalidate @submit.prevent="update">
    <button type="submit" class="sr-only" tabindex="-1" aria-hidden="true" :disabled="saving" />

    <div class="flex flex-col items-center gap-2.5 py-2">
      <YlfAvatar
        size="lg"
        :src="getAvatarUrl(userInfo.email, 128)"
        :alt="userInfo.display_name || userInfo.email"
        :fallback="(userInfo.display_name || userInfo.email || '?').slice(0, 1).toUpperCase()"
      />
      <YlfBadge
        :variant="userInfo.type === 'administrator' ? 'brand' : 'success'"
        appearance="soft"
      >
        {{
          userInfo.type === 'administrator'
            ? t('user.role_admin')
            : userInfo.type === 'guest'
              ? t('user.role_guest')
              : userInfo.type
        }}
      </YlfBadge>
    </div>

    <AppField id="profile-email" :label="t('user.email_label')">
      <div class="relative flex items-center">
        <a
          v-if="userInfo.email"
          class="absolute left-3 inline-flex text-fg-subtle hover:text-brand"
          :href="`mailto:${userInfo.email}`"
          target="_blank"
          rel="noreferrer"
          title="E-Mail"
        >
          <span class="i-ri-mail-line text-base" />
        </a>
        <span v-else class="i-ri-mail-line pointer-events-none absolute left-3 text-base text-fg-subtle" />
        <YlfInput
          id="profile-email"
          v-model="userInfo.email"
          placeholder="E-Mail"
          disabled
          class="!pl-9"
        />
      </div>
    </AppField>

    <AppField id="profile-name" :label="t('user.name')">
      <div class="relative flex items-center">
        <span class="i-ri-user-line pointer-events-none absolute left-3 text-base text-fg-subtle" />
        <YlfInput
          id="profile-name"
          v-model="userInfo.display_name"
          :placeholder="t('user.name')"
          class="!pl-9"
        />
      </div>
    </AppField>

    <AppField id="profile-github" :label="t('user.github')">
      <div class="relative flex items-center">
        <a
          v-if="githubHref"
          class="absolute left-3 inline-flex text-fg-subtle hover:text-brand"
          :href="githubHref"
          target="_blank"
          rel="noreferrer"
          title="GitHub"
        >
          <span class="i-ri-github-line text-base" />
        </a>
        <span v-else class="i-ri-github-line pointer-events-none absolute left-3 text-base text-fg-subtle" />
        <YlfInput
          id="profile-github"
          v-model="userInfo.github"
          :placeholder="t('user.github')"
          class="!pl-9"
        />
      </div>
    </AppField>

    <AppField id="profile-url" v-slot="{ describedBy }" :label="t('user.url')" :error="urlError">
      <div class="relative flex items-center">
        <a
          v-if="siteHref"
          class="absolute left-3 inline-flex text-fg-subtle hover:text-brand"
          :href="siteHref"
          target="_blank"
          rel="noreferrer"
          :title="t('user.url')"
        >
          <span class="i-ri-link text-base" />
        </a>
        <span v-else class="i-ri-link pointer-events-none absolute left-3 text-base text-fg-subtle" />
        <YlfInput
          id="profile-url"
          v-model="userInfo.url"
          :aria-describedby="describedBy"
          :placeholder="t('user.url')"
          :invalid="Boolean(urlError)"
          class="!pl-9"
          @input="urlError = ''"
        />
      </div>
    </AppField>

    <div class="pt-2">
      <YlfButton
        variant="primary"
        block
        :loading="saving"
        @click="update"
      >
        {{ t('user.update_profile') }}
      </YlfButton>
    </div>
  </form>
</template>
