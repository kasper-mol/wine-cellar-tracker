<script setup lang="ts">
defineProps<{
  countryName: string
  regions: Array<{
    id: string
    name: string
    appellationCount: number
    holding: string
  }>
}>()

const emit = defineEmits<{ (e: 'select-region', id: string): void }>()
</script>

<template>
  <section>
    <h2 class="mb-3 text-[26px] leading-tight">Regions of {{ countryName }}</h2>

    <div class="flex flex-col gap-1">
      <a
        v-for="region in regions"
        :key="region.id"
        href="#"
        class="group grid grid-cols-[1fr_130px_90px] items-baseline gap-4 rounded-lg px-3 py-2.5 transition-colors hover:bg-stone-100 max-sm:grid-cols-[1fr_auto] max-sm:gap-x-3 max-sm:gap-y-0.5"
        @click.prevent="emit('select-region', region.id)"
      >
        <span class="text-[19px] font-medium font-serif transition-colors group-hover:text-primary">
          {{ region.name }}
        </span>
        <span class="num text-xs text-text-3 max-sm:col-start-1 max-sm:row-start-2">
          {{ region.appellationCount }} appellations
        </span>
        <span
          class="num text-right text-xs max-sm:col-start-2 max-sm:row-start-1"
          :class="region.holding === '—' ? 'text-text-3' : 'text-primary'"
        >
          {{ region.holding }}
        </span>
      </a>
    </div>

    <p v-if="!regions.length" class="table-note">No regions catalogued for this country yet.</p>
  </section>
</template>
