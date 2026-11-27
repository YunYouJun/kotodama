<script setup lang="ts">
const props = withDefaults(defineProps<{
  id?: string
  label?: string
  error?: string
  hint?: string
  required?: boolean
}>(), {
  required: false,
})

const messageId = computed(() => {
  if (!props.id)
    return undefined
  if (props.error)
    return `${props.id}-error`
  if (props.hint)
    return `${props.id}-hint`
  return undefined
})
</script>

<template>
  <div class="flex flex-col gap-1.5 text-left">
    <label
      v-if="label"
      :for="id"
      class="text-sm text-fg font-medium"
    >
      {{ label }}
      <span v-if="required" class="ml-0.5 text-danger" aria-hidden="true">*</span>
    </label>
    <slot :described-by="messageId" :required="required" />
    <p
      v-if="error"
      :id="messageId"
      class="text-xs text-danger"
      role="alert"
    >
      {{ error }}
    </p>
    <p
      v-else-if="hint"
      :id="messageId"
      class="text-xs text-fg-subtle"
    >
      {{ hint }}
    </p>
  </div>
</template>
