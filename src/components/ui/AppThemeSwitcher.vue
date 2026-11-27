<script setup lang="ts">
import type { ColorModePreference } from '~/composables/dark'
import { useMounted } from '@vueuse/core'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfSegmentedControl from '@yunlefun/vue/components/YlfSegmentedControl.vue'
import {
  DropdownMenuContent,
  DropdownMenuItemIndicator,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from 'reka-ui'
import { colorMode, normalizeColorMode, setColorMode } from '~/composables/dark'

const { t } = useI18n()
const isMounted = useMounted()

const activeMode = computed<ColorModePreference>({
  get: () => (isMounted.value
    ? normalizeColorMode(colorMode.value)
    : 'auto'),
  set: mode => setColorMode(mode),
})

const iconMap: Record<ColorModePreference, string> = {
  light: 'i-ri-sun-line',
  dark: 'i-ri-moon-line',
  auto: 'i-ri-computer-line',
}

const themeOptions = computed(() => [
  {
    value: 'light' as ColorModePreference,
    label: t('theme.light'),
  },
  {
    value: 'dark' as ColorModePreference,
    label: t('theme.dark'),
  },
  {
    value: 'auto' as ColorModePreference,
    label: t('theme.system'),
  },
])

const currentLabel = computed(() => {
  const current = themeOptions.value.find(option => option.value === activeMode.value)
  return current?.label || t('theme.system')
})
</script>

<template>
  <div class="inline-flex items-center">
    <div class="hidden sm:inline-flex">
      <YlfSegmentedControl
        v-model="activeMode"
        :options="themeOptions"
        :label="t('theme.label')"
        size="sm"
        icon-only
      >
        <template #icon="{ option }">
          <span :class="iconMap[option.value]" />
        </template>
      </YlfSegmentedControl>
    </div>

    <div class="inline-flex sm:hidden">
      <DropdownMenuRoot>
        <DropdownMenuTrigger as-child>
          <YlfButton
            variant="ghost"
            size="sm"
            icon-only
            :aria-label="t('theme.current', { mode: currentLabel })"
            :title="t('theme.current', { mode: currentLabel })"
          >
            <span :class="iconMap[activeMode]" aria-hidden="true" />
          </YlfButton>
        </DropdownMenuTrigger>

        <DropdownMenuPortal>
          <DropdownMenuContent
            class="app-theme-menu"
            align="end"
            :side-offset="8"
            :collision-padding="12"
          >
            <DropdownMenuRadioGroup v-model="activeMode" :aria-label="t('theme.label')">
              <DropdownMenuRadioItem
                v-for="option in themeOptions"
                :key="option.value"
                :value="option.value"
                class="app-theme-menu__item"
              >
                <span :class="iconMap[option.value]" class="app-theme-menu__icon" aria-hidden="true" />
                <span class="app-theme-menu__label">{{ option.label }}</span>
                <DropdownMenuItemIndicator class="app-theme-menu__check">
                  <span class="i-ri-check-line" aria-hidden="true" />
                </DropdownMenuItemIndicator>
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenuRoot>
    </div>
  </div>
</template>

<style scoped>
:global(.app-theme-menu) {
  z-index: calc(var(--ylf-z-toast, 120) + 10);
  box-sizing: border-box;
  min-width: 156px;
  padding: 6px;
  border: 1px solid var(--ylf-c-border);
  border-radius: var(--ylf-radius, 14px);
  background: var(--ylf-c-panel);
  box-shadow: var(--ylf-shadow-panel);
  backdrop-filter: var(--ylf-glass-blur);
  -webkit-backdrop-filter: var(--ylf-glass-blur);
  transform-origin: var(--reka-dropdown-menu-content-transform-origin);
}

:global(.app-theme-menu[data-state='open']) {
  animation: app-theme-menu-in var(--ylf-duration-enter, 240ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

:global(.app-theme-menu[data-state='closed']) {
  animation: app-theme-menu-out var(--ylf-duration-exit, 160ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

:global(.app-theme-menu__item) {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: var(--ylf-control-radius-sm, var(--ylf-radius-sm, 10px));
  color: var(--ylf-c-text);
  font-size: var(--ylf-text-sm, 0.875rem);
  font-weight: 500;
  cursor: pointer;
  user-select: none;
  outline: none;
  transition:
    background-color var(--ylf-duration-fast, 160ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1)),
    color var(--ylf-duration-fast, 160ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

:global(.app-theme-menu__item[data-highlighted]),
:global(.app-theme-menu__item[data-state='checked']) {
  background: var(--ylf-c-brand-soft);
  color: var(--ylf-c-brand);
}

:global(.app-theme-menu__icon) {
  flex: none;
  font-size: 1rem;
}

:global(.app-theme-menu__label) {
  flex: 1;
}

:global(.app-theme-menu__check) {
  flex: none;
  display: inline-flex;
  align-items: center;
  font-size: 1rem;
}

@media (pointer: coarse) {
  :global(.app-theme-menu__item) {
    min-height: var(--ylf-touch-target, 44px);
  }
}

@keyframes app-theme-menu-in {
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.96);
  }
}

@keyframes app-theme-menu-out {
  to {
    opacity: 0;
    transform: scale(0.97);
  }
}

@media (prefers-reduced-motion: reduce) {
  :global(.app-theme-menu[data-state]) {
    animation: none;
  }

  :global(.app-theme-menu__item) {
    transition: none;
  }
}
</style>
