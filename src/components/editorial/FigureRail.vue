<script setup lang="ts">
export interface Figure {
  label: string
  value: string | number
  accent?: boolean
}

withDefaults(
  defineProps<{
    figures: Figure[]
    /** horizontal — inline row, for a hero's stat strip.
     *  stacked / vertical — a tight grid of tiles, for a sidebar column. */
    orientation?: 'vertical' | 'stacked' | 'horizontal'
  }>(),
  { orientation: 'vertical' },
)
</script>

<template>
  <div v-if="orientation === 'horizontal'" class="flex flex-wrap gap-8">
    <div v-for="figure in figures" :key="figure.label">
      <span
        class="num block font-serif text-[28px] font-medium leading-none"
        :class="figure.accent ? 'text-primary' : 'text-foreground'"
      >
        {{ figure.value }}
      </span>
      <span class="mt-1.5 block text-[13px] font-medium text-text-3">{{ figure.label }}</span>
    </div>
  </div>

  <div v-else class="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2">
    <div v-for="figure in figures" :key="figure.label" class="rounded-lg bg-card p-4">
      <span
        class="num block font-serif text-[32px] font-medium leading-none tracking-[-0.01em]"
        :class="figure.accent ? 'text-primary' : 'text-foreground'"
      >
        {{ figure.value }}
      </span>
      <span class="mt-2 block text-[13px] font-medium text-text-3">{{ figure.label }}</span>
    </div>
  </div>
</template>
