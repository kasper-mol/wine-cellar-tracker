<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { Input } from '@/components/ui/input'
import { ALL_FILTER } from '@/lib/manageFilters'
import { NO_APPELLATION, type WineFilter, type WineSort } from '@/lib/wineList/filterWines'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineCountriesStore } from '@/stores/wineCountries'
import { useWineRegionsStore } from '@/stores/wineRegions'

const props = defineProps<{
  styles: string[]
  highlights: string[]
  showStatus: boolean
  /** Manage pages: offer hidden places and wines without an appellation */
  admin?: boolean
}>()
const filter = defineModel<WineFilter>('filter', { required: true })
const sort = defineModel<WineSort>('sort', { required: true })

const { countries } = storeToRefs(useWineCountriesStore())
const { regions, allRegions } = storeToRefs(useWineRegionsStore())
const { appellations, allAppellations } = storeToRefs(useWineAppellationsStore())

/** Choosing a wider place drops the narrower choice, which may not lie inside it */
function set<K extends keyof WineFilter>(key: K, value: WineFilter[K]) {
  const next = { ...filter.value, [key]: value }
  if (key === 'countryId') next.regionId = next.appellationId = ALL_FILTER
  if (key === 'regionId') next.appellationId = ALL_FILTER
  filter.value = next
}
const value = (event: Event) => (event.target as HTMLSelectElement).value

const regionOptions = computed(() =>
  (props.admin ? allRegions.value : regions.value).filter(
    (r) => filter.value.countryId === ALL_FILTER || r.country_id === filter.value.countryId,
  ),
)
const appellationOptions = computed(() => {
  const ids = new Set(regionOptions.value.map((r) => r.id))
  return (props.admin ? allAppellations.value : appellations.value).filter((a) =>
    filter.value.regionId === ALL_FILTER
      ? filter.value.countryId === ALL_FILTER || ids.has(a.region_id ?? '')
      : a.region_id === filter.value.regionId,
  )
})

const selects = computed(() => [
  {
    key: 'countryId' as const,
    label: 'Country',
    options: [['all', 'All countries'], ...countries.value.map((c) => [c.id, c.name])],
  },
  {
    key: 'regionId' as const,
    label: 'Region',
    options: [['all', 'All regions'], ...regionOptions.value.map((r) => [r.id, r.name])],
  },
  {
    key: 'appellationId' as const,
    label: 'Appellation',
    options: [
      ['all', 'All appellations'],
      ...(props.admin ? [[NO_APPELLATION, 'No appellation']] : []),
      ...appellationOptions.value.map((a) => [a.id, a.name]),
    ],
  },
  {
    key: 'style' as const,
    label: 'Type',
    options: [
      ['all', 'Any type'],
      ...props.styles.map((s) => [s, s.charAt(0).toUpperCase() + s.slice(1)]),
    ],
  },
  {
    key: 'highlight' as const,
    label: 'Highlight',
    options: [['all', 'Any highlight'], ...props.highlights.map((h) => [h, h])],
  },
  {
    key: 'priceBand' as const,
    label: 'Price',
    options: [
      ['all', 'Any price'],
      ['under50', 'Under €50'],
      ['50to150', '€50–150'],
      ['150to300', '€150–300'],
      ['over300', '€300 and up'],
      ['none', 'No price'],
    ],
  },
  ...(props.showStatus
    ? [
        {
          key: 'status' as const,
          label: 'My marks',
          options: [
            ['all', 'All wines'],
            ['want', 'Want to try'],
            ['tried', 'Tried'],
          ],
        },
      ]
    : []),
])

const selectClass = 'h-9 w-full min-w-0 rounded-md border bg-background px-2 text-sm'
</script>

<template>
  <div class="space-y-2">
    <Input
      :model-value="filter.search"
      type="search"
      placeholder="Search producer or wine"
      aria-label="Search producer or wine"
      @update:model-value="set('search', String($event))"
    />
    <div class="grid grid-cols-4 gap-2 max-md:grid-cols-2">
      <select
        v-for="select in selects"
        :key="select.key"
        :class="selectClass"
        :aria-label="select.label"
        :value="filter[select.key]"
        @change="set(select.key, value($event) as never)"
      >
        <option v-for="[id, name] in select.options" :key="id" :value="id">{{ name }}</option>
      </select>
      <select v-model="sort" :class="selectClass" aria-label="Sort by">
        <option value="name">Sort: name</option>
        <option value="priceAsc">Sort: cheapest</option>
        <option value="priceDesc">Sort: most expensive</option>
        <option v-if="!admin" value="added">Sort: recently added</option>
      </select>
    </div>
  </div>
</template>
