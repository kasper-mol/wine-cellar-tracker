<script setup lang="ts">
import { Image } from 'lucide-vue-next'

withDefaults(
  defineProps<{
    src?: string | null
    alt: string
    placeholder: string
    aspect?: string
    caption?: string
  }>(),
  { aspect: '4 / 3' },
)
</script>

<template>
  <figure>
    <div
      class="overflow-hidden rounded-md bg-sunken shadow-sm"
      :style="{ aspectRatio: aspect }"
    >
      <img v-if="src" :src="src" :alt="alt" class="h-full w-full object-cover" />
      <div
        v-else
        class="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center text-[13px] text-stone-500"
      >
        <Image class="size-[22px]" :stroke-width="1.75" />
        {{ placeholder }}
      </div>
    </div>
    <figcaption v-if="caption" class="mt-2 text-[13px] text-text-3">{{ caption }}</figcaption>
  </figure>
</template>
