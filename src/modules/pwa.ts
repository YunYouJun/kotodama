import type { UserModule } from '~/types'

const SW_CLEANED_KEY = 'kotodama:sw-cleaned'

/**
 * Unregister legacy PWA service workers and purge stale Workbox caches so
 * returning visitors immediately receive the latest deployment.
 */
export const install: UserModule = ({ isClient }) => {
  if (!isClient)
    return

  void (async () => {
    try {
      const hadController = Boolean(navigator.serviceWorker?.controller)
      let unregistered = false

      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations()
        if (registrations.length > 0) {
          const results = await Promise.all(registrations.map(registration => registration.unregister()))
          unregistered = results.some(Boolean)
        }
      }

      if ('caches' in window) {
        const cacheKeys = await caches.keys()
        if (cacheKeys.length > 0)
          await Promise.all(cacheKeys.map(cacheKey => caches.delete(cacheKey)))
      }

      if (unregistered && hadController && !sessionStorage.getItem(SW_CLEANED_KEY)) {
        sessionStorage.setItem(SW_CLEANED_KEY, '1')
        window.location.reload()
      }
    }
    catch {
      // Ignore cleanup errors in restricted browsing contexts.
    }
  })()
}
