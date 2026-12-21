<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { Plus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { useWineCountriesStore } from '@/stores/wineCountries'
import { useWineRegionsStore } from '@/stores/wineRegions'
import { formatPrice, lineValue } from '@/lib/cellar'
import { READY_PHASES } from '@/lib/phase'
import type { CellarEntry } from '@/lib/cellar'
import type { UserWine } from '@/types/wines'

const props = defineProps<{
  wines: UserWine[]
  entries: CellarEntry[]
  /** Bottles at or past peak. */
  readyBottles: number
}>()

const emit = defineEmits<{ add: [] }>()

const wineCountriesStore = useWineCountriesStore()
const wineRegionsStore = useWineRegionsStore()
const { countries } = storeToRefs(wineCountriesStore)
// Every region the caller can read: a bottle in a switched-off region still names its country.
const { allRegions: regions } = storeToRefs(wineRegionsStore)

const bottles = computed(() => props.wines.reduce((sum, wine) => sum + wine.quantity, 0))
const labels = computed(() => new Set(props.wines.map((wine) => wine.name)).size)
const value = computed(() => props.wines.reduce((sum, wine) => sum + lineValue(wine), 0))

/** Countries represented in the cellar, joined through the region records. */
const origins = computed(() => {
  const countryById = new Map(countries.value.map((country) => [country.id, country.name]))
  const regionById = new Map(regions.value.map((region) => [region.id, region]))
  const names = new Set<string>()
  for (const wine of props.wines) {
    const region = wine.regionId ? regionById.get(wine.regionId) : null
    const name = region?.country?.name ?? (region ? countryById.get(region.country_id) : null)
    if (name) names.add(name)
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b))
})

const originsPhrase = computed(() => {
  const list = origins.value
  if (!list.length) return ''
  if (list.length === 1) return list[0]
  return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`
})

const context = computed(() => {
  const now = new Date()
  const weekday = now.toLocaleDateString('en-GB', { weekday: 'long' })
  const day = now.getDate()
  const month = now.toLocaleDateString('en-GB', { month: 'long' })
  return `Your cellar · ${weekday} ${day} ${month}`
})

const title = computed(() => {
  if (props.readyBottles > 0) {
    return `${bottles.value} bottle${bottles.value === 1 ? '' : 's'}, ${props.readyBottles} ready to drink`
  }
  return `${bottles.value} bottle${bottles.value === 1 ? '' : 's'} in your cellar`
})

/** The most urgent wine to drink: the one closest to the end of its window. */
const urgentEntry = computed(() => {
  const ready = props.entries
    .filter(
      (entry) =>
        entry.wine.quantity > 0 && entry.window && READY_PHASES.includes(entry.window.phaseNow),
    )
    .sort((a, b) => (a.window?.drinkBy ?? 0) - (b.window?.drinkBy ?? 0))
  return ready[0] ?? null
})

const lede = computed(() => {
  const base = `${labels.value} label${labels.value === 1 ? '' : 's'}${originsPhrase.value ? ` from ${originsPhrase.value}` : ''}.`
  const entry = urgentEntry.value
  if (!entry) return base
  const vintage = entry.wine.vintage ? `${entry.wine.vintage} ` : ''
  return `${base} The ${vintage}${entry.wine.name} should be opened soon.`
})

const stats = computed(() => [
  { label: 'Bottles', value: bottles.value },
  { label: 'Labels', value: labels.value },
  { label: 'Ready now', value: props.readyBottles, accent: true },
  { label: 'Cellar value', value: formatPrice(value.value) },
])
</script>

<template>
  <section class="flex flex-col gap-8">
    <div class="flex flex-wrap items-end justify-between gap-8">
      <div class="min-w-0 flex-1 basis-[520px]">
        <div class="mb-2 text-[13px] font-medium text-text-3">{{ context }}</div>
        <h1 class="text-[56px] leading-[1.04] tracking-[-0.02em] max-sm:text-[38px]">
          {{ title }}
        </h1>
        <p class="mt-3 max-w-[60ch] text-[17px] leading-normal text-text-2">{{ lede }}</p>
      </div>
      <div class="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" @click="emit('add')">
          <Plus class="size-4" :stroke-width="1.75" />
          Add wine
        </Button>
      </div>
    </div>

    <div class="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2">
      <div v-for="stat in stats" :key="stat.label" class="rounded-lg bg-card p-4">
        <span
          class="num block font-serif text-[32px] font-medium leading-none tracking-[-0.01em]"
          :class="stat.accent ? 'text-primary' : 'text-foreground'"
        >
          {{ stat.value }}
        </span>
        <span class="mt-2 block text-[13px] font-medium text-text-3">{{ stat.label }}</span>
      </div>
    </div>
  </section>
</template>
