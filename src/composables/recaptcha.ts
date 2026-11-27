const scriptPromises = new Map<string, Promise<void>>()
const RECAPTCHA_TIMEOUT_MS = 15000

function loadRecaptchaScript(siteKey: string): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined')
    return Promise.resolve()

  if (window.grecaptcha?.execute)
    return Promise.resolve()

  const cached = scriptPromises.get(siteKey)
  if (cached)
    return cached

  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`
    script.async = true
    script.defer = true

    const timer = window.setTimeout(() => {
      scriptPromises.delete(siteKey)
      script.remove()
      reject(new Error('Google reCAPTCHA script load timed out'))
    }, RECAPTCHA_TIMEOUT_MS)

    script.onload = () => {
      window.clearTimeout(timer)
      resolve()
    }
    script.onerror = () => {
      window.clearTimeout(timer)
      scriptPromises.delete(siteKey)
      script.remove()
      reject(new Error('Failed to load Google reCAPTCHA script'))
    }
    document.head.appendChild(script)
  })

  scriptPromises.set(siteKey, promise)
  return promise
}

/**
 * Execute Google reCAPTCHA v3 on demand and return the verification token.
 */
export async function executeRecaptcha(siteKey: string, action = 'login'): Promise<string> {
  if (typeof window === 'undefined')
    return ''

  const normalizedKey = siteKey.trim()
  if (!normalizedKey)
    throw new Error('Missing reCAPTCHA v3 site key')

  await loadRecaptchaScript(normalizedKey)

  return await new Promise<string>((resolve, reject) => {
    const grecaptcha = window.grecaptcha
    if (!grecaptcha?.ready) {
      reject(new Error('Google reCAPTCHA is unavailable'))
      return
    }

    let settled = false
    const timer = window.setTimeout(() => {
      if (settled)
        return
      settled = true
      reject(new Error('Google reCAPTCHA verification timed out'))
    }, RECAPTCHA_TIMEOUT_MS)

    try {
      grecaptcha.ready(() => {
        try {
          Promise.resolve(grecaptcha.execute(normalizedKey, { action })).then(
            (token) => {
              if (settled)
                return
              settled = true
              window.clearTimeout(timer)
              resolve(token)
            },
            (err) => {
              if (settled)
                return
              settled = true
              window.clearTimeout(timer)
              reject(err instanceof Error
                ? err
                : new Error(typeof err === 'string' && err
                    ? err
                    : 'Google reCAPTCHA verification failed'))
            },
          )
        }
        catch (err) {
          if (settled)
            return
          settled = true
          window.clearTimeout(timer)
          reject(err instanceof Error
            ? err
            : new Error('Google reCAPTCHA execution failed'))
        }
      })
    }
    catch (err) {
      if (settled)
        return
      settled = true
      window.clearTimeout(timer)
      reject(err instanceof Error
        ? err
        : new Error('Google reCAPTCHA ready failed'))
    }
  })
}
