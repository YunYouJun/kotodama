<script setup lang="ts">
import YlfBadge from '@yunlefun/vue/components/YlfBadge.vue'
import pkg from '~/../package.json'
</script>

<template>
  <footer class="mt-auto border-t border-border/80 bg-surface/60 py-6 text-center text-sm text-fg-muted">
    <div class="mx-auto max-w-[var(--ylf-layout-page,1200px)] flex flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
      <div class="flex flex-wrap items-center justify-center gap-2">
        <a
          class="text-fg font-medium hover:text-brand"
          :href="pkg.repository.url"
          target="_blank"
          rel="noreferrer"
        >Kotodama</a>
        <span aria-hidden="true" class="text-fg-subtle">·</span>
        <a
          class="inline-flex items-center gap-1 text-fg-muted hover:text-brand"
          href="https://sponsors.yunyoujun.cn"
          target="_blank"
          rel="noreferrer"
        >
          <span aria-hidden="true">☁️</span>
          <span>@YunYouJun</span>
        </a>
      </div>

      <YlfBadge variant="neutral">
        v{{ pkg.version }}
      </YlfBadge>
    </div>
  </footer>
</template>
