<script setup lang="ts">
import type { ToastVariant } from '~/composables/toast'
import {
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastRoot,
  ToastTitle,
  ToastViewport,
} from 'reka-ui'
import { useToast } from '~/composables/toast'

const { t } = useI18n()
const { toasts, dismissToast } = useToast()

const iconMap: Record<ToastVariant, string> = {
  info: 'i-ri-information-line',
  success: 'i-ri-checkbox-circle-line',
  warning: 'i-ri-error-warning-line',
  error: 'i-ri-close-circle-line',
}

function handleOpenChange(id: number, open: boolean) {
  if (!open)
    dismissToast(id)
}
</script>

<template>
  <ToastProvider swipe-direction="right">
    <ToastRoot
      v-for="item in toasts"
      :key="item.id"
      :duration="item.duration"
      class="app-toast"
      :data-variant="item.variant"
      @update:open="open => handleOpenChange(item.id, open)"
    >
      <div class="app-toast__icon" :class="iconMap[item.variant]" aria-hidden="true" />
      <div class="app-toast__content">
        <ToastTitle v-if="item.title" class="app-toast__title">
          {{ item.title }}
        </ToastTitle>
        <ToastDescription class="app-toast__desc">
          {{ item.message }}
        </ToastDescription>
      </div>
      <ToastClose class="app-toast__close" :aria-label="t('button.close')">
        <div class="i-ri-close-line" />
      </ToastClose>
    </ToastRoot>

    <ToastViewport class="app-toast-viewport" />
  </ToastProvider>
</template>

<style>
.app-toast-viewport {
  position: fixed;
  top: calc(var(--app-header-height, 65px) + max(var(--ylf-space-3, 12px), env(safe-area-inset-top, 0px)));
  right: max(var(--ylf-space-4, 16px), env(safe-area-inset-right, 0px));
  z-index: var(--ylf-z-toast, 120);
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: min(380px, calc(100vw - 32px));
  margin: 0;
  padding: 0;
  list-style: none;
  outline: none;
}

@media (max-width: 639px) {
  .app-toast-viewport {
    top: calc(var(--app-header-height, 115px) + max(var(--ylf-space-2, 8px), env(safe-area-inset-top, 0px)));
  }
}

.app-toast {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--ylf-radius, 14px);
  border: 1px solid var(--ylf-c-border);
  background: var(--ylf-c-panel);
  color: var(--ylf-c-text);
  box-shadow: var(--ylf-shadow-panel);
  backdrop-filter: var(--ylf-glass-blur);
  -webkit-backdrop-filter: var(--ylf-glass-blur);
}

.app-toast[data-state='open'] {
  animation: app-toast-in var(--ylf-duration-enter, 240ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

.app-toast[data-state='closed'] {
  animation: app-toast-out var(--ylf-duration-exit, 160ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

.app-toast__icon {
  flex: none;
  margin-top: 2px;
  font-size: 1.125rem;
}

.app-toast[data-variant='info'] .app-toast__icon {
  color: var(--ylf-status-info-text);
}

.app-toast[data-variant='success'] .app-toast__icon {
  color: var(--ylf-status-success-text);
}

.app-toast[data-variant='warning'] .app-toast__icon {
  color: var(--ylf-status-warning-text);
}

.app-toast[data-variant='error'] .app-toast__icon {
  color: var(--ylf-status-danger-text);
}

.app-toast__content {
  flex: 1;
  min-width: 0;
}

.app-toast__title {
  margin-bottom: 2px;
  font-size: var(--ylf-text-sm, 0.875rem);
  font-weight: 600;
  color: var(--ylf-c-text);
}

.app-toast__desc {
  font-size: var(--ylf-text-sm, 0.875rem);
  line-height: 1.45;
  color: var(--ylf-c-text);
  overflow-wrap: anywhere;
}

.app-toast__close {
  flex: none;
  display: inline-grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: none;
  border-radius: var(--ylf-radius-xs, 6px);
  background: transparent;
  color: var(--ylf-c-text-3);
  cursor: pointer;
  transition:
    background var(--ylf-duration-fast, 160ms),
    color var(--ylf-duration-fast, 160ms);
}

.app-toast__close:hover {
  background: var(--ylf-c-bg-soft);
  color: var(--ylf-c-text);
}

.app-toast__close:focus-visible {
  outline: var(--ylf-ring-width, 2px) solid var(--ylf-ring-color, var(--ylf-c-brand));
  outline-offset: 2px;
}

@keyframes app-toast-in {
  from {
    opacity: 0;
    transform: translateY(-8px) scale(0.96);
  }
}

@keyframes app-toast-out {
  to {
    opacity: 0;
    transform: translateX(12px) scale(0.97);
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-toast[data-state] {
    animation: none;
  }

  .app-toast__close {
    transition: none;
  }
}
</style>
