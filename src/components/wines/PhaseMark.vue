<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/utils'
import { PHASE_DOT_CLASS, PHASE_LABEL, PHASE_TAG_CLASS, PHASE_TITLE } from '@/lib/phase'
import { CONFIDENCE_TITLE } from '@/lib/phase'
import type { Confidence, PhaseNow } from '@/types/drinkingWindow'

const props = defineProps<{
  phase: PhaseNow
  confidence?: Confidence
}>()

const title = computed(() => {
  const base = PHASE_TITLE[props.phase]
  return props.confidence ? `${base} ${CONFIDENCE_TITLE[props.confidence]}` : base
})
</script>

<template>
  <span
    :class="
      cn(
        'inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-sm px-2 text-xs font-medium',
        PHASE_TAG_CLASS[phase],
        confidence === 'Low' && 'opacity-70',
      )
    "
    :title="title"
  >
    <span :class="cn('size-1.5 shrink-0 rounded-full', PHASE_DOT_CLASS[phase])" aria-hidden="true" />
    {{ PHASE_LABEL[phase] }}
  </span>
</template>
