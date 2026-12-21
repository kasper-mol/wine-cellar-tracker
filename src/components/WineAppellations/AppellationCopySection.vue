<script setup lang="ts">
import { computed } from 'vue'
import { Badge } from '@/components/ui/badge'
import { wineStyleLabel } from '@/lib/wineStyles'
import type { WineStyle } from '@/types/wineAppellations'

const props = defineProps<{
  signatureGrapes: string[] | null
  wineStyles: WineStyle[] | null
  styleSummary: string | null
  climateSoil: string | null
  /** Display string — printed as written, never parsed. */
  drinkingWindow: string | null
  foodPairings: string[] | null
  funFact: string | null
  /** Several wine styles: the grapes, styles, style summary and drinking window are shown per
   *  style beneath the style switcher instead, so they are left out here. */
  splitByStyle?: boolean
}>()

const hasChips = computed(
  () =>
    !props.splitByStyle &&
    (Boolean(props.signatureGrapes?.length) || Boolean(props.wineStyles?.length)),
)

/** Each fact stands on its own row; the block itself goes when none survive. */
const facts = computed(() =>
  [
    { label: 'Style', value: props.splitByStyle ? null : props.styleSummary },
    { label: 'Climate & soil', value: props.climateSoil },
    { label: 'Drinking window', value: props.splitByStyle ? null : props.drinkingWindow },
    {
      label: 'Classic pairings',
      value: props.foodPairings?.length ? props.foodPairings.join(' · ') : null,
    },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact.value)),
)
</script>

<template>
  <section v-if="hasChips || facts.length || funFact" class="flex flex-col gap-4">
    <div v-if="hasChips" class="flex flex-col gap-3 rounded-lg bg-card p-4">
      <div v-if="signatureGrapes?.length">
        <p class="mb-1.5 text-[13px] font-medium text-text-3">Signature grapes</p>
        <div class="flex flex-wrap gap-1.5">
          <Badge v-for="grape in signatureGrapes" :key="grape" variant="outline">
            {{ grape }}
          </Badge>
        </div>
      </div>

      <div v-if="wineStyles?.length">
        <p class="mb-1.5 text-[13px] font-medium text-text-3">Styles</p>
        <div class="flex flex-wrap gap-1.5">
          <Badge v-for="style in wineStyles" :key="style">{{ wineStyleLabel(style) }}</Badge>
        </div>
      </div>
    </div>

    <dl v-if="facts.length" class="rounded-lg bg-card p-4">
      <div
        v-for="(fact, index) in facts"
        :key="fact.label"
        class="grid grid-cols-[150px_1fr] items-baseline gap-4 py-2.5 max-md:grid-cols-1 max-md:gap-1"
        :class="index > 0 ? 'border-t border-border' : ''"
      >
        <dt class="text-[13px] font-medium text-text-3">{{ fact.label }}</dt>
        <dd class="text-sm leading-[1.6] text-text-2">{{ fact.value }}</dd>
      </div>
    </dl>

    <p v-if="funFact" class="rounded-lg bg-claret-100 p-4 text-sm italic leading-[1.7] text-text-2">
      {{ funFact }}
    </p>
  </section>
</template>
