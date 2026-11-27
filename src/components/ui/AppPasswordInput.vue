<script setup lang="ts">
import YlfInput from '@yunlefun/vue/components/YlfInput.vue'

withDefaults(defineProps<{
  id?: string
  name?: string
  placeholder?: string
  autocomplete?: string
  size?: 'sm' | 'md'
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  ariaDescribedby?: string
}>(), {
  size: 'md',
  invalid: false,
  disabled: false,
  required: false,
})

const model = defineModel<string>({ default: '' })
const { t } = useI18n()
const visible = ref(false)
</script>

<template>
  <div class="relative flex items-center">
    <YlfInput
      :id="id"
      v-model="model"
      :name="name"
      :type="visible ? 'text' : 'password'"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :size="size"
      :invalid="invalid"
      :disabled="disabled"
      :required="required || undefined"
      :aria-describedby="ariaDescribedby"
      class="!pr-10"
    />
    <button
      type="button"
      class="absolute right-2 h-8 w-8 inline-flex items-center justify-center rounded-ylf-xs border-none bg-transparent text-fg-subtle transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-brand"
      :aria-label="visible ? t('button.hide_password') : t('button.show_password')"
      :disabled="disabled"
      @click="visible = !visible"
    >
      <div :class="visible ? 'i-ri-eye-off-line' : 'i-ri-eye-line'" class="text-base" />
    </button>
  </div>
</template>
