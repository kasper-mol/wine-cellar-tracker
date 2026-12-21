<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { storeToRefs } from 'pinia'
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
import { useFeedback } from '@/composables/useFeedback'
import { updateReferenceWine, upsertReferenceWines } from '@/services/referenceWines'
import { useWineAppellationsStore } from '@/stores/wineAppellations'
import { useWineCountriesStore } from '@/stores/wineCountries'
import { useWineRegionsStore } from '@/stores/wineRegions'
import type { ReferenceWine, ReferenceWineStyle, ReferenceWineWrite } from '@/types/referenceWines'

const emit = defineEmits<{ saved: [] }>()

const { countries } = storeToRefs(useWineCountriesStore())
const { allRegions } = storeToRefs(useWineRegionsStore())
const { allAppellations } = storeToRefs(useWineAppellationsStore())
const { feedback, setError, clearFeedback } = useFeedback()

const STYLES: ReferenceWineStyle[] = [
  'red',
  'white',
  'rosé',
  'sparkling',
  'dessert',
  'fortified',
  'orange',
]

const TEXT_FIELDS = [
  ['name', 'Wine'],
  ['producer', 'Producer'],
  ['varietal', 'Grapes'],
  ['shop_name', 'Shop'],
  ['buy_url', 'Shop link'],
  ['buy_vintage', 'Vintage sold'],
] as const

const LONG_FIELDS = [
  ['why_notable', 'Why this wine'],
  ['why_producer', 'Why the producer matters'],
  ['vintage_notes', 'Vintage notes'],
] as const

type TextField = (typeof TEXT_FIELDS)[number][0] | (typeof LONG_FIELDS)[number][0]

const dialogOpen = ref(false)
const saving = ref(false)
const current = ref<ReferenceWine | null>(null)
const text = reactive({} as Record<TextField, string>)
const price = ref('')
const priceChecked = ref('')
const highlights = ref('')
const style = ref('')
const countryId = ref('')
const regionId = ref('')
const appellationId = ref('')

const regionOptions = computed(() =>
  allRegions.value.filter((r) => r.country_id === countryId.value),
)
const appellationOptions = computed(() =>
  allAppellations.value.filter((a) => a.region_id === regionId.value),
)

function open(wine: ReferenceWine | null) {
  clearFeedback()
  current.value = wine
  for (const [field] of [...TEXT_FIELDS, ...LONG_FIELDS]) text[field] = wine?.[field] ?? ''
  price.value = wine?.price != null ? String(wine.price) : ''
  priceChecked.value = wine?.price_checked ?? ''
  highlights.value = wine?.highlights.join(', ') ?? ''
  style.value = wine?.style ?? ''
  countryId.value = wine?.country_id ?? ''
  regionId.value = wine?.region_id ?? ''
  appellationId.value = wine?.appellation_id ?? ''
  dialogOpen.value = true
}

/** The form as database values */
function values() {
  const amount = price.value.trim() === '' ? null : Number(String(price.value).replace(',', '.'))
  const optional = (value: string) => value.trim() || null
  return {
    name: text.name.trim(),
    producer: optional(text.producer),
    varietal: optional(text.varietal),
    shop_name: optional(text.shop_name),
    buy_url: optional(text.buy_url),
    buy_vintage: optional(text.buy_vintage),
    why_notable: optional(text.why_notable),
    why_producer: optional(text.why_producer),
    vintage_notes: optional(text.vintage_notes),
    price: amount,
    price_checked: priceChecked.value || null,
    highlights: highlights.value
      .split(/[,·]/)
      .map((part) => part.trim())
      .filter(Boolean),
    style: (style.value || null) as ReferenceWineStyle | null,
    country_id: countryId.value || null,
    region_id: regionId.value || null,
    appellation_id: appellationId.value || null,
  }
}

async function submit() {
  const next = values()
  if (!next.name || !next.country_id) return setError(null, 'A wine needs a name and a country.')
  if (next.price !== null && !(next.price >= 0)) return setError(null, 'The price is not a number.')
  if (next.buy_url && !/^https?:\/\//i.test(next.buy_url)) {
    return setError(null, 'The shop link must start with http:// or https://.')
  }

  saving.value = true
  clearFeedback()
  try {
    const wine = current.value
    if (wine) {
      const changed = (Object.keys(next) as (keyof typeof next)[]).filter(
        (key) => JSON.stringify(next[key] ?? null) !== JSON.stringify(wine[key] ?? null),
      )
      if (changed.length) {
        const patch = Object.fromEntries(changed.map((key) => [key, next[key]]))
        await updateReferenceWine(wine.id, {
          ...patch,
          // Remembered so that a re-import asks before overwriting them
          edited_fields: [...new Set([...wine.edited_fields, ...changed])],
        } as Partial<ReferenceWineWrite>)
      }
    } else {
      // The place names stand in for the spreadsheet text, so an export places the wine again
      const region = allRegions.value.find((r) => r.id === next.region_id)
      const appellation = allAppellations.value.find((a) => a.id === next.appellation_id)
      await upsertReferenceWines([
        {
          ...next,
          id: crypto.randomUUID(),
          source_region: region?.name ?? null,
          source_appellation: appellation?.name ?? null,
          edited_fields: [],
        },
      ])
    }
    dialogOpen.value = false
    emit('saved')
  } catch (error) {
    setError(error, 'Failed to save the wine.')
  } finally {
    saving.value = false
  }
}

defineExpose({ open })

const inputClass = 'mt-1 w-full rounded-md border bg-background px-3 py-1.5 text-sm font-normal'
</script>

<template>
  <Dialog v-model:open="dialogOpen">
    <DialogContent class="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{{ current ? 'Edit wine' : 'Add wine' }}</DialogTitle>
        <DialogDescription>Changes made here are kept on the next re-import.</DialogDescription>
      </DialogHeader>

      <form class="space-y-3" @submit.prevent="submit">
        <div class="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <label v-for="[field, title] in TEXT_FIELDS" :key="field" class="text-sm font-medium">
            {{ title }}
            <input v-model="text[field]" :class="inputClass" />
          </label>

          <label class="text-sm font-medium">
            Country
            <select
              v-model="countryId"
              :class="inputClass"
              @change="regionId = appellationId = ''"
            >
              <option value="">Choose…</option>
              <option v-for="c in countries" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </label>
          <label class="text-sm font-medium">
            Region
            <select v-model="regionId" :class="inputClass" @change="appellationId = ''">
              <option value="">None</option>
              <option v-for="r in regionOptions" :key="r.id" :value="r.id">{{ r.name }}</option>
            </select>
          </label>
          <label class="text-sm font-medium">
            Appellation
            <select v-model="appellationId" :class="inputClass">
              <option value="">None</option>
              <option v-for="a in appellationOptions" :key="a.id" :value="a.id">
                {{ a.name }}
              </option>
            </select>
          </label>
          <label class="text-sm font-medium">
            Type
            <select v-model="style" :class="inputClass">
              <option value="">Unknown</option>
              <option v-for="s in STYLES" :key="s" :value="s">{{ s }}</option>
            </select>
          </label>
          <label class="text-sm font-medium">
            Price (€)
            <input v-model="price" inputmode="decimal" :class="inputClass" />
          </label>
          <label class="text-sm font-medium">
            Price checked
            <input v-model="priceChecked" type="date" :class="inputClass" />
          </label>
        </div>

        <label class="block text-sm font-medium">
          Highlights (separated by commas)
          <input v-model="highlights" :class="inputClass" />
        </label>
        <label v-for="[field, title] in LONG_FIELDS" :key="field" class="block text-sm font-medium">
          {{ title }}
          <textarea v-model="text[field]" rows="3" :class="inputClass" />
        </label>

        <FeedbackBanner :feedback="feedback" />

        <DialogFooter>
          <Button variant="outline" type="button" @click="dialogOpen = false">Cancel</Button>
          <Button type="submit" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
