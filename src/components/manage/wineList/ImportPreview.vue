<script setup lang="ts">
import { computed } from 'vue'
import type { ImportPlan } from '@/lib/wineList/diffImport'
import type { SheetError } from '@/lib/wineList/parseSheet'

const props = defineProps<{ plan: ImportPlan; errors: SheetError[] }>()

/** `${wineId}:${field}` of the clashes where the file should win */
const takeSheet = defineModel<Set<string>>('takeSheet', { required: true })
const deleteIds = defineModel<Set<string>>('deleteIds', { required: true })

const SHOWN = 50

const clashes = computed(() =>
  props.plan.changed.flatMap(({ current, changes }) =>
    changes
      .filter((change) => change.clash)
      .map((change) => ({ key: `${current.id}:${change.field}`, wine: current, ...change })),
  ),
)

const counts = computed(() => [
  { label: 'New', value: props.plan.added.length },
  { label: 'Changed', value: props.plan.changed.length },
  { label: 'Clashing fields', value: clashes.value.length },
  { label: 'Not in file', value: props.plan.missing.length },
  { label: 'Unchanged', value: props.plan.unchanged },
  { label: 'Without appellation', value: props.plan.unplaced.length },
  { label: 'Repeated rows', value: props.plan.duplicates.length },
])

function toggle(set: Set<string>, key: string) {
  const next = new Set(set)
  if (!next.delete(key)) next.add(key)
  return next
}

function display(value: unknown): string {
  if (Array.isArray(value)) return value.join(', ') || '—'
  return value === null || value === undefined || value === '' ? '—' : String(value)
}
</script>

<template>
  <div class="space-y-6">
    <dl class="grid grid-cols-4 gap-3 max-md:grid-cols-2">
      <div v-for="count in counts" :key="count.label" class="rounded-lg bg-card p-3">
        <dt class="text-xs text-text-3">{{ count.label }}</dt>
        <dd class="num text-2xl">{{ count.value }}</dd>
      </div>
    </dl>

    <section v-if="errors.length">
      <h3 class="mb-2 text-lg">Rows that could not be read</h3>
      <ul class="text-sm text-destructive">
        <li v-for="error in errors.slice(0, SHOWN)" :key="`${error.sheet}:${error.row}`">
          {{ error.sheet }} row {{ error.row }}: {{ error.message }}
        </li>
      </ul>
    </section>

    <section v-if="clashes.length">
      <h3 class="mb-1 text-lg">Changed both here and in the file</h3>
      <p class="mb-2 text-sm text-text-3">The app value stays unless you tick the file value.</p>
      <ul class="max-h-96 divide-y overflow-y-auto text-sm">
        <li v-for="clash in clashes" :key="clash.key">
          <label class="flex items-start gap-3 py-2">
            <input
              type="checkbox"
              class="mt-1"
              :checked="takeSheet.has(clash.key)"
              @change="takeSheet = toggle(takeSheet, clash.key)"
            />
            <span>
              <strong>{{ clash.wine.producer }} {{ clash.wine.name }}</strong>
              · {{ clash.field }}<br />
              App: {{ display(clash.from) }}<br />
              File: {{ display(clash.to) }}
            </span>
          </label>
        </li>
      </ul>
    </section>

    <section v-if="plan.missing.length">
      <h3 class="mb-1 text-lg">In the app, not in the file</h3>
      <p class="mb-2 text-sm text-text-3">
        Kept unless ticked. Deleting also removes everyone's want and tried marks for that wine.
      </p>
      <ul class="max-h-96 divide-y overflow-y-auto text-sm">
        <li v-for="wine in plan.missing" :key="wine.id">
          <label class="flex items-center gap-3 py-1.5">
            <input
              type="checkbox"
              :checked="deleteIds.has(wine.id)"
              @change="deleteIds = toggle(deleteIds, wine.id)"
            />
            {{ wine.producer }} {{ wine.name }}
          </label>
        </li>
      </ul>
    </section>
  </div>
</template>
