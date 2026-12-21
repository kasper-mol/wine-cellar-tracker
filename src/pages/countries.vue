<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import EditorialHeader from '@/components/editorial/EditorialHeader.vue'
import FigureRail from '@/components/editorial/FigureRail.vue'
import LabelPhoto from '@/components/LabelPhoto.vue'
import { countryContent } from '@/content/countries'
import { useCellarHoldings } from '@/composables/useCellarHoldings'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineCountriesStore } from '@/stores/wineCountries'
import { useWineRegionsStore } from '@/stores/wineRegions'

defineOptions({
  name: 'CountriesPage',
})

const wineCountriesStore = useWineCountriesStore()
const wineRegionsStore = useWineRegionsStore()
const wineAppellationsStore = useWineAppellationsStore()

const { countries } = storeToRefs(wineCountriesStore)
const { regions } = storeToRefs(wineRegionsStore)
const { appellations } = storeToRefs(wineAppellationsStore)
const { holdingForCountry } = useCellarHoldings()

const entries = computed(() =>
  countries.value.map((country) => {
    const countryRegions = regions.value.filter((region) => region.country_id === country.id)
    const regionIds = new Set(countryRegions.map((region) => region.id))
    const appellationCount = appellations.value.filter(
      (appellation) =>
        appellation.region?.country_id === country.id || regionIds.has(appellation.region_id),
    ).length
    const content = countryContent(country.name)

    return {
      ...country,
      content,
      figures: [
        { label: 'Regions', value: countryRegions.length },
        { label: 'Appellations', value: appellationCount },
        { label: 'Labels held', value: holdingForCountry(country.id).labels, accent: true },
      ],
    }
  }),
)

const lede = computed(() => {
  const tail =
    'regions, their protected designations, and the grapes permitted within each. Every bottle ' +
    'in the cellar traces back to an entry here.'
  if (!countries.value.length) return `The producing countries are catalogued in full: their ${tail}`
  return `${countries.value.length} producing countries, catalogued in full: their ${tail}`
})

onMounted(async () => {
  await Promise.all([
    wineCountriesStore.loadAll(),
    wineRegionsStore.loadAll(),
    wineAppellationsStore.loadAll(),
  ])
})
</script>

<template>
  <div class="flex flex-col gap-10">
    <EditorialHeader kicker="The Encyclopedia · Countries" title="Countries" :lede="lede" />

    <div class="flex flex-col gap-4">
      <RouterLink
        v-for="country in entries"
        :key="country.id"
        :to="{ name: 'country-detail', params: { id: country.id } }"
        class="group grid grid-cols-[180px_1fr_auto] items-center gap-6 rounded-lg bg-card p-4 transition-colors hover:bg-stone-100 max-lg:grid-cols-1"
      >
        <LabelPhoto
          :src="country.image_url"
          :alt="`${country.name} vineyard`"
          aspect="4 / 3"
          :placeholder="country.content?.photographSlot ?? 'Vineyard photograph'"
        />
        <div class="min-w-0">
          <p class="text-[13px] font-medium text-text-3">
            {{ country.code || '—' }}
            <template v-if="country.content"> — {{ country.content.officialName }}</template>
          </p>
          <h2
            class="mt-0.5 text-[28px] leading-tight transition-colors group-hover:text-primary"
          >
            {{ country.name }}
          </h2>
          <p v-if="country.content" class="mt-2 max-w-[60ch] text-sm leading-relaxed text-text-2">
            {{ country.content.blurb }}
          </p>
        </div>
        <FigureRail :figures="country.figures" orientation="horizontal" class="max-lg:mt-2" />
      </RouterLink>
    </div>

    <p v-if="!entries.length" class="table-note">No countries catalogued yet.</p>
  </div>
</template>
