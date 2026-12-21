<script setup lang="ts">
withDefaults(
  defineProps<{
    /** Shown above the title as a small context line. */
    kicker?: string
    title: string
    lede?: string | null
    /** Display size in px: 56 (lg, the default) or 40 (md). */
    titleSize?: number
    /** Measure of the lede, in characters. */
    ledeWidth?: number
  }>(),
  { titleSize: 56, ledeWidth: 60 },
)
</script>

<template>
  <header>
    <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div class="min-w-0">
        <p v-if="kicker" class="mb-2 text-[13px] font-medium text-text-3">{{ kicker }}</p>
        <h1
          class="leading-[1.04] tracking-[-0.02em]"
          :style="{ fontSize: `${titleSize}px` }"
        >
          {{ title }}
        </h1>
        <p v-if="lede" class="mt-3 text-[17px] leading-normal text-text-2" :style="{ maxWidth: `${ledeWidth}ch` }">
          {{ lede }}
        </p>
      </div>
      <div v-if="$slots.controls" class="flex flex-wrap items-center gap-2">
        <slot name="controls" />
      </div>
    </div>
    <slot />
  </header>
</template>
