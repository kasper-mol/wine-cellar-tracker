<script setup lang="ts">
import { computed } from 'vue'
import FlavorClusterRow from '@/components/FlavorDescriptors/FlavorClusterRow.vue'
import { flavorLevelCopy } from '@/content/flavorLevels'
import type { FlavorClusterWithDescriptors, FlavorLevel } from '@/types/flavorDescriptors'

const props = defineProps<{
  level: FlavorLevel
  clusters: FlavorClusterWithDescriptors[]
}>()

const copy = computed(() => flavorLevelCopy(props.level))

const totalCount = computed(() =>
  props.clusters.reduce((sum, cluster) => sum + cluster.descriptors.length, 0),
)
</script>

<template>
  <section class="mb-10">
    <div class="mb-1 flex flex-wrap items-baseline gap-3">
      <h2 class="text-[26px] leading-tight">{{ copy.title }}</h2>
      <span class="num ml-auto text-xs text-text-3">
        {{ clusters.length }} clusters · {{ totalCount }} descriptors
      </span>
    </div>
    <p class="mb-5 text-[13px] italic text-text-2">{{ copy.subtitle }}</p>

    <div class="grid grid-cols-[220px_1fr] gap-x-10 max-lg:grid-cols-1">
      <aside class="max-lg:mb-4">
        <p class="mb-2 text-[13px] font-medium text-text-3">Key questions</p>
        <ul class="m-0 list-none p-0 text-[13px] leading-[1.6] text-text-2">
          <li v-for="question in copy.questions" :key="question" class="mb-1">
            {{ question }}
          </li>
        </ul>
      </aside>

      <div class="rounded-lg bg-card p-2">
        <FlavorClusterRow v-for="cluster in clusters" :key="cluster.id" :cluster="cluster" />
        <p v-if="!clusters.length" class="py-3 text-sm italic text-text-3">
          No clusters at this level yet.
        </p>
      </div>
    </div>
  </section>
</template>
