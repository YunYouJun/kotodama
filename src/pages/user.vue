<script lang="ts" setup>
import YlfCard from '@yunlefun/vue/components/YlfCard.vue'
import YlfTabs from '@yunlefun/vue/components/YlfTabs.vue'

const { t } = useI18n()
const activeName = ref('profile')

const tabItems = computed(() => [
  {
    label: t('title.profile'),
    value: 'profile',
  },
  {
    label: t('title.password'),
    value: 'password',
  },
])
</script>

<template>
  <div data-ylf-profile="admin" class="mx-auto max-w-lg w-full px-4 py-8 text-left sm:py-12">
    <YlfCard :hoverable="false" class="space-y-4">
      <div class="space-y-1">
        <h1 class="text-xl text-fg font-bold font-heading">
          {{ t('title.profile') }}
        </h1>
        <p class="text-sm text-fg-muted">
          {{ t('user.subtitle') }}
        </p>
      </div>

      <YlfTabs v-model="activeName" :items="tabItems">
        <template #profile>
          <UpdateProfile />
        </template>
        <template #password>
          <UpdatePassword />
        </template>
      </YlfTabs>
    </YlfCard>
  </div>
</template>
