<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <tr
    :class="
      cn('transition-colors hover:bg-stone-100 [&:last-child>td]:border-b-0', props.class)
    "
  >
    <slot />
  </tr>
</template>
