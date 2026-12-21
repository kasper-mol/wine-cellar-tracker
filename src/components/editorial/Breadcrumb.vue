<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { ChevronRight } from 'lucide-vue-next'

defineOptions({
  name: 'EditorialBreadcrumb',
})

export interface Crumb {
  label: string
  to?: RouteLocationRaw
}

defineProps<{ items: Crumb[] }>()
</script>

<template>
  <div class="mb-4 flex items-center gap-2 text-[13px] text-text-3">
    <template v-for="(item, index) in items" :key="index">
      <ChevronRight v-if="index > 0" class="size-3.5 shrink-0 text-stone-400" :stroke-width="1.75" />
      <RouterLink v-if="item.to" :to="item.to" class="text-text-2 hover:underline">
        {{ item.label }}
      </RouterLink>
      <span v-else>{{ item.label }}</span>
    </template>
  </div>
</template>
