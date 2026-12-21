import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  deleteWineMark,
  fetchReferenceWine,
  fetchReferenceWineSummaries,
  fetchWineMarks,
  saveWineMark,
} from '@/services/referenceWines'
import type { ReferenceWineSummary, WineMark, WineScope } from '@/types/referenceWines'

function inScope(wine: ReferenceWineSummary, scope: WineScope): boolean {
  if ('countryId' in scope) return wine.country_id === scope.countryId
  if ('regionId' in scope) return wine.region_id === scope.regionId
  return wine.appellation_id === scope.appellationId
}

export const useReferenceWinesStore = defineStore('referenceWines', () => {
  const wines = ref(new Map<string, ReferenceWineSummary>())
  const marks = ref(new Map<string, WineMark>())
  const loading = ref(false)
  const allWines = computed(() => [...wines.value.values()])

  /** Raised by reset, so an answer for the previous user is thrown away */
  let generation = 0
  let marksRequest: Promise<void> | null = null
  const saving = new Set<string>()

  function winesFor(scope: WineScope) {
    return allWines.value.filter((wine) => inScope(wine, scope))
  }

  async function load(scope?: WineScope) {
    const started = generation
    loading.value = true
    try {
      const rows = await fetchReferenceWineSummaries(scope)
      if (started !== generation) return
      // Wines deleted since the last load of this scope must not linger
      const next = new Map(
        [...wines.value].filter(([, wine]) => scope && !inScope(wine, scope)),
      )
      for (const row of rows) next.set(row.id, row)
      wines.value = next
    } finally {
      loading.value = false
    }
  }

  const loadAll = () => load()
  const loadScope = (scope: WineScope) => load(scope)

  function loadMarks(): Promise<void> {
    const started = generation
    marksRequest ??= fetchWineMarks()
      .then((rows) => {
        if (started === generation) {
          marks.value = new Map(rows.map((row) => [row.reference_wine_id, row]))
        }
      })
      .catch((error: unknown) => {
        marksRequest = null
        throw error
      })
    return marksRequest
  }

  async function save(wineId: string, data: Omit<WineMark, 'added_at' | 'reference_wine_id'>) {
    const started = generation
    const saved = await saveWineMark({ reference_wine_id: wineId, ...data })
    if (started === generation) marks.value.set(wineId, saved)
  }

  async function removeMark(wineId: string) {
    await deleteWineMark(wineId)
    marks.value.delete(wineId)
  }

  async function toggleWant(wineId: string) {
    if (saving.has(wineId)) return
    saving.add(wineId)
    try {
      // Without the marks a tried wine looks unmarked, and saving would erase its rating
      await loadMarks()
      const status = marks.value.get(wineId)?.status
      if (status === 'want') await removeMark(wineId)
      else if (!status) {
        await save(wineId, { status: 'want', rating: null, notes: null, date_tried: null })
      }
    } finally {
      saving.delete(wineId)
    }
  }

  async function markTried(
    wineId: string,
    data: Pick<WineMark, 'rating' | 'notes' | 'date_tried'>,
  ) {
    await loadMarks()
    await save(wineId, { status: 'tried', ...data })
  }

  const fetchDetails = (id: string) => fetchReferenceWine(id)

  function reset() {
    generation += 1
    marksRequest = null
    saving.clear()
    wines.value = new Map()
    marks.value = new Map()
  }

  return {
    allWines,
    marks,
    loading,
    winesFor,
    loadAll,
    loadScope,
    loadMarks,
    fetchDetails,
    toggleWant,
    markTried,
    removeMark,
    reset,
  }
})
