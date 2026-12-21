<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import EditorialHeader from '@/components/editorial/EditorialHeader.vue'
import LabelPhoto from '@/components/LabelPhoto.vue'
import { Input } from '@/components/ui/input'
import { Seg, SegOption } from '@/components/ui/seg'
import { regionBlurb } from '@/content/regions'
import { useCellarHoldings } from '@/composables/useCellarHoldings'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineCountriesStore } from '@/stores/wineCountries'
import { useWineRegionsStore } from '@/stores/wineRegions'

defineOptions({
  name: 'RegionsPage',
})

const wineRegionsStore = useWineRegionsStore()
const wineCountriesStore = useWineCountriesStore()
const wineAppellationsStore = useWineAppellationsStore()

const { regions } = storeToRefs(wineRegionsStore)
const { countries } = storeToRefs(wineCountriesStore)
const { appellations } = storeToRefs(wineAppellationsStore)
const { holdingForRegion, holdingLabel } = useCellarHoldings()

const searchQuery = ref('')
const selectedCountryId = ref<'all' | string>('all')

const regionsWithCounts = computed(() =>
  regions.value.map((region) => {
    const countryName =
      region.country?.name ??
      countries.value.find((country) => country.id === region.country_id)?.name ??
      'Unknown country'

    return {
      ...region,
      countryName,
      blurb: regionBlurb(region.name),
      appellationCount: appellations.value.filter((a) => a.region_id === region.id).length,
      holding: holdingLabel(holdingForRegion(region.id)),
    }
  }),
)

const filteredRegions = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return regionsWithCounts.value.filter((region) => {
    const matchesCountry =
      selectedCountryId.value === 'all' || region.country_id === selectedCountryId.value
    const matchesQuery = !query || region.name.toLowerCase().includes(query)
    return matchesCountry && matchesQuery
  })
})

const lede = computed(() => {
  const byCountry = countries.value
    .map((country) => {
      const count = regions.value.filter((region) => region.country_id === country.id).length
      return count ? `${count} ${country.name}` : null
    })
    .filter((part): part is string => part !== null)

  const tail = 'A bottle held from a region is marked in its figure.'
  if (!regions.value.length) return `Regions are catalogued by country. ${tail}`
  return (
    `${regions.value.length} regions` +
    (byCountry.length ? ` — ${byCountry.join(', ')}` : '') +
    `. ${tail}`
  )
})

onMounted(async () => {
  await Promise.all([
    wineRegionsStore.loadAll(),
    wineCountriesStore.loadAll(),
    wineAppellationsStore.loadAll(),
  ])
})
</script>

<template>
  <div class="flex flex-col gap-8">
    <EditorialHeader kicker="The Encyclopedia · Regions" title="Regions" :lede="lede">
      <template #controls>
        <div class="flex flex-wrap items-end gap-2 max-md:flex-col max-md:flex-nowrap max-md:items-stretch">
          <Input
            v-model="searchQuery"
            type="search"
            placeholder="Region name…"
            class="w-[230px] max-md:w-full"
            aria-label="Search regions"
          />
          <Seg v-model="selectedCountryId" name="region-country">
            <SegOption value="all">All</SegOption>
            <SegOption v-for="country in countries" :key="country.id" :value="country.id">
              {{ country.name }}
            </SegOption>
          </Seg>
        </div>
      </template>
    </EditorialHeader>

    <div
      v-if="filteredRegions.length"
      class="grid grid-cols-3 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1"
    >
      <RouterLink
        v-for="region in filteredRegions"
        :key="region.id"
        :to="{ name: 'region-detail', params: { id: region.id } }"
        class="group flex flex-col gap-2 rounded-lg bg-card p-3 transition-colors hover:bg-stone-100"
      >
        <LabelPhoto
          :src="region.image_url"
          :alt="`${region.name} landscape`"
          aspect="16 / 10"
          placeholder="Landscape photograph"
        />
        <p class="mt-1 text-[13px] font-medium text-text-3">{{ region.countryName }}</p>
        <h2 class="text-[21px] leading-tight transition-colors group-hover:text-primary">
          {{ region.name }}
        </h2>
        <p v-if="region.blurb" class="text-[13px] leading-relaxed text-text-2">
          {{ region.blurb }}
        </p>
        <p class="num mt-auto pt-1 text-xs" :class="region.holding === '—' ? 'text-text-3' : 'text-primary'">
          {{ region.appellationCount }} appellations &nbsp;·&nbsp; {{ region.holding }}
        </p>
      </RouterLink>
    </div>

    <p v-else class="table-note">No regions match these filters.</p>
  </div>
</template>
