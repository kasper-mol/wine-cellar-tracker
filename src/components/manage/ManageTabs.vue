<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()

const tabs = [
  { label: 'Users', to: '/manage/users' },
  { label: 'Countries', to: '/manage/wine-countries' },
  { label: 'Regions', to: '/manage/wine-regions' },
  { label: 'Appellations', to: '/manage/wine-appellations' },
  { label: 'Grape varieties', to: '/manage/grape-varieties' },
  { label: 'Vintage ratings', to: '/manage/vintage-ratings' },
  { label: 'Flavour descriptors', to: '/manage/flavor-descriptors' },
  { label: 'Wine maps', to: '/manage/wine-maps' },
  { label: 'Drinking window', to: '/manage/drinking-window' },
  { label: 'Food pairing', to: '/manage/food-pairing' },
]

function isActive(to: string) {
  return route.path === to || route.path.startsWith(`${to}/`)
}
</script>

<template>
  <nav class="mb-6 flex flex-wrap gap-1 rounded-md bg-sunken p-1">
    <RouterLink
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      class="rounded-[6px] px-3 py-1.5 text-[13px] font-medium transition-colors"
      :class="isActive(tab.to) ? 'bg-card text-foreground shadow-sm' : 'text-text-2 hover:text-foreground'"
    >
      {{ tab.label }}
    </RouterLink>
  </nav>
</template>
