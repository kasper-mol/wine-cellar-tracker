<script setup lang="ts">
import { Pencil, Trash2, Wine } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import Photo from '@/components/LabelPhoto.vue'
import PhaseMark from '@/components/wines/PhaseMark.vue'
import { formatPrice, formatWindow, lineValue } from '@/lib/cellar'
import type { CellarEntry } from '@/lib/cellar'
import type { UserWine } from '@/types/wines'

defineProps<{ entries: CellarEntry[] }>()

const emit = defineEmits<{
  drink: [wine: UserWine]
  edit: [wine: UserWine]
  delete: [wine: UserWine]
}>()
</script>

<template>
  <div class="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
    <Card
      v-for="entry in entries"
      :key="entry.wine.id"
      :class="entry.wine.quantity === 0 && 'opacity-60'"
    >
      <!-- There's no image_url on user wines yet, so the placeholder always shows. -->
      <Photo
        :alt="`${entry.wine.vintage || 'NV'} ${entry.wine.name}`"
        placeholder="Label photo"
        aspect="3 / 4"
      />

      <div class="mt-1 flex items-center justify-between gap-2">
        <PhaseMark v-if="entry.window" :phase="entry.window.phaseNow" />
        <RouterLink v-else to="/manage/drinking-window" class="needs-mapping">
          Needs mapping
        </RouterLink>
        <span class="num text-[13px] text-text-3">{{ entry.wine.quantity }} btl</span>
      </div>

      <div>
        <h3 class="text-[20px] leading-[1.25]">{{ entry.wine.name }}</h3>
        <p v-if="entry.wine.producer" class="mt-0.5 text-[13px] text-text-2">
          {{ entry.wine.producer }}
        </p>
      </div>

      <p class="num text-[13px] text-text-3">
        {{ entry.wine.vintage || 'NV' }} · {{ entry.wine.appellationName || entry.wine.regionName || '—' }}
      </p>

      <div class="num mt-auto flex items-center justify-between gap-2 border-t border-border pt-3 text-[13px] text-text-3">
        <span>{{ formatWindow(entry.window) }}</span>
        <span>{{ formatPrice(lineValue(entry.wine)) }}</span>
      </div>

      <div class="-mx-1 -mb-1 flex justify-end gap-0.5">
        <Button
          variant="ghost"
          size="icon"
          title="Open a bottle"
          :disabled="entry.wine.quantity === 0"
          :aria-label="`Open a bottle of ${entry.wine.name}`"
          @click="emit('drink', entry.wine)"
        >
          <Wine class="size-[15px]" :stroke-width="1.75" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Edit"
          :aria-label="`Edit ${entry.wine.name}`"
          @click="emit('edit', entry.wine)"
        >
          <Pencil class="size-[15px]" :stroke-width="1.75" />
        </Button>
        <Button
          variant="destructive"
          size="icon"
          title="Remove"
          :aria-label="`Remove ${entry.wine.name}`"
          @click="emit('delete', entry.wine)"
        >
          <Trash2 class="size-[15px]" :stroke-width="1.75" />
        </Button>
      </div>
    </Card>
  </div>
</template>
