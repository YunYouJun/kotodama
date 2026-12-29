<script lang="ts" setup>
import type { LoginForm } from '~/composables/login'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfCard from '@yunlefun/vue/components/YlfCard.vue'
import YlfCheckbox from '@yunlefun/vue/components/YlfCheckbox.vue'
import YlfInput from '@yunlefun/vue/components/YlfInput.vue'
import YlfSegmentedControl from '@yunlefun/vue/components/YlfSegmentedControl.vue'
import { useI18n } from 'vue-i18n'
import { useLogin } from '~/composables/login'
import { toast } from '~/composables/toast'
import { DEFAULT_YUNLE_API_URL, startYunleOidcLogin } from '~/composables/yunle-oidc'
import { config } from '~/config'
import { verifyYunleAccess } from '~/providers'
import { useCommentStore } from '~/stores/comment'
import { useUserStore } from '~/stores/user'
import { clearWalineClientSession, getNsName, LOGIN_FORM_STORAGE_KEY, scrubLegacyStorage } from '~/utils'
import { normalizeServerUrl, validatePassword, validateServerUrl, validateUsername } from '~/utils/validate'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const uStore = useUserStore()
const commentStore = useCommentStore()

scrubLegacyStorage()

const persistedForm = useStorage(LOGIN_FORM_STORAGE_KEY, {
  serverURL: uStore.serverURL,
  email: uStore.email,
  recaptchaV3Key: '',
})

function resolveInitialProvider(): 'waline' | 'yunle' {
  if (route.query.provider === 'waline')
    return 'waline'
  if (route.query.provider === 'yunle')
    return 'yunle'
  if (uStore.provider === 'yunle')
    return 'yunle'
  if (!uStore.serverURL && !persistedForm.value.serverURL)
    return 'yunle'
  return 'waline'
}

const activeProvider = ref<'waline' | 'yunle'>(resolveInitialProvider())
const providerOptions = computed(() => [
  {
    label: t('provider.yunle'),
    value: 'yunle' as const,
  },
  { label: 'Waline', value: 'waline' as const },
])

watch(() => route.query.provider, (next) => {
  if (next === 'waline' || next === 'yunle')
    activeProvider.value = next
})

const requestedSpace = computed(() =>
  typeof route.query.space === 'string'
    ? route.query.space.trim()
    : '',
)

const yunleForm = reactive({
  serverURL: uStore.provider === 'yunle' && uStore.serverURL
    ? uStore.serverURL
    : DEFAULT_YUNLE_API_URL,
  token: '',
})
const yunleErrors = reactive({
  serverURL: '',
  token: '',
})
const yunleLoading = ref(false)
const yunleOidcLoading = ref(false)

async function handleYunleOidcLogin() {
  if (yunleOidcLoading.value || yunleLoading.value)
    return
  yunleErrors.serverURL = validateServerUrl(yunleForm.serverURL, t)
  if (yunleErrors.serverURL)
    return

  yunleOidcLoading.value = true
  try {
    await startYunleOidcLogin({
      serverURL: normalizeServerUrl(yunleForm.serverURL),
      returnSpace: requestedSpace.value || undefined,
    })
  }
  catch (err) {
    yunleOidcLoading.value = false
    toast.error(err instanceof Error && err.message
      ? err.message
      : t('login.yunle_oidc_error'))
  }
}

async function handleYunleLogin() {
  if (yunleLoading.value)
    return
  yunleErrors.serverURL = validateServerUrl(yunleForm.serverURL, t)
  yunleErrors.token = yunleForm.token.trim()
    ? ''
    : t('login.yunle_token_required')
  if (yunleErrors.serverURL || yunleErrors.token)
    return

  yunleLoading.value = true
  try {
    const normalized = normalizeServerUrl(yunleForm.serverURL)
    const token = yunleForm.token.trim()
    const spaces = await verifyYunleAccess(normalized, token)
    const returnSpace = requestedSpace.value
    uStore.setSession({
      provider: 'yunle',
      serverURL: normalized,
      token,
      email: '',
      url: '',
      displayName: t('provider.yunle'),
      spaceKey: returnSpace,
    })
    clearWalineClientSession()
    commentStore.resetComments()
    commentStore.setSpaces(spaces)
    commentStore.setSelectedSpaceKey(returnSpace, { silent: true })
    await router.push(returnSpace
      ? {
          path: '/dashboard',
          query: { space: returnSpace },
        }
      : '/dashboard')
    toast.success(t('message.login_success'))
  }
  catch (err) {
    toast.error(err instanceof Error && err.message
      ? err.message
      : t('message.load_error'))
  }
  finally {
    yunleLoading.value = false
  }
}

const secretForm = reactive({
  code: '',
  password: '',
})

const loginForm = computed<LoginForm>(() => ({
  serverURL: persistedForm.value.serverURL,
  email: persistedForm.value.email,
  recaptchaV3Key: persistedForm.value.recaptchaV3Key,
  code: secretForm.code,
  password: secretForm.password,
}))

const enableRecaptcha = useStorage(getNsName('enableRecaptcha'), config.enableRecaptcha)

function focusById(id: string) {
  document.getElementById(id)?.focus()
}

const errors = reactive({
  serverURL: '',
  email: '',
  password: '',
})

function validateForm(): boolean {
  errors.serverURL = validateServerUrl(persistedForm.value.serverURL, t)
  errors.email = validateUsername(persistedForm.value.email, t)
  errors.password = validatePassword(secretForm.password, t)
  return !errors.serverURL && !errors.email && !errors.password
}

const { handleLogin, loading } = useLogin(loginForm, {
  validate: validateForm,
  enableRecaptcha,
})

onMounted(() => {
  if (activeProvider.value !== 'waline')
    return
  if (!persistedForm.value.serverURL)
    focusById('login-server-url')
  else if (!persistedForm.value.email)
    focusById('login-email')
  else if (!secretForm.password)
    focusById('login-password')
})

function resetLoginForm() {
  persistedForm.value.serverURL = ''
  persistedForm.value.email = ''
  persistedForm.value.recaptchaV3Key = ''
  secretForm.code = ''
  secretForm.password = ''
  errors.serverURL = ''
  errors.email = ''
  errors.password = ''
  focusById('login-server-url')
}
</script>

<template>
  <section class="mx-auto max-w-md px-4 py-10 sm:py-14">
    <YlfCard :hoverable="false" class="space-y-6">
      <div class="text-center space-y-1.5">
        <div class="mx-auto mb-3 h-11 w-11 flex items-center justify-center rounded-ylf-sm bg-brand-soft text-brand">
          <span class="i-mdi-login text-xl" />
        </div>
        <h1 class="text-2xl text-fg font-bold font-heading">
          {{ t('login.title') }}
        </h1>
        <p class="text-sm text-fg-muted">
          {{ activeProvider === 'yunle' ? t('login.yunle_subtitle') : t('login.subtitle') }}
        </p>
      </div>

      <div class="flex justify-center">
        <YlfSegmentedControl
          v-model="activeProvider"
          :options="providerOptions"
          :label="t('provider.label')"
          size="sm"
        />
      </div>

      <div v-if="activeProvider === 'yunle'" class="space-y-4">
        <AppField
          id="yunle-server-url"
          v-slot="{ describedBy }"
          :label="t('login.yunle_server_url_label')"
          :error="yunleErrors.serverURL"
          required
        >
          <YlfInput
            id="yunle-server-url"
            v-model="yunleForm.serverURL"
            name="yunleServerURL"
            type="url"
            autocomplete="url"
            required
            :disabled="yunleLoading || yunleOidcLoading"
            :aria-describedby="describedBy"
            :placeholder="DEFAULT_YUNLE_API_URL"
            :invalid="Boolean(yunleErrors.serverURL)"
            @input="yunleErrors.serverURL = ''"
          />
        </AppField>

        <div class="pt-1">
          <YlfButton
            variant="primary"
            block
            :loading="yunleOidcLoading"
            :disabled="yunleLoading"
            @click="handleYunleOidcLogin"
          >
            <template #icon>
              <span v-if="!yunleOidcLoading" class="i-ri-shield-user-line" />
            </template>
            {{ t('login.yunle_oidc_button') }}
          </YlfButton>
        </div>

        <p class="text-xs text-fg-subtle">
          {{ t('login.yunle_oidc_hint') }}
        </p>

        <details class="border-t border-border pt-3 text-left">
          <summary class="cursor-pointer select-none text-xs text-fg-muted hover:text-fg">
            {{ t('login.yunle_manual_toggle') }}
          </summary>

          <form class="mt-3 space-y-3" novalidate @submit.prevent="handleYunleLogin">
            <button type="submit" class="sr-only" tabindex="-1" aria-hidden="true" :disabled="yunleLoading || yunleOidcLoading" />

            <AppField
              id="yunle-token"
              v-slot="{ describedBy }"
              :label="t('login.yunle_token_label')"
              :error="yunleErrors.token"
              required
            >
              <AppPasswordInput
                id="yunle-token"
                v-model="yunleForm.token"
                name="yunleToken"
                autocomplete="off"
                required
                :disabled="yunleLoading || yunleOidcLoading"
                :aria-describedby="describedBy"
                :placeholder="t('placeholder.yunle_token')"
                :invalid="Boolean(yunleErrors.token)"
                @update:model-value="yunleErrors.token = ''"
              />
            </AppField>

            <p class="text-xs text-fg-subtle">
              {{ t('login.yunle_hint') }}
            </p>

            <YlfButton
              variant="secondary"
              block
              :loading="yunleLoading"
              :disabled="yunleOidcLoading"
              @click="handleYunleLogin"
            >
              {{ t('login.yunle_manual_submit') }}
            </YlfButton>
          </form>
        </details>
      </div>

      <form v-else class="space-y-4" novalidate @submit.prevent="handleLogin">
        <!-- Hidden submit allows native Enter-key submission alongside YlfButton -->
        <button type="submit" class="sr-only" tabindex="-1" aria-hidden="true" :disabled="loading" />

        <AppField
          id="login-server-url"
          v-slot="{ describedBy }"
          :label="t('login.server_url_label')"
          :error="errors.serverURL"
          required
        >
          <YlfInput
            id="login-server-url"
            v-model="persistedForm.serverURL"
            name="serverURL"
            type="url"
            autocomplete="url"
            required
            :disabled="loading"
            :aria-describedby="describedBy"
            :placeholder="t('placeholder.server_url')"
            :invalid="Boolean(errors.serverURL)"
            @input="errors.serverURL = ''"
          />
        </AppField>

        <AppField
          id="login-email"
          v-slot="{ describedBy }"
          :label="t('login.email_label')"
          :error="errors.email"
          required
        >
          <YlfInput
            id="login-email"
            v-model="persistedForm.email"
            name="email"
            type="text"
            autocomplete="username"
            required
            :disabled="loading"
            :aria-describedby="describedBy"
            :placeholder="t('placeholder.email')"
            :invalid="Boolean(errors.email)"
            @input="errors.email = ''"
          />
        </AppField>

        <AppField
          id="login-password"
          v-slot="{ describedBy }"
          :label="t('login.password_label')"
          :error="errors.password"
          required
        >
          <AppPasswordInput
            id="login-password"
            v-model="secretForm.password"
            name="password"
            autocomplete="current-password"
            required
            :disabled="loading"
            :aria-describedby="describedBy"
            :placeholder="t('placeholder.password')"
            :invalid="Boolean(errors.password)"
            @update:model-value="errors.password = ''"
          />
        </AppField>

        <div class="flex items-center gap-2.5 pt-1 text-left">
          <YlfCheckbox id="login-recaptcha" v-model="enableRecaptcha" :disabled="loading" />
          <label for="login-recaptcha" class="cursor-pointer select-none text-sm text-fg-muted">
            {{ t('login.use_recaptcha') }}
          </label>
        </div>

        <AppField
          v-if="enableRecaptcha"
          id="login-recaptcha-key"
          :label="t('login.recaptcha_key_label')"
        >
          <YlfInput
            id="login-recaptcha-key"
            v-model="persistedForm.recaptchaV3Key"
            name="recaptchaV3Key"
            type="text"
            autocomplete="off"
            :disabled="loading"
            :placeholder="t('placeholder.recaptcha_v3_key')"
          />
        </AppField>

        <div class="pt-2">
          <YlfButton
            variant="primary"
            block
            :loading="loading"
            @click="handleLogin"
          >
            {{ t('button.login') }}
          </YlfButton>
        </div>
      </form>

      <div v-if="activeProvider === 'waline'" class="flex items-center justify-between border-t border-border pt-4">
        <RouterLink v-slot="{ href, navigate }" custom to="/register">
          <YlfButton tag="a" :href="href" variant="ghost" size="sm" @click="navigate">
            {{ t('button.register') }}
          </YlfButton>
        </RouterLink>

        <WithGithub />

        <YlfButton variant="ghost" size="sm" :disabled="loading" @click="resetLoginForm">
          {{ t('button.reset') }}
        </YlfButton>
      </div>
    </YlfCard>
  </section>
</template>
