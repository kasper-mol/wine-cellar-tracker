<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import EditorialHeader from '@/components/editorial/EditorialHeader.vue'
import FlavorLevelGroup from '@/components/FlavorDescriptors/FlavorLevelGroup.vue'
import { useFlavorDescriptorsStore } from '@/stores/flavorDescriptors'

defineOptions({
  name: 'FlavorsPage',
})

const flavorDescriptorsStore = useFlavorDescriptorsStore()
const { lexicon, clusters, descriptors, loading } = storeToRefs(flavorDescriptorsStore)

const lede = computed(() => {
  const intro =
    'The WSET Level 3 Wine-Lexicon: think in terms of primary, secondary and tertiary. ' +
    'Primary aromas come from the grape and fermentation, secondary from post-fermentation ' +
    'winemaking, tertiary from maturation.'
  if (!descriptors.value.length) return intro
  return `${intro} ${descriptors.value.length} descriptors across ${clusters.value.length} clusters.`
})

onMounted(async () => {
  await flavorDescriptorsStore.loadAll()
})
</script>

<template>
  <div class="flex flex-col gap-8">
    <EditorialHeader kicker="The Encyclopedia · Flavours" title="Flavour &amp; aroma" :lede="lede" :lede-width="62" />

    <div v-if="loading" class="flex flex-col gap-2">
      <span v-for="row in 8" :key="`flavor-skeleton-${row}`" class="skel block h-10 w-full rounded-md" />
    </div>

    <p v-else-if="!clusters.length" class="table-note">No flavour clusters have been added yet.</p>

    <template v-else>
      <FlavorLevelGroup
        v-for="entry in lexicon"
        :key="entry.level"
        :level="entry.level"
        :clusters="entry.clusters"
      />
      <p class="text-[13px] italic text-text-3">
        The lexicon is a prompt and a guide, not a limit: any accurate descriptor is acceptable.
      </p>
    </template>
  </div>
</template>
