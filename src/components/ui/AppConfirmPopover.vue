<script setup lang="ts">
import YlfButton from '@yunlefun/vue/components/YlfButton.vue'
import YlfPopover from '@yunlefun/vue/components/YlfPopover.vue'

withDefaults(defineProps<{
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
}>(), {
  side: 'top',
})

const emit = defineEmits<{
  confirm: []
}>()

const { t } = useI18n()
const open = ref(false)

function handleConfirm() {
  open.value = false
  emit('confirm')
}
</script>

<template>
  <YlfPopover v-model:open="open" :side="side" align="end">
    <template #trigger>
      <slot name="trigger" />
    </template>

    <div class="flex flex-col gap-3 text-left">
      <div class="flex items-start gap-2">
        <div class="i-ri-error-warning-line mt-0.5 flex-none text-base text-danger" />
        <div class="space-y-1">
          <p class="text-sm text-fg font-medium">
            {{ title }}
          </p>
          <p v-if="description" class="text-xs text-fg-muted">
            {{ description }}
          </p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2">
        <YlfButton variant="secondary" size="sm" @click="open = false">
          {{ cancelText || t('button.cancel') }}
        </YlfButton>
        <YlfButton variant="danger" size="sm" @click="handleConfirm">
          {{ confirmText || t('button.confirm') }}
        </YlfButton>
      </div>
    </div>
  </YlfPopover>
</template>
