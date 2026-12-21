<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    note?: string | null
    kicker?: string
  }>(),
  { note: null, kicker: 'Administration' },
)
</script>

<template>
  <header class="mb-6">
    <div class="flex flex-wrap items-end justify-between gap-6">
      <div>
        <p class="mb-2 text-[13px] font-medium text-text-3">{{ kicker }}</p>
        <h1 class="font-serif text-[clamp(32px,8vw,40px)] font-medium leading-tight tracking-[-0.01em]">
          {{ title }}
        </h1>
      </div>
      <slot name="actions" />
    </div>
    <p v-if="note" class="mt-3 max-w-[58ch] text-sm leading-relaxed text-text-2">
      {{ note }}
    </p>
  </header>
</template>
