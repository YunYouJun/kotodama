<script setup lang="ts">
useHead({
  title: 'Kotodama 言灵',
  meta: [
    { name: 'description', content: '一个优雅的纯静态评论管理后台' },
  ],
})
</script>

<template>
  <RouterView />
  <ClientOnly>
    <AppToaster />
  </ClientOnly>
</template>
