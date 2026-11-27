import { ref } from 'vue'

export type ToastVariant = 'info' | 'success' | 'warning' | 'error'

export interface ToastItem {
  id: number
  title?: string
  message: string
  variant: ToastVariant
  duration: number
}

const MAX_TOASTS = 5
let nextToastId = 1

const toasts = ref<ToastItem[]>([])

function pushToast(variant: ToastVariant, message: string, options?: { title?: string, duration?: number }): number {
  const id = nextToastId++
  const item: ToastItem = {
    id,
    title: options?.title,
    message,
    variant,
    duration: options?.duration ?? (variant === 'error'
      ? 4500
      : 3000),
  }
  toasts.value = [
    ...toasts.value.slice(-(MAX_TOASTS - 1)),
    item,
  ]
  return id
}

/**
 * Dismiss a toast notification by ID.
 */
export function dismissToast(id: number): void {
  toasts.value = toasts.value.filter(item => item.id !== id)
}

export const toast = {
  info: (message: string, options?: { title?: string, duration?: number }) => pushToast('info', message, options),
  success: (message: string, options?: { title?: string, duration?: number }) => pushToast('success', message, options),
  warning: (message: string, options?: { title?: string, duration?: number }) => pushToast('warning', message, options),
  error: (message: string, options?: { title?: string, duration?: number }) => pushToast('error', message, options),
}

/**
 * Access reactive toast list and helpers.
 */
export function useToast() {
  return {
    toasts,
    toast,
    dismissToast,
  }
}
