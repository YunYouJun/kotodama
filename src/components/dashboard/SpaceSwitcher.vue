<script setup lang="ts">
import type { ManagedSpaceSummary } from '~/providers'
import YlfInput from '@yunlefun/vue/components/YlfInput.vue'
import {
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
} from 'reka-ui'
import { useCommentStore } from '~/stores/comment'

const { t } = useI18n()
const commentStore = useCommentStore()

const open = ref(false)
const keyword = ref('')

const KIND_ORDER: ManagedSpaceSummary['kind'][] = ['app', 'blog', 'site', 'cms']

const kindIconMap: Record<ManagedSpaceSummary['kind'], string> = {
  app: 'i-ri-apps-2-line',
  blog: 'i-ri-article-line',
  site: 'i-ri-global-line',
  cms: 'i-ri-layout-masonry-line',
}

const activeSpace = computed(() =>
  commentStore.selectedSpaceKey
    ? commentStore.spaces.find(space => space.spaceKey === commentStore.selectedSpaceKey)
    : undefined,
)

const totalWaitingCount = computed(() =>
  commentStore.spaces.reduce((sum, space) => sum + (space.waitingCount || 0), 0),
)

const totalReportedCount = computed(() =>
  commentStore.spaces.reduce((sum, space) => sum + (space.reportedCount || 0), 0),
)

const activePendingCount = computed(() => {
  if (activeSpace.value)
    return (activeSpace.value.waitingCount || 0) + (activeSpace.value.reportedCount || 0)
  return totalWaitingCount.value + totalReportedCount.value
})

const triggerIcon = computed(() =>
  activeSpace.value ? kindIconMap[activeSpace.value.kind] : 'i-ri-apps-2-line',
)

const triggerLabel = computed(() => {
  if (!commentStore.selectedSpaceKey)
    return t('dashboard.all_spaces')
  return activeSpace.value?.name || commentStore.selectedSpaceKey
})

const showSearch = computed(() => commentStore.spaces.length > 5)

const filteredSpaces = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q)
    return commentStore.spaces
  return commentStore.spaces.filter(space =>
    space.name.toLowerCase().includes(q)
    || space.spaceKey.toLowerCase().includes(q),
  )
})

const groupedSpaces = computed(() =>
  KIND_ORDER
    .map(kind => ({
      kind,
      label: t(`dashboard.space_kind_${kind}`),
      items: filteredSpaces.value.filter(space => space.kind === kind),
    }))
    .filter(group => group.items.length > 0),
)

watch(open, (isOpen) => {
  if (!isOpen)
    keyword.value = ''
})

function selectSpace(spaceKey: string) {
  commentStore.selectedSpaceKey = spaceKey
  open.value = false
}
</script>

<template>
  <PopoverRoot v-model:open="open">
    <PopoverTrigger as-child>
      <button
        type="button"
        class="space-switcher-trigger"
        :aria-label="t('dashboard.switch_space')"
        :aria-expanded="open"
      >
        <span class="space-switcher-trigger__icon" aria-hidden="true">
          <span :class="triggerIcon" />
        </span>
        <span class="space-switcher-trigger__label">{{ triggerLabel }}</span>
        <span
          v-if="activePendingCount > 0"
          class="space-switcher-pill tabular-nums"
          :class="(activeSpace ? activeSpace.reportedCount : totalReportedCount) > 0 ? 'is-danger' : 'is-warning'"
        >
          {{ activePendingCount }}
        </span>
        <span class="i-ri-expand-up-down-line space-switcher-trigger__chevron" aria-hidden="true" />
      </button>
    </PopoverTrigger>

    <PopoverPortal>
      <PopoverContent
        class="space-switcher-panel"
        align="start"
        :side-offset="8"
        :collision-padding="12"
      >
        <div v-if="showSearch" class="space-switcher-search">
          <div class="relative flex items-center">
            <span class="i-ri-search-line pointer-events-none absolute left-2.5 text-xs text-fg-subtle" />
            <YlfInput
              v-model="keyword"
              size="sm"
              :aria-label="t('dashboard.search_spaces')"
              :placeholder="t('dashboard.search_spaces')"
              class="!pl-8"
            />
          </div>
        </div>

        <div class="space-switcher-list">
          <button
            type="button"
            class="space-switcher-option"
            :class="{ 'is-active': !commentStore.selectedSpaceKey }"
            @click="selectSpace('')"
          >
            <span class="space-switcher-option__icon" aria-hidden="true">
              <span class="i-ri-apps-2-line" />
            </span>
            <span class="space-switcher-option__body">
              <span class="space-switcher-option__name">{{ t('dashboard.all_spaces') }}</span>
              <span class="space-switcher-option__meta">
                {{ t('dashboard.all_spaces_desc', { count: commentStore.spaces.length }) }}
              </span>
            </span>
            <span class="space-switcher-option__badges">
              <span v-if="totalWaitingCount > 0" class="space-switcher-pill is-warning tabular-nums">
                {{ t('dashboard.waiting_short', { count: totalWaitingCount }) }}
              </span>
              <span v-if="totalReportedCount > 0" class="space-switcher-pill is-danger tabular-nums">
                {{ t('dashboard.reported_count', { count: totalReportedCount }) }}
              </span>
              <span
                v-if="!commentStore.selectedSpaceKey"
                class="i-ri-check-line space-switcher-option__check"
                aria-hidden="true"
              />
            </span>
          </button>

          <div class="space-switcher-divider" />

          <div v-if="commentStore.spaces.length === 0" class="space-switcher-empty">
            {{ t('dashboard.no_spaces') }}
          </div>

          <div v-else-if="groupedSpaces.length === 0" class="space-switcher-empty">
            {{ t('placeholder.empty') }}
          </div>

          <template v-for="(group, groupIdx) in groupedSpaces" :key="group.kind">
            <div v-if="groupIdx > 0" class="space-switcher-divider" />
            <div class="space-switcher-group-label">
              {{ group.label }}
            </div>
            <button
              v-for="space in group.items"
              :key="space.id"
              type="button"
              class="space-switcher-option"
              :class="{ 'is-active': commentStore.selectedSpaceKey === space.spaceKey }"
              @click="selectSpace(space.spaceKey)"
            >
              <span class="space-switcher-option__icon" aria-hidden="true">
                <span :class="kindIconMap[space.kind]" />
              </span>
              <span class="space-switcher-option__body">
                <span class="space-switcher-option__name-row">
                  <span class="space-switcher-option__name">{{ space.name }}</span>
                  <span v-if="space.role === 'viewer'" class="space-switcher-readonly">
                    {{ t('dashboard.role_viewer') }}
                  </span>
                </span>
                <span class="space-switcher-option__meta font-mono">{{ space.spaceKey }}</span>
              </span>
              <span class="space-switcher-option__badges">
                <span v-if="space.waitingCount > 0" class="space-switcher-pill is-warning tabular-nums">
                  {{ t('dashboard.waiting_short', { count: space.waitingCount }) }}
                </span>
                <span v-if="space.reportedCount > 0" class="space-switcher-pill is-danger tabular-nums">
                  {{ t('dashboard.reported_count', { count: space.reportedCount }) }}
                </span>
                <span
                  v-if="commentStore.selectedSpaceKey === space.spaceKey"
                  class="i-ri-check-line space-switcher-option__check"
                  aria-hidden="true"
                />
              </span>
            </button>
          </template>
        </div>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

<style scoped>
.space-switcher-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  min-height: 36px;
  padding: 0 10px 0 8px;
  border: 1px solid var(--ylf-c-border);
  border-radius: var(--ylf-control-radius-sm, var(--ylf-radius-sm, 10px));
  background: var(--ylf-c-surface);
  color: var(--ylf-c-text);
  font-size: var(--ylf-text-sm, 0.875rem);
  font-weight: 500;
  cursor: pointer;
  box-shadow: var(--ylf-shadow-control);
  transition:
    background-color var(--ylf-duration-fast, 160ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1)),
    border-color var(--ylf-duration-fast, 160ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

.space-switcher-trigger:hover,
.space-switcher-trigger[aria-expanded='true'] {
  background: var(--ylf-c-surface-raised, var(--ylf-c-bg-soft));
  border-color: color-mix(in srgb, var(--ylf-c-brand) 42%, var(--ylf-c-border));
}

.space-switcher-trigger:focus-visible {
  outline: 2px solid var(--ylf-c-brand);
  outline-offset: 2px;
}

.space-switcher-trigger__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--ylf-c-brand-soft);
  color: var(--ylf-c-brand);
  font-size: 0.9rem;
}

.space-switcher-trigger__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.space-switcher-trigger__chevron {
  flex: none;
  color: var(--ylf-c-text-subtle, var(--ylf-c-text-muted));
  font-size: 0.95rem;
}

:global(.space-switcher-panel) {
  z-index: calc(var(--ylf-z-toast, 120) + 10);
  box-sizing: border-box;
  width: min(20rem, calc(100vw - 24px));
  max-height: 24rem;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--ylf-c-border);
  border-radius: var(--ylf-radius, 14px);
  background: var(--ylf-c-panel);
  box-shadow: var(--ylf-shadow-panel);
  backdrop-filter: var(--ylf-glass-blur);
  -webkit-backdrop-filter: var(--ylf-glass-blur);
  transform-origin: var(--reka-popover-content-transform-origin);
}

:global(.space-switcher-panel[data-state='open']) {
  animation: space-switcher-in var(--ylf-duration-enter, 200ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

:global(.space-switcher-panel[data-state='closed']) {
  animation: space-switcher-out var(--ylf-duration-exit, 140ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

:global(.space-switcher-search) {
  padding: 8px 8px 4px;
  border-bottom: 1px solid var(--ylf-c-border);
}

:global(.space-switcher-list) {
  padding: 6px;
  overflow-y: auto;
}

:global(.space-switcher-divider) {
  height: 1px;
  margin: 5px 4px;
  background: var(--ylf-c-border);
}

:global(.space-switcher-group-label) {
  padding: 4px 8px 3px;
  color: var(--ylf-c-text-subtle, var(--ylf-c-text-muted));
  font-size: 11px;
  font-weight: 600;
}

:global(.space-switcher-option) {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 8px;
  border: 0;
  border-radius: var(--ylf-control-radius-sm, var(--ylf-radius-sm, 10px));
  background: transparent;
  color: var(--ylf-c-text);
  text-align: left;
  cursor: pointer;
  transition: background-color var(--ylf-duration-fast, 160ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

:global(.space-switcher-option:hover) {
  background: var(--ylf-c-bg-soft);
}

:global(.space-switcher-option.is-active) {
  background: var(--ylf-c-brand-soft);
}

:global(.space-switcher-option:focus-visible) {
  outline: 2px solid var(--ylf-c-brand);
  outline-offset: -2px;
}

:global(.space-switcher-option__icon) {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--ylf-c-border);
  border-radius: 7px;
  background: var(--ylf-c-surface);
  color: var(--ylf-c-text-muted);
  font-size: 0.95rem;
}

:global(.space-switcher-option.is-active .space-switcher-option__icon) {
  border-color: color-mix(in srgb, var(--ylf-c-brand) 30%, var(--ylf-c-border));
  color: var(--ylf-c-brand);
}

:global(.space-switcher-option__body) {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
}

:global(.space-switcher-option__name-row) {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

:global(.space-switcher-option__name) {
  overflow: hidden;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:global(.space-switcher-option__meta) {
  overflow: hidden;
  color: var(--ylf-c-text-muted);
  font-size: 11px;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:global(.space-switcher-readonly) {
  flex: none;
  padding: 1px 5px;
  border-radius: 999px;
  background: var(--ylf-c-bg-soft);
  color: var(--ylf-c-text-muted);
  font-size: 10px;
  font-weight: 500;
}

:global(.space-switcher-option__badges) {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 4px;
}

:global(.space-switcher-pill) {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
}

:global(.space-switcher-pill.is-warning) {
  background: var(--ylf-c-warning-soft);
  color: var(--ylf-c-warning);
}

:global(.space-switcher-pill.is-danger) {
  background: var(--ylf-c-danger-soft);
  color: var(--ylf-c-danger);
}

:global(.space-switcher-option__check) {
  flex: none;
  color: var(--ylf-c-brand);
  font-size: 1rem;
}

:global(.space-switcher-empty) {
  padding: 16px 12px;
  color: var(--ylf-c-text-muted);
  font-size: 12px;
  text-align: center;
}

@media (pointer: coarse) {
  .space-switcher-trigger,
  :global(.space-switcher-option) {
    min-height: var(--ylf-touch-target, 44px);
  }
}

@keyframes space-switcher-in {
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.96);
  }
}

@keyframes space-switcher-out {
  to {
    opacity: 0;
    transform: scale(0.97);
  }
}

@media (prefers-reduced-motion: reduce) {
  :global(.space-switcher-panel[data-state]) {
    animation: none;
  }

  .space-switcher-trigger,
  :global(.space-switcher-option) {
    transition: none;
  }
}
</style>
