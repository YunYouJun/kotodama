<script setup lang="ts">
import {
  PaginationEllipsis,
  PaginationList,
  PaginationListItem,
  PaginationNext,
  PaginationPrev,
  PaginationRoot,
} from 'reka-ui'

const props = withDefaults(defineProps<{
  pageCount: number
  pageSize?: number
  siblingCount?: number
}>(), {
  pageSize: 10,
  siblingCount: 1,
})

const page = defineModel<number>('page', { default: 1 })
const { t } = useI18n()
const total = computed(() => Math.max(1, props.pageCount) * Math.max(1, props.pageSize))
</script>

<template>
  <PaginationRoot
    v-if="pageCount > 1"
    v-model:page="page"
    :total="total"
    :items-per-page="Math.max(1, pageSize)"
    :sibling-count="siblingCount"
    show-edges
    class="flex items-center justify-center py-3"
  >
    <PaginationList v-slot="{ items }" class="flex flex-wrap items-center justify-center gap-1.5">
      <PaginationPrev class="app-page-btn" :aria-label="t('button.prev_page')">
        <div class="i-ri-arrow-left-s-line text-base" />
      </PaginationPrev>

      <template v-for="(item, index) in items" :key="item.type === 'page' ? `page-${item.value}` : `ellipsis-${index}`">
        <PaginationListItem
          v-if="item.type === 'page'"
          :value="item.value"
          class="app-page-btn tabular-nums"
        >
          {{ item.value }}
        </PaginationListItem>
        <PaginationEllipsis
          v-else
          :index="index"
          class="h-8 w-8 inline-flex items-center justify-center text-xs text-fg-subtle"
        >
          ...
        </PaginationEllipsis>
      </template>

      <PaginationNext class="app-page-btn" :aria-label="t('button.next_page')">
        <div class="i-ri-arrow-right-s-line text-base" />
      </PaginationNext>
    </PaginationList>
  </PaginationRoot>
</template>

<style scoped>
.app-page-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 34px;
  padding-inline: 8px;
  border: 1px solid var(--ylf-c-border);
  border-radius: var(--ylf-control-radius-sm, var(--ylf-radius-xs, 6px));
  background: var(--ylf-c-surface);
  color: var(--ylf-c-text-2);
  font-size: var(--ylf-text-sm, 0.875rem);
  font-weight: 500;
  cursor: pointer;
  transition:
    background var(--ylf-duration-fast, 160ms),
    border-color var(--ylf-duration-fast, 160ms),
    color var(--ylf-duration-fast, 160ms);
}

.app-page-btn:hover:not(:disabled, [data-selected]) {
  border-color: var(--ylf-c-brand);
  color: var(--ylf-c-brand);
}

.app-page-btn[data-selected] {
  border-color: var(--ylf-c-brand);
  background: var(--ylf-c-brand);
  color: var(--ylf-c-text-on-accent);
}

.app-page-btn:disabled {
  opacity: var(--ylf-disabled-opacity, 0.48);
  cursor: not-allowed;
}

.app-page-btn:focus-visible {
  outline: var(--ylf-ring-width, 2px) solid var(--ylf-ring-color, var(--ylf-c-brand));
  outline-offset: 2px;
}

@media (pointer: coarse) {
  .app-page-btn {
    min-width: var(--ylf-touch-target, 44px);
    min-height: var(--ylf-touch-target, 44px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-page-btn {
    transition: none;
  }
}
</style>
