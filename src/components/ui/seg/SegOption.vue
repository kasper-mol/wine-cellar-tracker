<script setup lang="ts">
import { computed, inject } from 'vue'
import { cn } from '@/lib/utils'
import { SEG_CONTEXT } from './context'

defineOptions({
  name: 'UiSegOption',
})

const props = defineProps<{
  value: string
  disabled?: boolean
}>()

const seg = inject(SEG_CONTEXT, null)
const checked = computed(() => seg?.selected.value === props.value)
</script>

<template>
  <label
    :class="
      cn(
        'relative inline-flex h-[30px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[6px] px-3 text-[13px] font-medium text-text-2 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-highlight',
        checked ? 'bg-card text-foreground shadow-sm' : 'hover:text-foreground',
        disabled && 'pointer-events-none opacity-45',
      )
    "
  >
    <input
      type="radio"
      class="pointer-events-none absolute h-0 w-0 opacity-0"
      :name="seg?.name.value"
      :value="value"
      :checked="checked"
      :disabled="disabled"
      @change="seg?.select(value)"
    />
    <slot />
  </label>
</template>
