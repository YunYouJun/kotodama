<script setup lang="ts">
withDefaults(defineProps<{
  id?: string
  placeholder?: string
  rows?: number
  invalid?: boolean
  disabled?: boolean
}>(), {
  rows: 4,
  invalid: false,
  disabled: false,
})

const model = defineModel<string>({ default: '' })
const textareaRef = ref<HTMLTextAreaElement | null>(null)

defineExpose({
  focus: () => textareaRef.value?.focus(),
})
</script>

<template>
  <textarea
    :id="id"
    ref="textareaRef"
    v-model="model"
    :rows="rows"
    :placeholder="placeholder"
    :disabled="disabled"
    :aria-invalid="invalid || undefined"
    class="app-textarea"
  />
</template>

<style scoped>
.app-textarea {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 96px;
  padding: 10px 14px;
  border: 1px solid var(--ylf-c-border-strong);
  border-radius: var(--ylf-control-radius, var(--ylf-radius, 14px));
  background: var(--ylf-c-surface);
  color: var(--ylf-c-text);
  font-family: var(--ylf-font-body);
  font-size: var(--ylf-control-font-size, 0.9375rem);
  line-height: 1.6;
  resize: vertical;
  box-shadow: var(--ylf-shadow-control);
  transition: border-color var(--ylf-duration-fast, 160ms) var(--ylf-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

.app-textarea::placeholder {
  color: var(--ylf-c-placeholder, var(--ylf-c-text-3));
}

.app-textarea:hover:not(:disabled, :read-only) {
  border-color: var(--ylf-c-brand);
}

.app-textarea:focus-visible {
  outline: var(--ylf-ring-width, 2px) solid var(--ylf-ring-color, var(--ylf-c-brand));
  outline-offset: 2px;
}

.app-textarea[aria-invalid='true'] {
  border-color: var(--ylf-status-danger-text);
}

.app-textarea:disabled {
  opacity: var(--ylf-disabled-opacity, 0.48);
  cursor: not-allowed;
}

@media (prefers-reduced-motion: reduce) {
  .app-textarea {
    transition: none;
  }
}
</style>
