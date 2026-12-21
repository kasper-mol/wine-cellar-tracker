<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import FeedbackBanner from '@/components/FeedbackBanner.vue'
import ManageHeader from '@/components/manage/ManageHeader.vue'
import WineAdminList from '@/components/manage/wineList/WineAdminList.vue'
import ImportPreview from '@/components/manage/wineList/ImportPreview.vue'
import { Button } from '@/components/ui/button'
import { useFeedback } from '@/composables/useFeedback'
import { diffImport, writesFor, type ImportPlan } from '@/lib/wineList/diffImport'
import { parseSheets, type SheetError } from '@/lib/wineList/parseSheet'
import {
  deleteReferenceWines,
  fetchAllReferenceWines,
  upsertReferenceWines,
} from '@/services/referenceWines'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineCountriesStore } from '@/stores/wineCountries'
import { useWineRegionsStore } from '@/stores/wineRegions'

defineOptions({ name: 'WineListManagePage' })

const countriesStore = useWineCountriesStore()
const regionsStore = useWineRegionsStore()
const appellationsStore = useWineAppellationsStore()
const { feedback, setSuccess, setError, clearFeedback } = useFeedback()

const listRef = ref<InstanceType<typeof WineAdminList> | null>(null)
const busy = ref<'reading' | 'saving' | null>(null)
const plan = shallowRef<ImportPlan | null>(null)
const errors = ref<SheetError[]>([])
const takeSheet = ref(new Set<string>())
const deleteIds = ref(new Set<string>())
const confirmRef = ref<InstanceType<typeof ConfirmDialog> | null>(null)

const writes = computed(() => (plan.value ? writesFor(plan.value, takeSheet.value) : []))
const nothingToDo = computed(() => !writes.value.length && !deleteIds.value.size)

function discard() {
  plan.value = null
  errors.value = []
  takeSheet.value = new Set()
  deleteIds.value = new Set()
}

async function handleFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  // Cleared so picking the same file again still fires
  input.value = ''
  if (!file) return

  clearFeedback()
  discard()
  busy.value = 'reading'
  try {
    // Loaded on demand: only this screen needs the spreadsheet reader
    const { default: readXlsxFile } = await import('read-excel-file/browser')
    const sheets = (await readXlsxFile(file)).map((s) => ({ name: s.sheet, rows: s.data }))
    const parsed = parseSheets(sheets)
    if (!parsed.wines.length) throw new Error('No sheet with Producer and Wine columns found.')

    const [existing] = await Promise.all([
      fetchAllReferenceWines(),
      countriesStore.loadAll(),
      regionsStore.loadAll(),
      appellationsStore.loadAll(),
    ])
    errors.value = parsed.errors
    plan.value = diffImport(parsed.wines, existing, {
      countries: countriesStore.countries,
      // Hidden places count too: wines are placed on them before they are switched on
      regions: regionsStore.allRegions,
      appellations: appellationsStore.allAppellations,
    })
  } catch (error) {
    setError(error, 'Could not read the file.')
  } finally {
    busy.value = null
  }
}

async function handleConfirm() {
  const rows = writes.value
  const ids = [...deleteIds.value]
  const confirmed = await confirmRef.value?.confirm({
    title: 'Import wine list',
    body: `${rows.length} wines will be saved and ${ids.length} deleted. This cannot be undone.`,
    confirmLabel: 'Import',
  })
  if (!confirmed) return

  clearFeedback()
  busy.value = 'saving'
  try {
    await upsertReferenceWines(rows)
    await deleteReferenceWines(ids)
    discard()
    setSuccess(`Saved ${rows.length} wines, deleted ${ids.length}.`)
  } catch (error) {
    // Part of it may be saved, so the preview is stale: the file has to be read again
    discard()
    setError(
      error,
      'The import stopped partway. Choose the same file again to finish: saved wines are not repeated.',
    )
  } finally {
    busy.value = null
    await listRef.value?.refresh()
  }
}
</script>

<template>
  <div>
    <ManageHeader
      title="Wine list"
      note="Wines worth trying. Nothing is saved until you confirm the preview."
    />

    <label class="block text-sm font-medium">
      Excel file (.xlsx)
      <input
        type="file"
        accept=".xlsx"
        class="mt-1.5 block text-sm font-normal"
        :disabled="busy !== null"
        @change="handleFile"
      />
    </label>

    <p v-if="busy" class="mt-4 text-sm" role="status">
      {{ busy === 'reading' ? 'Reading the file…' : 'Saving…' }}
    </p>
    <FeedbackBanner :feedback="feedback" class="mt-4" />

    <template v-if="plan">
      <ImportPreview
        v-model:take-sheet="takeSheet"
        v-model:delete-ids="deleteIds"
        :plan="plan"
        :errors="errors"
        class="mt-6"
      />
      <div class="mt-6 flex gap-3">
        <Button :disabled="busy !== null || nothingToDo" @click="handleConfirm">
          Confirm import
        </Button>
        <Button variant="outline" :disabled="busy !== null" @click="discard">Cancel</Button>
      </div>
      <p v-if="nothingToDo" class="mt-2 text-sm text-text-3">Nothing to save.</p>
    </template>

    <WineAdminList ref="listRef" />

    <ConfirmDialog ref="confirmRef" />
  </div>
</template>
