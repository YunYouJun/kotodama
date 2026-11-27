<script setup lang="ts">
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfTooltip from '@yunlefun/vue/components/YlfTooltip.vue'
</script>

<template>
  <YlfTooltip content="GitHub OAuth (Todo)">
    <YlfButton
      variant="secondary"
      size="sm"
      icon-only
      disabled
      aria-label="GitHub (Todo)"
    >
      <span class="i-ri-github-line" />
    </YlfButton>
  </YlfTooltip>
</template>
