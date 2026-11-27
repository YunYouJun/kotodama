<script setup lang="ts">
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfCard from '@yunlefun/vue/components/YlfCard.vue'

const router = useRouter()
const { t } = useI18n()
</script>

<template>
  <main class="mx-auto max-w-md min-h-screen flex items-center justify-center px-4 py-12 text-center text-fg">
    <YlfCard :hoverable="false" class="w-full space-y-5">
      <div class="mx-auto h-14 w-14 flex items-center justify-center rounded-full bg-warning-soft text-warning">
        <div class="i-carbon-warning text-3xl" />
      </div>
      <div class="space-y-2">
        <h1 class="text-2xl font-semibold">
          404
        </h1>
        <p class="text-sm text-fg-muted">
          {{ t('not-found') }}
        </p>
      </div>
      <RouterView />
      <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
        <YlfButton variant="primary" size="sm" @click="router.back()">
          {{ t('button.back') }}
        </YlfButton>
        <RouterLink v-slot="{ href, navigate }" custom to="/">
          <YlfButton tag="a" :href="href" variant="secondary" size="sm" @click="navigate">
            {{ t('button.home') }}
          </YlfButton>
        </RouterLink>
      </div>
    </YlfCard>
  </main>
</template>
