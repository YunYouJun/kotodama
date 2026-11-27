import type { UserModule } from '~/types'
import { createPinia } from 'pinia'
import { scrubLegacyStorage } from '~/utils'

// Setup Pinia
// https://pinia.esm.dev/
export const install: UserModule = ({ isClient, initialState, app }) => {
  if (isClient)
    scrubLegacyStorage()

  const pinia = createPinia()
  app.use(pinia)

  // Exclude browser-owned `user` state from SSG hydration so prerendered HTML
  // never overwrites persisted `localStorage` tokens/serverURL with empty defaults.
  if (isClient) {
    const { user: _ignoredUser, ...rest } = initialState.pinia || {}
    pinia.state.value = rest
  }
  else {
    const { user: _ignoredUser, ...rest } = pinia.state.value
    initialState.pinia = rest
  }
}
