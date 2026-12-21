<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <th
    :class="
      cn(
        'border-b border-border px-3 py-2 text-left align-middle whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.06em] text-text-3',
        props.class,
      )
    "
  >
    <slot />
  </th>
</template>
