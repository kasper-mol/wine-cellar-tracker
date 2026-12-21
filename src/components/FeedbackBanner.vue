<script setup lang="ts">
import { CircleAlert, Check } from 'lucide-vue-next'

defineProps<{
  feedback: { type: 'success' | 'error'; message: string } | null
}>()
</script>

<template>
  <div
    v-if="feedback"
    :class="[
      'flex items-start gap-2 rounded-md px-4 py-3 text-sm',
      feedback.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-destructive/[0.08] text-destructive',
    ]"
  >
    <component :is="feedback.type === 'success' ? Check : CircleAlert" class="mt-0.5 size-4 shrink-0" :stroke-width="1.75" />
    {{ feedback.message }}
  </div>
</template>
