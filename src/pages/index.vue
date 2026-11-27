<script setup lang="ts">
import YlfBadge from '@yunlefun/vue/components/YlfBadge.vue'
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfCard from '@yunlefun/vue/components/YlfCard.vue'
import { useUserStore } from '~/stores/user'

const uStore = useUserStore()
const { t } = useI18n()

const features = computed(() => [
  {
    icon: 'i-ri-cloud-line',
    title: t('home.feature_static_title'),
    desc: t('home.feature_static_desc'),
  },
  {
    icon: 'i-ri-chat-settings-line',
    title: t('home.feature_manage_title'),
    desc: t('home.feature_manage_desc'),
  },
  {
    icon: 'i-ri-palette-line',
    title: t('home.feature_theme_title'),
    desc: t('home.feature_theme_desc'),
  },
])
</script>

<template>
  <div>
    <section class="ylf-pattern-sky border-b border-border/80">
      <div class="ylf-pattern-grid px-4 py-16 sm:px-6 sm:py-24">
        <div class="mx-auto max-w-3xl text-center space-y-6">
          <div class="flex justify-center">
            <YlfBadge variant="brand">
              <span class="i-ri-sparkling-line" />
              {{ t('home.badge') }}
            </YlfBadge>
          </div>

          <div class="mx-auto h-16 w-16 flex items-center justify-center border border-border rounded-ylf-lg bg-surface text-brand shadow-soft">
            <span class="i-ri-discuss-line text-3xl" />
          </div>

          <h1 class="text-4xl text-fg font-bold tracking-tight font-display sm:text-5xl">
            {{ t('home.hero_title') }}
          </h1>

          <p class="mx-auto max-w-xl text-base text-fg-muted leading-relaxed sm:text-lg">
            {{ t('home.hero_subtitle') }}
          </p>

          <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
            <RouterLink
              v-slot="{ href, navigate }"
              custom
              :to="uStore.token ? '/dashboard' : '/login'"
            >
              <YlfButton tag="a" :href="href" variant="hero" size="lg" @click="navigate">
                <template #icon>
                  <span :class="uStore.token ? 'i-ri-dashboard-line' : 'i-mdi-login'" />
                </template>
                {{ uStore.token ? t('dashboard.title') : t('button.login') }}
              </YlfButton>
            </RouterLink>

            <RouterLink
              v-slot="{ href, navigate }"
              custom
              to="/about"
            >
              <YlfButton tag="a" :href="href" variant="secondary" size="lg" @click="navigate">
                {{ t('home.learn_more') }}
              </YlfButton>
            </RouterLink>
          </div>

          <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-2 text-xs text-fg-subtle">
            <span>{{ t('home.waline_compat') }}</span>
            <span>·</span>
            <a
              class="text-brand hover:underline"
              href="https://github.com/walinejs/waline"
              target="_blank"
              rel="noreferrer"
            >Waline</a>
            <span>·</span>
            <a
              class="text-brand hover:underline"
              href="https://github.com/walinejs/waline/issues/552"
              target="_blank"
              rel="noreferrer"
            >Waline #552</a>
          </div>
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-[var(--ylf-layout-page,1200px)] px-4 py-12 sm:px-6">
      <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
        <YlfCard
          v-for="item in features"
          :key="item.title"
          :hoverable="false"
          class="text-left space-y-3"
        >
          <div class="h-10 w-10 flex items-center justify-center rounded-ylf-sm bg-brand-soft text-brand">
            <span :class="item.icon" class="text-xl" />
          </div>
          <h2 class="text-lg text-fg font-semibold font-heading">
            {{ item.title }}
          </h2>
          <p class="text-sm text-fg-muted leading-relaxed">
            {{ item.desc }}
          </p>
        </YlfCard>
      </div>
    </section>
  </div>
</template>
