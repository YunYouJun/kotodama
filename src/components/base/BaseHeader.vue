<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfNavigation from '@yunlefun/vue/components/YlfNavigation.vue'
import YlfNavigationLink from '@yunlefun/vue/components/YlfNavigationLink.vue'
import YlfSeparator from '@yunlefun/vue/components/YlfSeparator.vue'
import YlfTooltip from '@yunlefun/vue/components/YlfTooltip.vue'
import { useI18n } from 'vue-i18n'
import { logout } from '~/api/auth'
import { availableLocales, loadLanguageAsync } from '~/modules/i18n'
import { useUserStore } from '~/stores/user'

const uStore = useUserStore()
const router = useRouter()
const route = useRoute()

const { t, locale } = useI18n()

const headerEl = useTemplateRef<HTMLElement>('headerEl')
const currentPath = computed(() => route.path)
const isLoggedIn = computed(() => Boolean(uStore.token))
const showLoginButton = computed(() => !uStore.token && currentPath.value !== '/login')

const navItems = computed(() => {
  const primaryItem = isLoggedIn.value
    ? {
        to: '/dashboard',
        label: t('dashboard.title'),
      }
    : {
        to: '/',
        label: t('button.home'),
      }

  return [
    primaryItem,
    ...(isLoggedIn.value && uStore.provider === 'waline'
      ? [
          {
            to: '/user',
            label: t('title.profile'),
          },
        ]
      : []),
    {
      to: '/about',
      label: t('button.about'),
    },
  ]
})

function syncHeaderHeight() {
  if (typeof document === 'undefined' || !headerEl.value)
    return
  const height = Math.ceil(headerEl.value.getBoundingClientRect().height)
  document.documentElement.style.setProperty('--app-header-height', `${height}px`)
}

onMounted(syncHeaderHeight)
useResizeObserver(headerEl, syncHeaderHeight)

onBeforeUnmount(() => {
  if (typeof document !== 'undefined')
    document.documentElement.style.removeProperty('--app-header-height')
})

async function toggleLocales() {
  const locales = availableLocales
  const newLocale = locales[(locales.indexOf(locale.value) + 1) % locales.length]
  await loadLanguageAsync(newLocale)
  locale.value = newLocale
}

function exit() {
  const previousProvider = uStore.provider
  logout()
  router.push({
    path: '/login',
    query: { provider: previousProvider },
  })
}

const userLabel = computed(() => uStore.displayName || uStore.email || '')
</script>

<template>
  <header ref="headerEl" class="app-header">
    <div class="mx-auto max-w-[var(--ylf-layout-page,1200px)] flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:min-h-16 sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-0">
      <RouterLink
        :to="uStore.token ? '/dashboard' : '/'"
        class="min-w-0 inline-flex shrink-0 items-center gap-2.5 text-fg font-semibold tracking-tight transition-colors hover:text-brand"
      >
        <span class="h-9 w-9 inline-flex items-center justify-center border border-brand/15 rounded-ylf-sm bg-brand-soft text-brand shadow-control">
          <span class="i-ri-discuss-line text-lg" aria-hidden="true" />
        </span>
        <span class="text-base font-bold font-heading">Kotodama</span>
        <span class="hidden rounded-full bg-surface-inset px-2 py-0.5 text-[11px] text-fg-subtle font-medium lg:inline-flex">
          言灵
        </span>
      </RouterLink>

      <YlfSeparator orientation="vertical" class="hidden h-5 sm:block" />

      <div class="mr-auto hidden sm:block">
        <YlfNavigation
          :label="t('nav.primary')"
          class="app-header-nav"
        >
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            v-slot="{ href, navigate }"
            custom
            :to="item.to"
          >
            <YlfNavigationLink
              :href="href"
              :active="currentPath === item.to"
              @click="navigate"
            >
              <span>{{ item.label }}</span>
            </YlfNavigationLink>
          </RouterLink>
        </YlfNavigation>
      </div>

      <div class="ml-auto flex shrink-0 items-center gap-1 sm:ml-0 sm:gap-2">
        <AppThemeSwitcher />

        <YlfSeparator orientation="vertical" class="hidden h-5 sm:block" />

        <YlfTooltip :content="t('button.toggle_langs')">
          <YlfButton
            variant="ghost"
            size="sm"
            icon-only
            :aria-label="t('button.toggle_langs')"
            @click="toggleLocales()"
          >
            <span class="i-ri-translate" :class="locale === 'en' ? '' : '-rotate-y-180'" aria-hidden="true" />
          </YlfButton>
        </YlfTooltip>

        <YlfTooltip :content="t('button.github')">
          <YlfButton
            tag="a"
            href="https://github.com/YunYouJun/kotodama"
            target="_blank"
            rel="noopener noreferrer"
            variant="ghost"
            size="sm"
            icon-only
            :aria-label="t('button.github')"
          >
            <span class="i-ri-github-line" aria-hidden="true" />
          </YlfButton>
        </YlfTooltip>

        <span
          v-if="isLoggedIn && userLabel"
          class="hidden max-w-40 truncate rounded-full bg-surface-inset px-2.5 py-1 text-xs text-fg-muted font-medium md:inline-flex"
          :title="userLabel"
        >
          {{ userLabel }}
        </span>

        <YlfTooltip v-if="isLoggedIn" :content="t('button.exit')">
          <YlfButton
            variant="secondary"
            size="sm"
            icon-only
            :aria-label="t('button.exit')"
            @click="exit"
          >
            <span class="i-mdi-exit-to-app" aria-hidden="true" />
          </YlfButton>
        </YlfTooltip>

        <RouterLink
          v-else-if="showLoginButton"
          v-slot="{ href, navigate }"
          custom
          to="/login"
        >
          <YlfButton
            tag="a"
            :href="href"
            variant="primary"
            size="sm"
            class="px-4"
            @click="navigate"
          >
            {{ t('button.login') }}
          </YlfButton>
        </RouterLink>
      </div>
    </div>

    <div class="border-t border-border/60 px-4 py-1 sm:hidden">
      <YlfNavigation
        :label="t('nav.primary')"
        class="app-header-nav justify-center"
      >
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          v-slot="{ href, navigate }"
          custom
          :to="item.to"
        >
          <YlfNavigationLink
            :href="href"
            :active="currentPath === item.to"
            @click="navigate"
          >
            <span>{{ item.label }}</span>
          </YlfNavigationLink>
        </RouterLink>
      </YlfNavigation>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: var(--ylf-z-sticky, 50);
  border-bottom: 1px solid color-mix(in srgb, var(--ylf-c-border) 82%, transparent);
  background: color-mix(in srgb, var(--ylf-c-bg) 88%, transparent);
  backdrop-filter: saturate(160%) blur(14px);
  -webkit-backdrop-filter: saturate(160%) blur(14px);
}

@media (pointer: fine) and (min-width: 640px) {
  .app-header-nav :deep(.ylf-navigation-link) {
    min-width: auto;
    min-height: 36px;
    padding: 6px 12px;
  }
}
</style>
