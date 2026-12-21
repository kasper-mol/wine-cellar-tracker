<script setup lang="ts">
import { cn } from '@/lib/utils'
</script>

<template>
  <label
    v-bind="$attrs"
    :class="
      cn(
        'text-[13px] font-medium text-text-2 peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        $attrs.class as string,
      )
    "
  >
    <slot />
  </label>
</template>
