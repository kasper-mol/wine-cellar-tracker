<script setup lang="ts">
import { Wine } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import PhaseMark from '@/components/wines/PhaseMark.vue'
import { formatWindow } from '@/lib/cellar'
import type { CellarEntry } from '@/lib/cellar'

defineProps<{
  /** At most four, sorted by drink-by date. */
  entries: CellarEntry[]
  /** e.g. "4 labels · 11 bottles" */
  summary: string | null
  /** Year the earliest window opens, for the empty state. */
  earliestOpening: number | null
}>()

const emit = defineEmits<{ drink: [entry: CellarEntry]; showAll: [] }>()
</script>

<template>
  <section
    aria-labelledby="ready-h"
    class="flex flex-col gap-5 rounded-xl bg-claret-800 p-6 text-primary-foreground"
  >
    <div class="flex flex-wrap items-baseline gap-3">
      <h2 id="ready-h" class="text-[28px] leading-tight text-primary-foreground">
        Ready this season
      </h2>
      <span v-if="summary" class="text-[13px] text-[#fbf8f4c7]">{{ summary }}</span>
      <button
        type="button"
        class="ml-auto text-sm font-medium text-primary-foreground hover:underline"
        @click="emit('showAll')"
      >
        See all drinking windows
      </button>
    </div>

    <div
      v-if="entries.length"
      class="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-3"
    >
      <article
        v-for="entry in entries"
        :key="entry.wine.id"
        class="flex flex-col gap-2.5 rounded-lg bg-[#fbf8f4]/[0.08] p-[18px]"
      >
        <div class="flex items-center justify-between gap-2">
          <PhaseMark v-if="entry.window" :phase="entry.window.phaseNow" />
          <span class="num text-[13px] text-[#fbf8f4b3]">{{ entry.wine.quantity }} bottles</span>
        </div>
        <div class="num font-serif text-[40px] font-medium leading-none tracking-[-0.01em]">
          {{ entry.wine.vintage || 'NV' }}
        </div>
        <div>
          <h3 class="text-[20px] leading-[1.25] text-primary-foreground">
            {{ entry.wine.name }}
          </h3>
          <div v-if="entry.wine.producer" class="mt-0.5 text-[13px] text-[#fbf8f4c7]">
            {{ entry.wine.producer }}
          </div>
        </div>
        <div class="num mb-1.5 text-[13px] text-[#fbf8f4b3]">
          Window {{ formatWindow(entry.window) }}
        </div>
        <Button
          size="sm"
          class="mt-auto self-start bg-card text-claret-700 hover:bg-card/90"
          :disabled="entry.wine.quantity === 0"
          @click="emit('drink', entry)"
        >
          <Wine class="size-3.5" :stroke-width="1.75" />
          Open a bottle
        </Button>
      </article>
    </div>

    <p v-else class="rounded-lg bg-[#fbf8f4]/[0.08] p-5 text-[15px] text-primary-foreground">
      Nothing is at its peak yet.
      <template v-if="earliestOpening">Your earliest window opens in {{ earliestOpening }}.</template>
    </p>
  </section>
</template>
