<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useLocalStorage, useMediaQuery } from '@vueuse/core'
import { ArrowDown, ArrowUp, Camera, ChevronsUpDown, Pencil, Search, Trash2, Wine } from 'lucide-vue-next'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Seg, SegOption } from '@/components/ui/seg'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import PairingTeaser from '@/components/foodPairings/PairingTeaser.vue'
import FeedbackBanner from '@/components/FeedbackBanner.vue'
import CellarLedger from '@/components/wines/CellarLedger.vue'
import DrinkBottleDialog from '@/components/wines/DrinkBottleDialog.vue'
import DrinkingWindowChart from '@/components/wines/DrinkingWindowChart.vue'
import type { TimelineRow } from '@/components/wines/DrinkingWindowChart.vue'
import InventoryPlates from '@/components/wines/InventoryPlates.vue'
import PhaseMark from '@/components/wines/PhaseMark.vue'
import ReadyThisSeason from '@/components/wines/ReadyThisSeason.vue'
import { formatPrice, formatWindow, lineValue } from '@/lib/cellar'
import type { CellarEntry } from '@/lib/cellar'
import { CONFIDENCE_TITLE, READY_PHASES } from '@/lib/phase'
import { useAuthStore } from '@/stores/auth'
import { useDrinkingWindowStore } from '@/stores/drinkingWindow'
import { useMainStore } from '@/stores/main'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineCountriesStore } from '@/stores/wineCountries'
import { useWineRegionsStore } from '@/stores/wineRegions'
import { useFeedback } from '@/composables/useFeedback'
import { useEntryVisibility } from '@/composables/useEntryVisibility'
import type { UserWine } from '@/types/wines'

const router = useRouter()
const mainStore = useMainStore()
const authStore = useAuthStore()
const wineRegionsStore = useWineRegionsStore()
const wineCountriesStore = useWineCountriesStore()
const wineAppellationsStore = useWineAppellationsStore()
const drinkingWindowStore = useDrinkingWindowStore()
const { userWines, isLoading } = storeToRefs(mainStore)
const { allRegions } = storeToRefs(wineRegionsStore)
const { isAppellationShown, isRegionShown } = useEntryVisibility()
const { countries } = storeToRefs(wineCountriesStore)
const { feedback, setSuccess, setError } = useFeedback()

const drinkRef = ref<InstanceType<typeof DrinkBottleDialog> | null>(null)
const confirmRef = ref<InstanceType<typeof ConfirmDialog> | null>(null)
const chartSection = ref<HTMLElement | null>(null)

/** The engine config has to be in hand before any window can be computed. */
const configReady = ref(false)

const inventoryView = useLocalStorage<'table' | 'plates'>('cellartracker:inventoryView', 'table')

/** The ledger table needs the width; on a phone the plates are the only view. */
const tableFits = useMediaQuery('(min-width: 640px)')
const effectiveView = computed(() => (tableFits.value ? inventoryView.value : 'plates'))
const windowChartOpen = useLocalStorage('cellartracker:windowChartOpen', true)

onMounted(async () => {
  wineRegionsStore.loadAll()
  wineCountriesStore.loadAll()
  wineAppellationsStore.loadAll()
  await drinkingWindowStore.loadConfig()
  configReady.value = true
})

/* ------------------------------ derived ------------------------------ */

const entries = computed<CellarEntry[]>(() =>
  userWines.value.map((wine) => ({
    wine,
    window: configReady.value ? drinkingWindowStore.computeWindow(wine) : null,
  })),
)

const readyEntries = computed(() =>
  entries.value
    .filter(
      (entry) =>
        entry.wine.quantity > 0 && entry.window && READY_PHASES.includes(entry.window.phaseNow),
    )
    .sort((a, b) => (a.window?.drinkBy ?? 0) - (b.window?.drinkBy ?? 0)),
)

const readyBottles = computed(() =>
  readyEntries.value.reduce((sum, entry) => sum + entry.wine.quantity, 0),
)

const readySummary = computed(() => {
  if (!readyEntries.value.length) return null
  const labels = readyEntries.value.length
  return `${labels} label${labels === 1 ? '' : 's'} · ${readyBottles.value} bottle${readyBottles.value === 1 ? '' : 's'}`
})

const earliestOpening = computed(() => {
  const currentYear = new Date().getFullYear()
  const years = entries.value
    .map((entry) => entry.window?.enter)
    .filter((year): year is number => typeof year === 'number' && year > currentYear)
  return years.length ? Math.min(...years) : null
})

const timelineRows = computed<TimelineRow[]>(() =>
  entries.value
    .filter((entry) => entry.window !== null)
    .map((entry) => ({
      id: entry.wine.id,
      name: entry.wine.name,
      vintage: entry.wine.vintage,
      enter: entry.window!.enter,
      drinkBy: entry.window!.drinkBy,
      phase: entry.window!.phaseNow,
    })),
)

const unmappedCount = computed(() => entries.value.filter((entry) => entry.window === null).length)

const countryCodeByRegion = computed(() => {
  const countryById = new Map(countries.value.map((country) => [country.id, country]))
  return new Map(
    allRegions.value.map((region) => [
      region.id,
      region.country?.code ?? countryById.get(region.country_id)?.code ?? null,
    ]),
  )
})

function countryCode(wine: UserWine) {
  return wine.regionId ? (countryCodeByRegion.value.get(wine.regionId) ?? null) : null
}

const totalBottles = computed(() => mainStore.totalBottleCount)
const uniqueLabels = computed(() => new Set(userWines.value.map((wine) => wine.name)).size)

/* --- Search + sort (client-side over the already-loaded cellar) --- */
type SortKey = 'name' | 'location' | 'vintage' | 'value'

const searchQuery = ref('')
const sortKey = ref<SortKey | null>(null)
const sortDir = ref<'asc' | 'desc'>('asc')

function toggleSort(key: SortKey) {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortDir.value = 'asc'
  }
}

function sortIcon(key: SortKey) {
  if (sortKey.value !== key) return ChevronsUpDown
  return sortDir.value === 'asc' ? ArrowUp : ArrowDown
}

function compareWines(a: UserWine, b: UserWine, key: SortKey): number {
  switch (key) {
    case 'name':
      return a.name.localeCompare(b.name)
    case 'vintage':
      return a.vintage - b.vintage
    case 'value':
      return lineValue(a) - lineValue(b)
    case 'location':
      // region first, then appellation as a tie-breaker
      return (
        a.regionName.localeCompare(b.regionName) ||
        a.appellationName.localeCompare(b.appellationName)
      )
    default:
      return 0
  }
}

const visibleEntries = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  let list = entries.value
  if (query) {
    list = list.filter((entry) =>
      [
        entry.wine.name,
        entry.wine.producer,
        entry.wine.appellationName,
        entry.wine.regionName,
      ].some((field) => field?.toLowerCase().includes(query)),
    )
  }

  if (sortKey.value) {
    const direction = sortDir.value === 'asc' ? 1 : -1
    const key = sortKey.value
    list = [...list].sort((a, b) => compareWines(a.wine, b.wine, key) * direction)
  }

  return list
})

/* ------------------------------ actions ------------------------------ */

function openCreate() {
  router.push({ name: 'wine-create' })
}

function openScan() {
  router.push({ name: 'wine-scan' })
}

function openEdit(wine: UserWine) {
  router.push({ name: 'wine-edit', params: { id: wine.id } })
}

function openDrink(wine: UserWine) {
  drinkRef.value?.open(wine)
}

function scrollToChart() {
  chartSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

async function handleDelete(wine: UserWine) {
  const label = `${wine.name}${wine.vintage ? ` ${wine.vintage}` : ''}`
  const confirmed = await confirmRef.value?.confirm({
    title: `Delete ${label}?`,
    body: 'Its holding will be removed from your cellar. This cannot be undone.',
    confirmLabel: 'Delete',
  })
  if (!confirmed) return

  try {
    await mainStore.removeWine(wine.id)
    setSuccess(`Removed "${wine.name}".`)
  } catch (error) {
    setError(error, 'Failed to remove wine.')
  }
}
</script>

<template>
  <div class="flex flex-col gap-12">
    <FeedbackBanner :feedback="feedback" />

    <CellarLedger :wines="userWines" :entries="entries" :ready-bottles="readyBottles" @add="openCreate" />

    <PairingTeaser />

    <ReadyThisSeason
      :entries="readyEntries.slice(0, 4)"
      :summary="readySummary"
      :earliest-opening="earliestOpening"
      @drink="openDrink($event.wine)"
      @show-all="scrollToChart"
    />

    <section ref="chartSection">
      <DrinkingWindowChart
        v-model:open="windowChartOpen"
        :rows="timelineRows"
        :unmapped-count="unmappedCount"
      />
    </section>

    <section aria-labelledby="inv-h">
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <h2 id="inv-h" class="text-[28px] leading-tight">Your wines</h2>
        <span class="num text-[13px] font-medium text-text-3">{{ uniqueLabels }} labels</span>
        <div class="ml-auto flex flex-wrap items-center gap-2">
          <label class="relative inline-flex w-[280px] max-w-full items-center">
            <Search class="pointer-events-none absolute left-3 size-4 text-stone-500" :stroke-width="1.75" />
            <Input
              v-model="searchQuery"
              type="search"
              placeholder="Search your wines"
              aria-label="Search your wines"
              class="pl-[38px]"
            />
          </label>
          <Seg v-model="inventoryView" name="inventory-view" class="max-sm:hidden">
            <SegOption value="table">Table</SegOption>
            <SegOption value="plates">Photos</SegOption>
          </Seg>
          <Button v-if="authStore.canScanLabels" variant="secondary" @click="openScan">
            <Camera class="size-4" :stroke-width="1.75" />
            Scan wine
          </Button>
        </div>
      </div>

      <div v-if="isLoading" class="flex flex-col gap-3 rounded-lg bg-card p-4">
        <span v-for="row in 6" :key="`skeleton-${row}`" class="skel h-3 rounded-md bg-sunken" />
      </div>

      <template v-else-if="effectiveView === 'table'">
        <div class="rounded-lg bg-card px-2 py-1 overflow-x-auto">
          <Table class="min-w-[860px]">
            <TableHeader>
              <TableRow class="hover:bg-transparent">
                <TableHead>
                  <button type="button" class="sort inline-flex items-center gap-1" @click="toggleSort('name')">
                    Label
                    <component
                      :is="sortIcon('name')"
                      class="size-3"
                      :stroke-width="1.75"
                      :class="sortKey === 'name' ? 'text-primary' : 'text-stone-400'"
                    />
                  </button>
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    class="sort inline-flex items-center gap-1"
                    title="Sort by region, then appellation"
                    @click="toggleSort('location')"
                  >
                    Origin
                    <component
                      :is="sortIcon('location')"
                      class="size-3"
                      :stroke-width="1.75"
                      :class="sortKey === 'location' ? 'text-primary' : 'text-stone-400'"
                    />
                  </button>
                </TableHead>
                <TableHead class="text-right">
                  <button type="button" class="sort ml-auto flex items-center gap-1" @click="toggleSort('vintage')">
                    Vintage
                    <component
                      :is="sortIcon('vintage')"
                      class="size-3"
                      :stroke-width="1.75"
                      :class="sortKey === 'vintage' ? 'text-primary' : 'text-stone-400'"
                    />
                  </button>
                </TableHead>
                <TableHead>Window</TableHead>
                <TableHead class="text-right">Btl</TableHead>
                <TableHead class="text-right">
                  <button type="button" class="sort ml-auto flex items-center gap-1" @click="toggleSort('value')">
                    Value
                    <component
                      :is="sortIcon('value')"
                      class="size-3"
                      :stroke-width="1.75"
                      :class="sortKey === 'value' ? 'text-primary' : 'text-stone-400'"
                    />
                  </button>
                </TableHead>
                <TableHead>
                  <span class="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody v-if="visibleEntries.length">
              <TableRow
                v-for="entry in visibleEntries"
                :key="entry.wine.id"
                :class="entry.wine.quantity === 0 && 'text-text-3'"
              >
                <TableCell>
                  <div :class="entry.wine.quantity === 0 ? 'font-medium' : 'font-semibold'">
                    {{ entry.wine.name }}
                  </div>
                  <div v-if="entry.wine.producer" class="text-[13px] text-text-2">
                    {{ entry.wine.producer }}
                  </div>
                </TableCell>
                <TableCell>
                  <RouterLink
                    v-if="entry.wine.appellationId && isAppellationShown(entry.wine.appellationId)"
                    :to="{ name: 'appellation-detail', params: { id: entry.wine.appellationId } }"
                  >
                    {{ entry.wine.appellationName }}
                  </RouterLink>
                  <span v-else-if="entry.wine.appellationId">{{ entry.wine.appellationName }}</span>
                  <span v-else class="text-text-3">—</span>
                  <div class="text-[13px] text-text-2">
                    <RouterLink
                      v-if="entry.wine.regionId && isRegionShown(entry.wine.regionId)"
                      :to="{ name: 'region-detail', params: { id: entry.wine.regionId } }"
                    >
                      {{ entry.wine.regionName }}
                    </RouterLink>
                    <template v-else>{{ entry.wine.regionName || '—' }}</template>
                    <template v-if="countryCode(entry.wine)">, {{ countryCode(entry.wine) }}</template>
                  </div>
                </TableCell>
                <TableCell class="num text-right">{{ entry.wine.vintage || 'NV' }}</TableCell>
                <TableCell class="whitespace-nowrap">
                  <span v-if="entry.window" class="inline-flex items-center gap-2">
                    <PhaseMark :phase="entry.window.phaseNow" :confidence="entry.window.confidence" />
                    <span
                      class="num text-[13px] text-text-3"
                      :title="CONFIDENCE_TITLE[entry.window.confidence]"
                    >
                      {{ formatWindow(entry.window) }}
                    </span>
                  </span>
                  <RouterLink v-else to="/manage/drinking-window" class="needs-mapping">
                    Needs mapping
                  </RouterLink>
                </TableCell>
                <TableCell class="num text-right">{{ entry.wine.quantity }}</TableCell>
                <TableCell class="num text-right">{{ formatPrice(lineValue(entry.wine)) }}</TableCell>
                <TableCell class="whitespace-nowrap text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Open a bottle"
                    :disabled="entry.wine.quantity === 0"
                    :aria-label="`Open a bottle of ${entry.wine.name}`"
                    @click="openDrink(entry.wine)"
                  >
                    <Wine class="size-[15px]" :stroke-width="1.75" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Edit"
                    :aria-label="`Edit ${entry.wine.name}`"
                    @click="openEdit(entry.wine)"
                  >
                    <Pencil class="size-[15px]" :stroke-width="1.75" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    title="Remove"
                    :aria-label="`Remove ${entry.wine.name}`"
                    @click="handleDelete(entry.wine)"
                  >
                    <Trash2 class="size-[15px]" :stroke-width="1.75" />
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
            <TableBody v-else>
              <TableRow class="hover:bg-transparent">
                <TableCell colspan="7" class="table-note">
                  <template v-if="userWines.length">No wines match "{{ searchQuery }}".</template>
                  <template v-else>The cellar is empty — add a bottle to begin.</template>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <div
            v-if="visibleEntries.length"
            class="flex items-center justify-between gap-3 px-3 py-3"
          >
            <span class="num text-[13px] text-text-3">
              Showing {{ visibleEntries.length }} of {{ uniqueLabels }} labels · {{ totalBottles }} bottles
            </span>
          </div>
        </div>
      </template>

      <template v-else>
        <InventoryPlates
          v-if="visibleEntries.length"
          :entries="visibleEntries"
          @drink="openDrink"
          @edit="openEdit"
          @delete="handleDelete"
        />
        <div v-else class="empty">
          <p class="t">
            <template v-if="userWines.length">No wines match "{{ searchQuery }}".</template>
            <template v-else>The cellar is empty.</template>
          </p>
          <p class="d">Add a bottle to begin tracking your cellar.</p>
        </div>
      </template>
    </section>

    <DrinkBottleDialog ref="drinkRef" @saved="setSuccess" />
    <ConfirmDialog ref="confirmRef" />
  </div>
</template>
