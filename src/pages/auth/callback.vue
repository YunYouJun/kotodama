<script lang="ts" setup>
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfCard from '@yunlefun/vue/components/YlfCard.vue'
import { useI18n } from 'vue-i18n'
import { toast } from '~/composables/toast'
import { completeYunleOidcCallback } from '~/composables/yunle-oidc'
import { verifyYunleAccess } from '~/providers'
import { useCommentStore } from '~/stores/comment'
import { useUserStore } from '~/stores/user'
import { clearWalineClientSession } from '~/utils'

const { t } = useI18n()
const router = useRouter()
const uStore = useUserStore()
const commentStore = useCommentStore()

const loading = ref(true)
const errorMessage = ref('')

onMounted(async () => {
  try {
    const result = await completeYunleOidcCallback()
    const spaces = await verifyYunleAccess(result.serverURL, result.accessToken)
    const returnSpace = result.returnSpace?.trim() || ''
    uStore.setSession({
      provider: 'yunle',
      serverURL: result.serverURL,
      token: result.accessToken,
      refreshToken: result.refreshToken,
      expiresAt: result.expiresAt,
      oidcIssuer: result.issuer,
      oidcClientId: result.clientId,
      oidcResource: result.resource,
      email: result.email,
      url: '',
      displayName: result.displayName || t('provider.yunle'),
      spaceKey: returnSpace,
    })
    clearWalineClientSession()
    commentStore.resetComments()
    commentStore.setSpaces(spaces)
    commentStore.setSelectedSpaceKey(returnSpace, { silent: true })
    await router.replace(returnSpace
      ? {
          path: '/dashboard',
          query: { space: returnSpace },
        }
      : '/dashboard')
    toast.success(t('message.login_success'))
  }
  catch (err) {
    errorMessage.value = err instanceof Error && err.message
      ? err.message
      : t('login.yunle_oidc_error')
  }
  finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="mx-auto max-w-md px-4 py-12 sm:py-16">
    <YlfCard :hoverable="false" class="text-center space-y-4">
      <template v-if="loading">
        <div class="mx-auto h-11 w-11 flex items-center justify-center rounded-ylf-sm bg-brand-soft text-brand">
          <span class="i-ri-loader-4-line animate-spin text-xl" />
        </div>
        <h1 class="text-xl text-fg font-bold font-heading">
          {{ t('login.yunle_oidc_processing') }}
        </h1>
        <p class="text-sm text-fg-muted">
          {{ t('login.yunle_oidc_processing_hint') }}
        </p>
      </template>

      <template v-else-if="errorMessage">
        <div class="mx-auto h-11 w-11 flex items-center justify-center rounded-ylf-sm bg-danger-soft text-danger">
          <span class="i-ri-error-warning-line text-xl" />
        </div>
        <h1 class="text-xl text-fg font-bold font-heading">
          {{ t('login.yunle_oidc_error_title') }}
        </h1>
        <p class="break-words text-sm text-fg-muted">
          {{ errorMessage }}
        </p>
        <div class="pt-2">
          <RouterLink v-slot="{ href, navigate }" custom to="/login">
            <YlfButton tag="a" :href="href" variant="primary" block @click="navigate">
              {{ t('login.yunle_oidc_back_to_login') }}
            </YlfButton>
          </RouterLink>
        </div>
      </template>
    </YlfCard>
  </section>
</template>
