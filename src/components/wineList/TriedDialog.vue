<script setup lang="ts">
import { ref } from 'vue'
import FeedbackBanner from '@/components/FeedbackBanner.vue'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { useFeedback } from '@/composables/useFeedback'
import { useReferenceWinesStore } from '@/stores/referenceWines'

const store = useReferenceWinesStore()
const { feedback, setError, clearFeedback } = useFeedback()

const dialogOpen = ref(false)
const saving = ref(false)
const wineId = ref('')
const label = ref('')
const hint = ref('')
const date = ref('')
const notes = ref('')
const rated = ref(true)
const rating = ref<number[]>([90])

/** Local (not UTC) yyyy-mm-dd */
function today() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

function open(
  id: string,
  name: string,
  prefill: { rating?: number | null; notes?: string | null; date_tried?: string | null } = {},
  /** Shown when the dialog opens unasked, to say why */
  why = '',
) {
  clearFeedback()
  hint.value = why
  wineId.value = id
  label.value = name
  date.value = prefill.date_tried ?? today()
  notes.value = prefill.notes ?? ''
  // A tried wine saved without a rating stays without one until asked for
  rated.value = !('rating' in prefill) || prefill.rating != null
  rating.value = [prefill.rating ?? 90]
  dialogOpen.value = true
}

async function submit() {
  saving.value = true
  clearFeedback()
  try {
    await store.markTried(wineId.value, {
      rating: rated.value ? (rating.value[0] ?? null) : null,
      notes: notes.value.trim() || null,
      date_tried: date.value || null,
    })
    dialogOpen.value = false
  } catch (error) {
    setError(error, 'Failed to save.')
  } finally {
    saving.value = false
  }
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model:open="dialogOpen">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Tried this wine</DialogTitle>
        <DialogDescription>{{ label }}</DialogDescription>
        <p v-if="hint" class="text-sm">{{ hint }}</p>
      </DialogHeader>

      <form class="space-y-4" @submit.prevent="submit">
        <div class="space-y-2">
          <Label for="tried-date">Date</Label>
          <input
            id="tried-date"
            v-model="date"
            type="date"
            class="block rounded-md border bg-background px-3 py-1.5 text-sm"
          />
        </div>
        <div class="space-y-2">
          <Label for="tried-notes">Tasting notes</Label>
          <Textarea id="tried-notes" v-model="notes" rows="3" placeholder="How was it?" />
        </div>
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <label class="flex items-center gap-2 text-sm font-medium">
              <input v-model="rated" type="checkbox" />
              Personal rating
            </label>
            <span v-if="rated" class="num text-sm">{{ rating[0] }} / 100</span>
          </div>
          <Slider v-if="rated" v-model="rating" :min="1" :max="100" :step="1" />
        </div>

        <FeedbackBanner :feedback="feedback" />

        <DialogFooter>
          <Button variant="outline" type="button" @click="dialogOpen = false">Cancel</Button>
          <Button type="submit" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
