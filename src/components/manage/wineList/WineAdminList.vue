<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import FeedbackBanner from '@/components/FeedbackBanner.vue'
import WineEditDialog from '@/components/manage/wineList/WineEditDialog.vue'
import { Button } from '@/components/ui/button'
import WineFilters from '@/components/wineList/WineFilters.vue'
import { useFeedback } from '@/composables/useFeedback'
import { exportRows } from '@/lib/wineList/exportSheet'
import {
  EMPTY_FILTER,
  filterWines,
  sortWines,
  type WineFilter,
  type WineSort,
} from '@/lib/wineList/filterWines'
import { deleteReferenceWines, fetchAllReferenceWines } from '@/services/referenceWines'
import { useReferenceWinesStore } from '@/stores/referenceWines'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineCountriesStore } from '@/stores/wineCountries'
import { useWineRegionsStore } from '@/stores/wineRegions'
import type { ReferenceWine } from '@/types/referenceWines'

const PAGE = 50

const countriesStore = useWineCountriesStore()
const regionsStore = useWineRegionsStore()
const appellationsStore = useWineAppellationsStore()
const referenceWinesStore = useReferenceWinesStore()
const { feedback, setError, clearFeedback } = useFeedback()

const wines = shallowRef<ReferenceWine[]>([])
const loading = ref(true)
const filter = ref<WineFilter>({ ...EMPTY_FILTER })
const sort = ref<WineSort>('name')
const shown = ref(PAGE)
const editRef = ref<InstanceType<typeof WineEditDialog> | null>(null)
const confirmRef = ref<InstanceType<typeof ConfirmDialog> | null>(null)

/** Marks play no part in the admin list */
const NO_MARKS = new Map()

const styles = computed(() => [...new Set(wines.value.flatMap((w) => (w.style ? [w.style] : [])))])
const highlights = computed(() => [...new Set(wines.value.flatMap((w) => w.highlights))].sort())
const found = computed(() =>
  sortWines(filterWines(wines.value, NO_MARKS, filter.value), NO_MARKS, sort.value),
)
watch([filter, sort], () => (shown.value = PAGE))

async function load() {
  try {
    const [rows] = await Promise.all([
      fetchAllReferenceWines(),
      countriesStore.loadAll(),
      regionsStore.loadAll(),
      appellationsStore.loadAll(),
    ])
    wines.value = rows
  } catch (error) {
    setError(error, 'Failed to load the wine list.')
  } finally {
    loading.value = false
  }
}

onMounted(load)

/** Public pages reload what they show next time they are opened */
async function refresh() {
  referenceWinesStore.reset()
  await load()
}

async function remove(wine: ReferenceWine) {
  const confirmed = await confirmRef.value?.confirm({
    title: 'Delete wine',
    body: `${wine.name} will be removed, along with everyone's want and tried marks for it.`,
    confirmLabel: 'Delete',
  })
  if (!confirmed) return
  clearFeedback()
  try {
    await deleteReferenceWines([wine.id])
    await refresh()
  } catch (error) {
    setError(error, 'Failed to delete the wine.')
  }
}

async function exportFile() {
  clearFeedback()
  try {
    const { default: writeXlsxFile } = await import('write-excel-file/browser')
    const rows = exportRows(wines.value, {
      countries: countriesStore.countries,
      regions: regionsStore.allRegions,
      appellations: appellationsStore.allAppellations,
    })
    await writeXlsxFile(rows).toFile('wine-list.xlsx')
  } catch (error) {
    setError(error, 'Failed to export the wine list.')
  }
}

defineExpose({ refresh })
</script>

<template>
  <section class="mt-10">
    <div class="mb-3 flex flex-wrap items-center gap-2">
      <h2 class="mr-auto text-[22px]">Wines · {{ wines.length }}</h2>
      <Button variant="outline" :disabled="!wines.length" @click="exportFile">Export to Excel</Button>
      <Button :disabled="loading" @click="editRef?.open(null)">Add wine</Button>
    </div>
    <WineFilters
      v-model:filter="filter"
      v-model:sort="sort"
      :styles="styles"
      :highlights="highlights"
      :show-status="false"
      admin
      class="mb-2"
    />
    <p class="num mb-3 text-xs text-text-3">{{ found.length }} match</p>
    <FeedbackBanner :feedback="feedback" class="mb-3" />
    <p v-if="loading" class="text-sm text-text-3" role="status">Loading…</p>

    <ul v-else class="divide-y overflow-hidden rounded-lg bg-card">
      <li v-for="wine in found.slice(0, shown)" :key="wine.id" class="flex items-center gap-2 px-3">
        <span class="min-w-0 flex-1 truncate text-sm">
          {{ [wine.producer, wine.name].filter(Boolean).join(', ') }}
        </span>
        <Button size="sm" variant="ghost" class="h-8 text-xs" @click="editRef?.open(wine)">
          Edit
        </Button>
        <Button size="sm" variant="ghost" class="h-8 text-xs" @click="remove(wine)">Delete</Button>
      </li>
    </ul>
    <Button v-if="found.length > shown" variant="outline" class="mt-3" @click="shown += PAGE">
      Show more ({{ found.length - shown }} left)
    </Button>

    <WineEditDialog ref="editRef" @saved="refresh" />
    <ConfirmDialog ref="confirmRef" />
  </section>
</template>
