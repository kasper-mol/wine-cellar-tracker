<script setup lang="ts">
import { cn } from '@/lib/utils'

defineOptions({
  name: 'UiInput',
})

defineProps<{
  modelValue?: string | number | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

function onInput(event: Event) {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.value)
}
</script>

<template>
  <input
    v-bind="$attrs"
    :value="modelValue ?? ''"
    :class="
      cn(
        'h-10 w-full rounded-md border border-input bg-card px-3 text-[15px] text-foreground caret-primary transition-colors placeholder:text-text-3 hover:border-border-strong focus-visible:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-claret-100 aria-[invalid=true]:border-destructive disabled:cursor-not-allowed disabled:opacity-45',
        $attrs.class as string,
      )
    "
    @input="onInput"
  />
</template>
