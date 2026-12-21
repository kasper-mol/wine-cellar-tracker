<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { Button } from '@/components/ui/button'
import { useReferenceWinesStore } from '@/stores/referenceWines'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineRegionsStore } from '@/stores/wineRegions'
import type { ReferenceWine, ReferenceWineSummary } from '@/types/referenceWines'

const props = defineProps<{ wine: ReferenceWineSummary; showPlace?: boolean }>()
const emit = defineEmits<{ tried: [] }>()

const store = useReferenceWinesStore()
const { appellations } = storeToRefs(useWineAppellationsStore())
const { regions } = storeToRefs(useWineRegionsStore())

const open = ref(false)
const details = ref<ReferenceWine | null>(null)
const error = ref('')

const mark = computed(() => store.marks.get(props.wine.id))
const title = computed(() =>
  [props.wine.producer, props.wine.name].filter(Boolean).join(', '),
)

/** A link only to a place that is switched on; otherwise the text from the spreadsheet */
const place = computed(() => {
  const { appellation_id, region_id, source_appellation, source_region } = props.wine
  const appellation = appellations.value.find((a) => a.id === appellation_id)
  if (appellation) return { label: appellation.name, to: `/appellation/${appellation.id}` }
  if (source_appellation) return { label: source_appellation, to: null }
  const region = regions.value.find((r) => r.id === region_id)
  if (region) return { label: region.name, to: `/region/${region.id}` }
  return source_region ? { label: source_region, to: null } : null
})

const money = (value: number) =>
  new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: value % 1 ? 2 : 0,
  }).format(value)

async function toggleDetails() {
  open.value = !open.value
  if (!open.value || details.value) return
  error.value = ''
  try {
    details.value = await store.fetchDetails(props.wine.id)
  } catch {
    error.value = 'Failed to load this wine.'
  }
}

async function run(action: () => Promise<void>) {
  error.value = ''
  try {
    await action()
  } catch {
    error.value = 'Failed to save.'
  }
}
</script>

<template>
  <li class="px-3 py-1.5">
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="min-w-0 flex-1 text-left"
        :aria-expanded="open"
        @click="toggleDetails"
      >
        <span class="block text-sm font-medium leading-snug" :class="!open && 'truncate'">
          {{ title }}
        </span>
      </button>
      <span v-if="wine.price !== null" class="num shrink-0 text-xs text-text-2">
        {{ money(wine.price) }}
      </span>
      <Button
        v-if="mark?.status === 'tried'"
        size="sm"
        variant="ghost"
        class="h-7 w-[72px] shrink-0 px-2 text-xs"
        @click="emit('tried')"
      >
        Tried{{ mark.rating ? ` · ${mark.rating}` : '' }}
      </Button>
      <Button
        v-else
        size="sm"
        :variant="mark ? 'default' : 'ghost'"
        class="h-7 w-[72px] shrink-0 px-2 text-xs"
        :aria-pressed="!!mark"
        @click="run(() => store.toggleWant(wine.id))"
      >
        {{ mark ? 'Wanted' : '+ Want' }}
      </Button>
    </div>

    <p v-if="(showPlace && place) || wine.highlights.length" class="truncate text-xs text-text-3">
      <template v-if="showPlace && place">
        <RouterLink v-if="place.to" :to="place.to" class="underline">{{ place.label }}</RouterLink>
        <template v-else>{{ place.label }}</template>
        <template v-if="wine.highlights.length"> · </template>
      </template>
      <span class="text-highlight">{{ wine.highlights.join(' · ') }}</span>
    </p>
    <p v-if="error" class="text-xs text-destructive" role="alert">{{ error }}</p>

    <div v-if="open" class="mt-2 space-y-2 border-t pb-1 pt-2 text-[13px]">
      <p v-if="wine.why_notable">{{ wine.why_notable }}</p>
      <p v-if="!details && !error" class="text-text-3">Loading…</p>
      <template v-if="details">
        <p v-if="details.varietal || details.style_detail" class="text-text-3">
          {{ [details.style_detail, details.varietal].filter(Boolean).join(' · ') }}
        </p>
        <p v-if="details.why_producer">{{ details.why_producer }}</p>
        <p v-if="details.vintage_notes" class="text-text-2">{{ details.vintage_notes }}</p>
        <p v-if="details.buy_url || details.price_checked" class="text-text-3">
          <a
            v-if="details.buy_url"
            :href="details.buy_url"
            target="_blank"
            rel="noopener noreferrer"
            class="underline"
          >
            {{ details.shop_name || 'Shop' }}</a
          >
          <span v-if="details.buy_vintage"> · vintage {{ details.buy_vintage }}</span>
          <span v-if="details.price_checked"> · price checked {{ details.price_checked }}</span>
        </p>
      </template>
      <p v-if="mark?.notes"><strong>Your notes:</strong> {{ mark.notes }}</p>
      <div class="flex gap-2">
        <Button size="sm" variant="outline" @click="emit('tried')">
          {{ mark?.status === 'tried' ? 'Edit my notes' : 'Mark as tried' }}
        </Button>
        <Button v-if="mark" size="sm" variant="ghost" @click="run(() => store.removeMark(wine.id))">
          Remove from my list
        </Button>
      </div>
    </div>
  </li>
</template>
