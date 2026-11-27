<script lang="ts" setup>
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfCard from '@yunlefun/vue/components/YlfCard.vue'
import YlfInput from '@yunlefun/vue/components/YlfInput.vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { register } from '~/api/auth'
import { toast } from '~/composables/toast'
import { useUserStore } from '~/stores/user'
import {
  normalizeServerUrl,
  validateConfirmPassword,
  validateEmail,
  validatePassword,
  validateServerUrl,
  validateUrl,
} from '~/utils/validate'

const router = useRouter()
const { t } = useI18n()
const uStore = useUserStore()

const loading = ref(false)
const registerForm = reactive({
  serverURL: uStore.serverURL,
  display_name: '',
  email: '',
  password: '',
  checkPass: '',
  url: '',
})

const errors = reactive({
  serverURL: '',
  email: '',
  url: '',
  password: '',
  checkPass: '',
})

function focusById(id: string) {
  document.getElementById(id)?.focus()
}

onMounted(() => {
  if (!registerForm.email)
    focusById('register-email')
  else if (!registerForm.password)
    focusById('register-password')
})

function validateForm(): boolean {
  errors.serverURL = validateServerUrl(registerForm.serverURL, t)
  errors.email = validateEmail(registerForm.email, t)
  errors.url = validateUrl(registerForm.url, t, true)
  errors.password = validatePassword(registerForm.password, t)
  errors.checkPass = validateConfirmPassword(registerForm.password, registerForm.checkPass, t)
  return !errors.serverURL && !errors.email && !errors.url && !errors.password && !errors.checkPass
}

async function handleRegister(): Promise<void> {
  if (loading.value)
    return

  if (!validateForm())
    return

  const serverURL = normalizeServerUrl(registerForm.serverURL)
  loading.value = true

  try {
    const res = await register({
      display_name: registerForm.display_name.trim(),
      email: registerForm.email.trim(),
      url: registerForm.url.trim(),
      password: registerForm.password,
    }, serverURL)

    if (res && res.errno === 0) {
      toast.success(t('message.register_success'))
      await router.push('/login')
    }
    else if (res && !res.errmsg) {
      toast.error(`${res.errno
        ? `${res.errno}: `
        : ''}${t('message.load_error')}`)
    }
  }
  catch {
    // Handled by axios interceptor
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="mx-auto max-w-md px-4 py-10 sm:py-14">
    <YlfCard :hoverable="false" class="space-y-6">
      <div class="text-center space-y-1.5">
        <div class="mx-auto mb-3 h-11 w-11 flex items-center justify-center rounded-ylf-sm bg-brand-soft text-brand">
          <span class="i-ri-user-add-line text-xl" />
        </div>
        <h1 class="text-2xl text-fg font-bold font-heading">
          {{ t('register.title') }}
        </h1>
        <p class="text-sm text-fg-muted">
          {{ t('register.subtitle') }}
        </p>
      </div>

      <form class="space-y-4" novalidate @submit.prevent="handleRegister">
        <button type="submit" class="sr-only" tabindex="-1" aria-hidden="true" :disabled="loading" />

        <AppField
          id="register-server-url"
          v-slot="{ describedBy }"
          :label="t('register.server_url_label')"
          :error="errors.serverURL"
          required
        >
          <YlfInput
            id="register-server-url"
            v-model="registerForm.serverURL"
            name="serverURL"
            type="url"
            autocomplete="url"
            required
            :aria-describedby="describedBy"
            :placeholder="t('placeholder.server_url')"
            :invalid="Boolean(errors.serverURL)"
            @input="errors.serverURL = ''"
          />
        </AppField>

        <AppField
          id="register-display-name"
          :label="t('register.nickname_label')"
        >
          <YlfInput
            id="register-display-name"
            v-model="registerForm.display_name"
            name="display_name"
            type="text"
            autocomplete="nickname"
            :placeholder="t('placeholder.nickname')"
          />
        </AppField>

        <AppField
          id="register-email"
          v-slot="{ describedBy }"
          :label="t('register.email_label')"
          :error="errors.email"
          required
        >
          <YlfInput
            id="register-email"
            v-model="registerForm.email"
            name="email"
            type="email"
            autocomplete="email"
            required
            :aria-describedby="describedBy"
            :placeholder="t('placeholder.email')"
            :invalid="Boolean(errors.email)"
            @input="errors.email = ''"
          />
        </AppField>

        <AppField
          id="register-url"
          v-slot="{ describedBy }"
          :label="t('register.url_label')"
          :error="errors.url"
          required
        >
          <YlfInput
            id="register-url"
            v-model="registerForm.url"
            name="url"
            type="url"
            autocomplete="url"
            required
            :aria-describedby="describedBy"
            :placeholder="t('user.url')"
            :invalid="Boolean(errors.url)"
            @input="errors.url = ''"
          />
        </AppField>

        <AppField
          id="register-password"
          v-slot="{ describedBy }"
          :label="t('register.password_label')"
          :error="errors.password"
          required
        >
          <AppPasswordInput
            id="register-password"
            v-model="registerForm.password"
            name="password"
            autocomplete="new-password"
            required
            :aria-describedby="describedBy"
            :placeholder="t('placeholder.password')"
            :invalid="Boolean(errors.password)"
            @update:model-value="errors.password = ''"
          />
        </AppField>

        <AppField
          id="register-check-pass"
          v-slot="{ describedBy }"
          :label="t('register.confirm_password_label')"
          :error="errors.checkPass"
          required
        >
          <AppPasswordInput
            id="register-check-pass"
            v-model="registerForm.checkPass"
            name="checkPass"
            autocomplete="new-password"
            required
            :aria-describedby="describedBy"
            :placeholder="t('message.input_password_again')"
            :invalid="Boolean(errors.checkPass)"
            @update:model-value="errors.checkPass = ''"
          />
        </AppField>

        <div class="pt-2">
          <YlfButton
            variant="primary"
            block
            :loading="loading"
            @click="handleRegister"
          >
            {{ t('button.register') }}
          </YlfButton>
        </div>
      </form>

      <div class="flex items-center justify-between border-t border-border pt-4">
        <RouterLink v-slot="{ href, navigate }" custom to="/login">
          <YlfButton tag="a" :href="href" variant="ghost" size="sm" @click="navigate">
            {{ t('register.switch_to_login') }}
          </YlfButton>
        </RouterLink>
        <WithGithub />
      </div>
    </YlfCard>
  </section>
</template>
