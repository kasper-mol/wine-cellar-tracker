<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import { PHASE_COLOR, PHASE_LABEL, PHASE_ORDER } from '@/lib/phase'
import type { PhaseNow } from '@/types/drinkingWindow'

export interface TimelineRow {
  id: string
  name: string
  vintage: number
  enter: number
  drinkBy: number
  phase: PhaseNow
}

const props = defineProps<{
  rows: TimelineRow[]
  /** Labels whose appellation/region has no archetype mapped. */
  unmappedCount: number
  open: boolean
}>()

const emit = defineEmits<{ 'update:open': [value: boolean] }>()

const totalLabels = computed(() => props.rows.length + props.unmappedCount)

const T0 = computed(() =>
  Math.min(2005, ...props.rows.map((row) => row.enter).filter((year) => Number.isFinite(year))),
)
const T1 = computed(() =>
  Math.max(2055, ...props.rows.map((row) => row.drinkBy).filter((year) => Number.isFinite(year))),
)
const span = computed(() => Math.max(1, T1.value - T0.value))

function pct(year: number) {
  return `${((year - T0.value) / span.value) * 100}%`
}

const decades = computed(() => {
  const out: { year: number; left: string }[] = []
  for (let year = Math.ceil((T0.value + 1) / 10) * 10; year < T1.value; year += 10) {
    out.push({ year, left: pct(year) })
  }
  return out
})

const nowLeft = computed(() => pct(new Date().getFullYear()))

const bars = computed(() =>
  props.rows.map((row) => ({
    ...row,
    color: PHASE_COLOR[row.phase],
    left: pct(row.enter),
    width: `${((row.drinkBy - row.enter) / span.value) * 100}%`,
    labelLeft: `calc(${pct(row.drinkBy)} + 8px)`,
  })),
)

const legend = computed(() =>
  PHASE_ORDER.map((phase) => ({ label: PHASE_LABEL[phase], color: PHASE_COLOR[phase] })),
)
</script>

<template>
  <section aria-labelledby="win-h">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <h2 id="win-h" class="text-[28px] leading-tight">Drinking windows</h2>
      <span class="num text-[13px] font-medium text-text-3">
        {{ rows.length }} of {{ totalLabels }} labels
      </span>
      <div class="ml-auto flex items-center gap-2">
        <RouterLink
          v-if="unmappedCount"
          to="/manage/drinking-window"
          class="text-[13px] text-text-3 hover:underline"
        >
          {{ unmappedCount }} label{{ unmappedCount === 1 ? '' : 's' }} need mapping
        </RouterLink>
        <Button variant="ghost" size="sm" type="button" @click="emit('update:open', !open)">
          {{ open ? 'Hide' : 'Show' }}
        </Button>
      </div>
    </div>

    <template v-if="open">
      <div class="rounded-lg bg-card px-4 pb-4 pt-3 overflow-x-auto">
        <div class="min-w-[760px]">
          <div
            v-if="bars.length"
            class="grid grid-cols-[240px_1fr] max-lg:grid-cols-[150px_1fr]"
          >
            <div />
            <div class="relative h-6">
              <span
                v-for="decade in decades"
                :key="decade.year"
                class="num absolute top-0.5 -translate-x-1/2 text-xs text-stone-500"
                :style="{ left: decade.left }"
              >
                {{ decade.year }}
              </span>
              <span
                class="absolute top-0.5 -translate-x-1/2 rounded bg-card px-1 text-[11px] font-semibold text-gold-700"
                :style="{ left: nowLeft }"
              >
                Today
              </span>
            </div>

            <template v-for="row in bars" :key="row.id">
              <div class="flex items-baseline gap-2 rounded-md px-3 py-[7px] hover:bg-stone-100">
                <span class="num w-9 shrink-0 text-[13px] text-text-3">
                  {{ row.vintage || 'NV' }}
                </span>
                <span class="truncate text-sm">{{ row.name }}</span>
              </div>
              <div class="relative min-h-[34px] rounded-md hover:bg-stone-100">
                <span
                  v-for="decade in decades"
                  :key="`grid-${row.id}-${decade.year}`"
                  class="absolute inset-y-0 w-px bg-border"
                  :style="{ left: decade.left }"
                />
                <span
                  class="absolute -top-1 bottom-0 w-0.5 rounded-full bg-highlight"
                  :style="{ left: nowLeft }"
                />
                <span
                  class="absolute top-[11px] h-3 rounded-sm"
                  :style="{ left: row.left, width: row.width, background: row.color }"
                />
                <span
                  class="num absolute top-[9px] whitespace-nowrap rounded bg-card px-1 text-xs text-text-3"
                  :style="{ left: row.labelLeft }"
                >
                  {{ row.enter }}–{{ row.drinkBy }}
                </span>
              </div>
            </template>
          </div>

          <p v-else class="py-3 text-sm text-text-3">No drinking windows computed yet.</p>

          <div class="mt-3 flex flex-wrap gap-4">
            <span
              v-for="item in legend"
              :key="item.label"
              class="inline-flex items-center gap-1.5 text-[13px] text-text-2"
            >
              <i class="inline-block h-2 w-4 rounded-[3px]" :style="{ background: item.color }" />
              {{ item.label }}
            </span>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>
