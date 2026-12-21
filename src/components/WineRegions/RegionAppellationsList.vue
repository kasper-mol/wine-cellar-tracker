<script setup lang="ts">
defineProps<{
  regionName: string
  appellations: Array<{
    id: string
    name: string
    shortDescription: string | null
    holding: string
  }>
}>()

const emit = defineEmits<{ (e: 'select-appellation', id: string): void }>()
</script>

<template>
  <section>
    <h2 class="mb-3 text-[26px] leading-tight">Appellations of {{ regionName }}</h2>

    <div class="flex flex-col gap-1">
      <a
        v-for="appellation in appellations"
        :key="appellation.id"
        href="#"
        class="group grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_90px] items-baseline gap-4 rounded-lg px-3 py-2.5 transition-colors hover:bg-stone-100 max-sm:grid-cols-[1fr_auto] max-sm:gap-x-3 max-sm:gap-y-0.5"
        @click.prevent="emit('select-appellation', appellation.id)"
      >
        <span class="text-[19px] font-medium font-serif transition-colors group-hover:text-primary">
          {{ appellation.name }}
        </span>
        <span
          class="truncate text-xs text-text-3 max-sm:col-span-2 max-sm:row-start-2"
          :title="appellation.shortDescription || undefined"
        >
          {{ appellation.shortDescription || '' }}
        </span>
        <span
          class="num text-right text-xs max-sm:col-start-2 max-sm:row-start-1"
          :class="appellation.holding === '—' ? 'text-text-3' : 'text-primary'"
        >
          {{ appellation.holding }}
        </span>
      </a>
    </div>

    <p v-if="!appellations.length" class="table-note">No appellations catalogued for this region yet.</p>
  </section>
</template>
