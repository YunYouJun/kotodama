import type { Ref } from 'vue'
import type { LoginParams } from '~/api/auth'
import axios from 'axios'
import { login } from '~/api/auth'
import { executeRecaptcha } from '~/composables/recaptcha'
import { toast } from '~/composables/toast'
import { config } from '~/config'
import { useCommentStore } from '~/stores/comment'
import { useUserStore } from '~/stores/user'
import { clearWalineClientSession } from '~/utils'
import { normalizeServerUrl } from '~/utils/validate'

export interface LoginForm extends LoginParams {
  serverURL: string
  /**
   * reCAPTCHA v3 client key
   */
  recaptchaV3Key?: string
}

export interface UseLoginOptions {
  validate?: () => boolean
  enableRecaptcha?: Ref<boolean>
}

export function useLogin(loginForm: Ref<LoginForm>, options: UseLoginOptions = {}) {
  const { t } = useI18n()
  const router = useRouter()
  const uStore = useUserStore()
  const commentStore = useCommentStore()

  const loading = ref(false)
  const remember = ref(true)

  /**
   * Execute login flow with a synchronous snapshot of submitted credentials and server.
   * Preserves any existing active session until the replacement login succeeds.
   */
  async function handleLogin(): Promise<void> {
    if (loading.value)
      return

    if (options.validate && !options.validate())
      return

    const submission = {
      serverURL: normalizeServerUrl(loginForm.value.serverURL),
      email: loginForm.value.email.trim(),
      password: loginForm.value.password,
      siteKey: (loginForm.value.recaptchaV3Key || config.recaptchaV3Key || '').trim(),
      enableRecaptcha: Boolean(options.enableRecaptcha?.value),
    }

    loading.value = true

    try {
      let recaptchaToken: string | undefined
      if (submission.enableRecaptcha)
        recaptchaToken = await executeRecaptcha(submission.siteKey, 'login')

      const res = await login({
        email: submission.email,
        password: submission.password,
        recaptchaV3: recaptchaToken,
      }, submission.serverURL)

      if (res && res.data && res.data.token) {
        uStore.setSession({
          serverURL: submission.serverURL,
          token: remember.value ? res.data.token : '',
          email: remember.value ? submission.email : uStore.email,
          url: res.data.url || '',
          displayName: res.data.display_name || submission.email,
        })

        clearWalineClientSession()
        commentStore.resetComments()

        await router.push('/dashboard')
        toast.success(t('message.login_success'))
      }
      else if (!res?.errmsg) {
        toast.error(`${res?.errno
          ? `${res.errno}: `
          : ''}${t('message.load_error')}`)
      }
    }
    catch (error) {
      if (!axios.isAxiosError(error)) {
        toast.error(error instanceof Error && error.message
          ? error.message
          : t('message.load_error'))
      }
    }
    finally {
      loading.value = false
    }
  }

  return {
    loading,
    handleLogin,
  }
}
