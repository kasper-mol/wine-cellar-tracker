<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { Seg, SegOption } from '@/components/ui/seg'
import TriedDialog from '@/components/wineList/TriedDialog.vue'
import WineRow from '@/components/wineList/WineRow.vue'
import { ALL_FILTER } from '@/lib/manageFilters'
import { EMPTY_FILTER, filterWines, sortWines, triedCount } from '@/lib/wineList/filterWines'
import { useAuthStore } from '@/stores/auth'
import { useReferenceWinesStore } from '@/stores/referenceWines'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineRegionsStore } from '@/stores/wineRegions'
import type { ReferenceWineSummary, WineScope } from '@/types/referenceWines'

const props = defineProps<{ scope: WineScope }>()

const FIRST = 8

const auth = useAuthStore()
const store = useReferenceWinesStore()
const { regions } = storeToRefs(useWineRegionsStore())
const { appellations } = storeToRefs(useWineAppellationsStore())

const style = ref(ALL_FILTER)
const highlight = ref(ALL_FILTER)
const placeId = ref(ALL_FILTER)
const error = ref('')
const dialog = ref<InstanceType<typeof TriedDialog> | null>(null)

const signedIn = computed(() => !auth.isLoading && auth.isLoggedIn)
const scopeKey = computed(() => Object.values(props.scope)[0] as string)

watch(
  [signedIn, scopeKey],
  async ([ready]) => {
    style.value = highlight.value = placeId.value = ALL_FILTER
    error.value = ''
    if (!ready) return
    try {
      await Promise.all([store.loadScope(props.scope), store.loadMarks()])
    } catch {
      error.value = 'Failed to load the wine list.'
    }
  },
  { immediate: true },
)

const wines = computed(() => store.winesFor(props.scope))

/** Country pages narrow by region, region pages by appellation; only places that have wines */
const placeField = computed(() =>
  'countryId' in props.scope ? 'region_id' : 'regionId' in props.scope ? 'appellation_id' : null,
)
const places = computed(() => {
  const field = placeField.value
  if (!field) return []
  const used = new Set(wines.value.map((wine) => wine[field]))
  const list = field === 'region_id' ? regions.value : appellations.value
  return list.filter((entry) => used.has(entry.id))
})

const styles = computed(() => [...new Set(wines.value.flatMap((w) => (w.style ? [w.style] : [])))])
const highlights = computed(() => [...new Set(wines.value.flatMap((w) => w.highlights))].sort())

const filtered = computed<ReferenceWineSummary[]>(() => {
  const base = filterWines(wines.value, store.marks, {
    ...EMPTY_FILTER,
    style: style.value,
    highlight: highlight.value,
    regionId: placeField.value === 'region_id' ? placeId.value : ALL_FILTER,
    appellationId: placeField.value === 'appellation_id' ? placeId.value : ALL_FILTER,
  })
  return sortWines(base, store.marks, 'name')
})

const listQuery = computed(() => {
  if ('countryId' in props.scope) return { country: props.scope.countryId }
  if ('regionId' in props.scope) return { region: props.scope.regionId }
  return { appellation: props.scope.appellationId }
})

const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

function openTried(wine: ReferenceWineSummary) {
  const name = [wine.producer, wine.name].filter(Boolean).join(', ')
  dialog.value?.open(wine.id, name, store.marks.get(wine.id) ?? {})
}
</script>

<template>
  <section v-if="signedIn && (wines.length || error)">
    <div class="mb-3 flex items-baseline justify-between gap-3">
      <h2 class="text-[26px] leading-tight">Wines worth trying</h2>
      <p v-if="wines.length" class="num text-xs text-text-3">
        {{ triedCount(wines, store.marks) }} of {{ wines.length }} tried
      </p>
    </div>
    <p v-if="error" class="text-sm text-destructive" role="alert">{{ error }}</p>

    <div class="mb-3 flex flex-wrap items-center gap-2">
      <Seg v-if="styles.length > 1" v-model="style">
        <SegOption :value="ALL_FILTER">All</SegOption>
        <SegOption v-for="item in styles" :key="item" :value="item">{{ label(item) }}</SegOption>
      </Seg>
      <select
        v-if="highlights.length"
        v-model="highlight"
        class="h-9 rounded-md border bg-background px-2 text-sm"
        aria-label="Highlight"
      >
        <option :value="ALL_FILTER">Any highlight</option>
        <option v-for="item in highlights" :key="item" :value="item">{{ item }}</option>
      </select>
      <select
        v-if="places.length > 1"
        v-model="placeId"
        class="h-9 max-w-full rounded-md border bg-background px-2 text-sm"
        :aria-label="placeField === 'region_id' ? 'Region' : 'Appellation'"
      >
        <option :value="ALL_FILTER">
          {{ placeField === 'region_id' ? 'All regions' : 'All appellations' }}
        </option>
        <option v-for="item in places" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
    </div>

    <ul v-if="filtered.length" class="divide-y overflow-hidden rounded-lg bg-card">
      <WineRow
        v-for="wine in filtered.slice(0, FIRST)"
        :key="wine.id"
        :wine="wine"
        :show-place="!!placeField"
        @tried="openTried(wine)"
      />
    </ul>
    <p v-if="wines.length && !filtered.length" class="text-sm text-text-3">
      No wines match these filters.
    </p>
    <RouterLink
      v-if="wines.length > FIRST"
      :to="{ name: 'wines-to-try', query: listQuery }"
      class="mt-3 inline-block text-sm font-medium text-primary underline"
    >
      Show all {{ wines.length }}
    </RouterLink>

    <TriedDialog ref="dialog" />
  </section>
</template>
