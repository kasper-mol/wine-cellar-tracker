<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { clusterLabel, flavorLevelCopy } from '@/content/flavorLevels'
import { buildFlavorProfile } from '@/lib/flavorProfile'
import { wineStyleLabel } from '@/lib/wineStyles'
import { useFlavorDescriptorsStore } from '@/stores/flavorDescriptors'
import type { AppellationFlavorRecord } from '@/types/appellationFlavors'

const props = defineProps<{
  rows: AppellationFlavorRecord[]
  loading: boolean
}>()

const flavorDescriptorsStore = useFlavorDescriptorsStore()
const { clustersWithDescriptors } = storeToRefs(flavorDescriptorsStore)

const profile = computed(() => buildFlavorProfile(props.rows, clustersWithDescriptors.value))
</script>

<template>
  <section v-if="loading || profile.length">
    <div class="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 class="text-[26px] leading-tight">Typical aromas &amp; flavours</h2>
      <RouterLink to="/flavors" class="text-[13px] font-medium text-primary">
        WSET lexicon
      </RouterLink>
    </div>

    <div v-if="loading && !profile.length" class="flex flex-col gap-2">
      <span v-for="row in 3" :key="row" class="skel block h-10 w-full rounded-md" />
    </div>

    <div
      v-for="(entry, index) in profile"
      :key="entry.style"
      class="grid grid-cols-[150px_1fr] gap-4 rounded-lg bg-card p-4 max-md:grid-cols-1"
      :class="index > 0 ? 'mt-2' : ''"
    >
      <div>
        <p class="text-[13px] font-medium text-text-3">
          {{ wineStyleLabel(entry.style) }}
        </p>
        <p class="num text-[11px] text-text-3">{{ entry.count }} descriptors</p>
      </div>

      <dl class="m-0">
        <div
          v-for="level in entry.levels"
          :key="level.level"
          class="mb-2 grid grid-cols-[90px_1fr] gap-3 last:mb-0 max-md:grid-cols-1 max-md:gap-0.5"
        >
          <dt class="text-[13px] font-semibold text-primary">
            {{ flavorLevelCopy(level.level).title }}
          </dt>
          <dd class="m-0 text-sm leading-[1.7] text-text-2">
            <template v-for="(group, index) in level.clusters" :key="group.cluster.id">
              <span class="text-text-3">{{ clusterLabel(group.cluster) }}: </span>
              <span>{{ group.descriptors.map((d) => d.name).join(', ') }}</span>
              <span v-if="index < level.clusters.length - 1" class="text-text-3">
                &nbsp;·&nbsp;
              </span>
            </template>
          </dd>
        </div>
      </dl>
    </div>
  </section>
</template>
