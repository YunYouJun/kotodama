<script setup lang="ts">
import type { BoundSession } from '~/composables/axios'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import { updateUser } from '~/api/user'
import { toast } from '~/composables/toast'
import { useUserStore } from '~/stores/user'
import { validateConfirmPassword, validatePassword } from '~/utils/validate'

const { t } = useI18n()
const uStore = useUserStore()

const loading = ref(false)
let sessionSeq = 0
const pwdForm = reactive({
  password: '',
  checkPass: '',
})

const errors = reactive({
  password: '',
  checkPass: '',
})

watch(
  () => uStore.sessionKey,
  () => {
    sessionSeq++
    loading.value = false
    pwdForm.password = ''
    pwdForm.checkPass = ''
    errors.password = ''
    errors.checkPass = ''
  },
  { flush: 'sync' },
)

function validateForm(): boolean {
  errors.password = validatePassword(pwdForm.password, t)
  errors.checkPass = validateConfirmPassword(pwdForm.password, pwdForm.checkPass, t)
  return !errors.password && !errors.checkPass
}

async function updatePassword() {
  if (loading.value)
    return

  const bound: BoundSession = {
    serverURL: uStore.serverURL,
    token: uStore.token,
  }
  const sessionKeyAtStart = uStore.sessionKey
  const requestSeq = sessionSeq
  if (!bound.serverURL || !bound.token) {
    toast.error(t('message.load_error'))
    return
  }

  if (!validateForm()) {
    toast.error(errors.checkPass || errors.password)
    return
  }

  loading.value = true
  try {
    const res = await updateUser({
      password: pwdForm.password,
    }, bound)
    if (requestSeq !== sessionSeq || uStore.sessionKey !== sessionKeyAtStart)
      return
    if (res.errno === 0) {
      toast.success(t('message.update_success'))
      pwdForm.password = ''
      pwdForm.checkPass = ''
    }
  }
  finally {
    if (requestSeq === sessionSeq)
      loading.value = false
  }
}
</script>

<template>
  <form class="pt-2 space-y-4" novalidate @submit.prevent="updatePassword">
    <button type="submit" class="sr-only" tabindex="-1" aria-hidden="true" :disabled="loading" />

    <AppField
      id="update-password"
      v-slot="{ describedBy }"
      :label="t('user.password')"
      :error="errors.password"
      required
    >
      <AppPasswordInput
        id="update-password"
        v-model="pwdForm.password"
        autocomplete="new-password"
        required
        :aria-describedby="describedBy"
        :placeholder="t('user.password')"
        :invalid="Boolean(errors.password)"
        @update:model-value="errors.password = ''"
      />
    </AppField>

    <AppField
      id="update-confirm-password"
      v-slot="{ describedBy }"
      :label="t('user.confirm_password')"
      :error="errors.checkPass"
      required
    >
      <AppPasswordInput
        id="update-confirm-password"
        v-model="pwdForm.checkPass"
        autocomplete="new-password"
        required
        :aria-describedby="describedBy"
        :placeholder="t('user.confirm_password')"
        :invalid="Boolean(errors.checkPass)"
        @update:model-value="errors.checkPass = ''"
      />
    </AppField>

    <div class="pt-2">
      <YlfButton
        variant="primary"
        block
        :loading="loading"
        @click="updatePassword"
      >
        {{ t('user.update_password') }}
      </YlfButton>
    </div>
  </form>
</template>
