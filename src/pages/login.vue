<script lang="ts" setup>
import type { LoginForm } from '~/composables/login'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfCard from '@yunlefun/vue/components/YlfCard.vue'
import YlfCheckbox from '@yunlefun/vue/components/YlfCheckbox.vue'
import YlfInput from '@yunlefun/vue/components/YlfInput.vue'
import { useI18n } from 'vue-i18n'
import { useLogin } from '~/composables/login'
import { config } from '~/config'
import { useUserStore } from '~/stores/user'
import { getNsName, LOGIN_FORM_STORAGE_KEY, scrubLegacyStorage } from '~/utils'
import { validatePassword, validateServerUrl, validateUsername } from '~/utils/validate'

const { t } = useI18n()
const uStore = useUserStore()

scrubLegacyStorage()

const persistedForm = useStorage(LOGIN_FORM_STORAGE_KEY, {
  serverURL: uStore.serverURL,
  email: uStore.email,
  recaptchaV3Key: '',
})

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
          {{ t('login.subtitle') }}
        </p>
      </div>

      <form class="space-y-4" novalidate @submit.prevent="handleLogin">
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

      <div class="flex items-center justify-between border-t border-border pt-4">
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
