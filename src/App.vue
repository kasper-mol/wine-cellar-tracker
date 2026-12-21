<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, RouterView } from 'vue-router'
import { storeToRefs } from 'pinia'
import { getSupabaseClient } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import { useWineCountriesStore } from '@/stores/wineCountries'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineGrapeVarietiesStore } from '@/stores/wineGrapeVarieties'
import MenuBar from './components/MenuBar.vue'

const supabaseWarning = ref<string | null>(null)
const authStore = useAuthStore()
const wineCountriesStore = useWineCountriesStore()
const wineAppellationsStore = useWineAppellationsStore()
const wineGrapeVarietiesStore = useWineGrapeVarietiesStore()

const { countries } = storeToRefs(wineCountriesStore)
const { appellations } = storeToRefs(wineAppellationsStore)
const { grapeVarieties } = storeToRefs(wineGrapeVarietiesStore)

/** The footer line reads from whatever the page has already loaded. */
const colophon = computed(() => {
  const parts: string[] = []
  if (countries.value.length) parts.push(countries.value.map((c) => c.name).join(' and '))
  if (appellations.value.length) parts.push(`${appellations.value.length} appellations`)
  if (grapeVarieties.value.length) parts.push(`${grapeVarieties.value.length} grapes`)
  return parts.join(' · ')
})

onMounted(() => {
  try {
    getSupabaseClient()
    authStore.init()
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Supabase configuration missing.'
    supabaseWarning.value = message
  }
})
</script>

<template>
  <div class="flex min-h-screen flex-col bg-background text-foreground">
    <header class="border-b border-border bg-background">
      <div class="mx-auto flex min-h-16 max-w-[1180px] flex-wrap items-center gap-6 px-6">
        <RouterLink class="mr-auto inline-flex items-center gap-2 font-serif text-[21px] font-medium tracking-[-0.01em] text-foreground" to="/">
          <span class="size-2.5 rounded-full bg-primary" aria-hidden="true" />
          Cellar Tracker
        </RouterLink>
        <MenuBar />
      </div>
    </header>

    <main class="mx-auto flex w-full min-w-0 max-w-[1180px] flex-1 flex-col gap-12 px-6 pb-24 pt-12">
      <div
        v-if="supabaseWarning"
        class="rounded-md bg-destructive/[0.08] px-4 py-3 text-[13px] text-destructive"
      >
        {{ supabaseWarning }}
      </div>

      <RouterView v-if="!supabaseWarning" />
    </main>

    <footer class="border-t border-border">
      <div
        class="mx-auto flex min-h-14 max-w-[1180px] flex-wrap items-center justify-between gap-2 px-6 text-[13px] text-text-3"
      >
        <span>Cellar Tracker</span>
        <span>{{ colophon }}</span>
      </div>
    </footer>
  </div>
</template>
