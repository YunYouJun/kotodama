import type { KotodamaProvider, ProviderKind, ProviderSession } from './types'
import { createWalineProvider } from './waline'
import { createYunleProvider } from './yunle'

export function createProvider(kind: ProviderKind, session: ProviderSession): KotodamaProvider {
  if (kind === 'yunle')
    return createYunleProvider(session)
  return createWalineProvider(session)
}

export * from './types'
export * from './waline'
export * from './yunle'
