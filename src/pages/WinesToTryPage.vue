<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Seg, SegOption } from '@/components/ui/seg'
import TriedDialog from '@/components/wineList/TriedDialog.vue'
import WineFilters from '@/components/wineList/WineFilters.vue'
import WineRow from '@/components/wineList/WineRow.vue'
import { ALL_FILTER } from '@/lib/manageFilters'
import {
  EMPTY_FILTER,
  filterWines,
  sortWines,
  type WineFilter,
  type WineSort,
} from '@/lib/wineList/filterWines'
import { useAuthStore } from '@/stores/auth'
import { useReferenceWinesStore } from '@/stores/referenceWines'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineCountriesStore } from '@/stores/wineCountries'
import { useWineRegionsStore } from '@/stores/wineRegions'
import type { ReferenceWineSummary } from '@/types/referenceWines'

defineOptions({ name: 'WinesToTryPage' })

const PAGE = 50

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const store = useReferenceWinesStore()
const countriesStore = useWineCountriesStore()
const regionsStore = useWineRegionsStore()
const appellationsStore = useWineAppellationsStore()

const mine = computed(() => route.query.view === 'mine')
const filter = ref<WineFilter>({ ...EMPTY_FILTER })
const sort = ref<WineSort>('name')
const shown = ref(PAGE)
const loading = ref(true)
const error = ref('')
const dialog = ref<InstanceType<typeof TriedDialog> | null>(null)

watch(
  () => route.query,
  (query) => {
    const preset = (key: string) => (typeof query[key] === 'string' ? query[key] : ALL_FILTER)
    filter.value = {
      ...EMPTY_FILTER,
      countryId: preset('country'),
      regionId: preset('region'),
      appellationId: preset('appellation'),
    }
    sort.value = query.view === 'mine' ? 'added' : 'name'
  },
  { immediate: true },
)
watch([filter, sort], () => (shown.value = PAGE))

watch(
  () => [auth.isLoading, auth.isLoggedIn] as const,
  async ([resolving, loggedIn]) => {
    if (resolving) return
    // The route guard lets a direct load through while the session is still being read
    if (!loggedIn) {
      await router.replace({ name: 'login', query: { redirect: route.fullPath } })
      return
    }
    error.value = ''
    loading.value = true
    try {
      await Promise.all([
        store.loadAll(),
        store.loadMarks(),
        countriesStore.loadAll(),
        regionsStore.loadAll(),
        appellationsStore.loadAll(),
      ])
    } catch {
      error.value = 'Failed to load the wine list.'
    } finally {
      loading.value = false
    }
  },
  { immediate: true },
)

const wines = computed(() => store.allWines)
const styles = computed(() => [...new Set(wines.value.flatMap((w) => (w.style ? [w.style] : [])))])
const highlights = computed(() => [...new Set(wines.value.flatMap((w) => w.highlights))].sort())
const hasMine = computed(() => store.marks.size > 0)

function select(list: WineFilter) {
  return sortWines(filterWines(wines.value, store.marks, list), store.marks, sort.value)
}

/** One list for all wines; My list is split into what is still to try and what was tried */
const groups = computed(() =>
  mine.value
    ? [
        { title: 'Want to try', wines: select({ ...filter.value, status: 'want' }) },
        { title: 'Tried', wines: select({ ...filter.value, status: 'tried' }) },
      ].filter((group) => group.wines.length)
    : [{ title: '', wines: select(filter.value) }],
)
const total = computed(() => groups.value.reduce((n, group) => n + group.wines.length, 0))

const visibleGroups = computed(() => {
  let left = shown.value
  return groups.value.map((group) => {
    const slice = group.wines.slice(0, left)
    left -= slice.length
    return { ...group, total: group.wines.length, wines: slice }
  })
})

function chooseView(view: string) {
  void router.push({ query: view === 'mine' ? { view } : {} })
}

function openTried(wine: ReferenceWineSummary) {
  const name = [wine.producer, wine.name].filter(Boolean).join(', ')
  dialog.value?.open(wine.id, name, store.marks.get(wine.id) ?? {})
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <h1 class="text-[32px] leading-tight">Wines worth trying</h1>

    <Seg :model-value="mine ? 'mine' : 'all'" class="self-start" @update:model-value="chooseView">
      <SegOption value="all">All wines</SegOption>
      <SegOption value="mine">My list</SegOption>
    </Seg>

    <p v-if="error" class="text-sm text-destructive" role="alert">{{ error }}</p>
    <p v-else-if="loading" class="text-sm text-text-3" role="status">Loading…</p>

    <p v-else-if="mine && !hasMine" class="text-sm text-text-3">
      Your list is empty. Press “+ Want” on any wine under All wines, or on a country, region or
      appellation page.
    </p>

    <template v-else>
      <WineFilters
        v-model:filter="filter"
        v-model:sort="sort"
        :styles="styles"
        :highlights="highlights"
        :show-status="!mine"
      />
      <p class="num text-xs text-text-3">{{ total }} wines</p>

      <section v-for="group in visibleGroups" :key="group.title" v-show="group.wines.length">
        <h2 v-if="group.title" class="mb-2 text-[22px]">{{ group.title }} · {{ group.total }}</h2>
        <ul class="divide-y overflow-hidden rounded-lg bg-card">
          <WineRow
            v-for="wine in group.wines"
            :key="wine.id"
            :wine="wine"
            show-place
            @tried="openTried(wine)"
          />
        </ul>
      </section>

      <p v-if="!total" class="text-sm text-text-3">No wines match these filters.</p>
      <Button v-if="total > shown" variant="outline" class="self-start" @click="shown += PAGE">
        Show more ({{ total - shown }} left)
      </Button>
    </template>

    <TriedDialog ref="dialog" />
  </div>
</template>
