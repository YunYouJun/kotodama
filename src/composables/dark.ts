import { useColorMode } from '@vueuse/core'
import { computed, watch } from 'vue'

export type ColorModePreference = 'light' | 'dark' | 'auto'

const COLOR_MODE_STORAGE_KEY = 'vueuse-color-scheme'
const COLOR_MODE_ORDER: readonly ColorModePreference[] = ['light', 'dark', 'auto']

export const colorMode = useColorMode({
  emitAuto: true,
  initialValue: 'auto',
  storageKey: COLOR_MODE_STORAGE_KEY,
})

export function normalizeColorMode(value: string): ColorModePreference {
  if (value === 'light' || value === 'dark' || value === 'auto')
    return value
  return 'auto'
}

export function setColorMode(mode: ColorModePreference): void {
  colorMode.store.value = mode
}

if (typeof window !== 'undefined') {
  watch(
    () => colorMode.store.value,
    (value) => {
      const normalized = normalizeColorMode(value)
      if (value !== normalized) {
        // Persist directly too so cross-tab storage normalization repairs localStorage even when VueUse pauses its watch.
        try {
          if (localStorage.getItem(COLOR_MODE_STORAGE_KEY) !== normalized)
            localStorage.setItem(COLOR_MODE_STORAGE_KEY, normalized)
        }
        catch {
          // Ignore storage errors in restricted contexts
        }
        colorMode.store.value = normalized
      }
    },
    { immediate: true, flush: 'sync' },
  )
}

export const isDark = computed(() => {
  const mode = normalizeColorMode(colorMode.value)
  if (mode === 'auto')
    return colorMode.system.value === 'dark'
  return mode === 'dark'
})

export function toggleDark(): void {
  const current = normalizeColorMode(colorMode.value)
  const nextIndex = (COLOR_MODE_ORDER.indexOf(current) + 1) % COLOR_MODE_ORDER.length
  setColorMode(COLOR_MODE_ORDER[nextIndex])
}
