<script setup lang="ts">
import { cn } from '@/lib/utils'
</script>

<template>
  <div
    v-bind="$attrs"
    :class="
      cn(
        'flex flex-col gap-2 rounded-lg bg-card p-4 text-card-foreground',
        $attrs.class as string,
      )
    "
  >
    <slot />
  </div>
</template>
