import type { PlaceCatalog } from '@/lib/wineList/placeWine'
import type { ReferenceWine } from '@/types/referenceWines'

type Cell = string | number | null

const STYLE_TEXT = (style: string | null) =>
  style ? style.charAt(0).toUpperCase() + style.slice(1) : null

/** Column titles match what `parseSheets` reads, so an exported file can be imported again */
const COLUMNS: [string, (wine: ReferenceWine, country: string | null) => Cell][] = [
  ['ID', (w) => w.id],
  ['Country', (_, country) => country],
  ['Producer', (w) => w.producer],
  ['Wine', (w) => w.name],
  ['Type', (w) => STYLE_TEXT(w.style)],
  ['Price', (w) => w.price],
  ['Where to buy', (w) => w.shop_name],
  ['Buy vintage', (w) => w.buy_vintage],
  ['Region', (w) => w.source_region],
  ['Appellation', (w) => w.source_appellation],
  ['Grapes', (w) => w.varietal],
  ['Highlights', (w) => w.highlights.join(' · ') || null],
  ['Style (detail)', (w) => w.style_detail],
  ['Why this wine', (w) => w.why_notable],
  ['Why the producer matters', (w) => w.why_producer],
  ['Vintage notes', (w) => w.vintage_notes],
  ['Price status', (w) => w.price_status],
  ['Price checked', (w) => w.price_checked],
  ['Buy link (URL)', (w) => w.buy_url],
]

/** Header row followed by one row per wine */
export function exportRows(wines: ReferenceWine[], catalog: PlaceCatalog): Cell[][] {
  const countries = new Map(catalog.countries.map((c) => [c.id, c.name]))
  return [
    COLUMNS.map(([title]) => title),
    ...wines.map((wine) => {
      const country = countries.get(wine.country_id ?? '') ?? null
      return COLUMNS.map(([, value]) => value(wine, country))
    }),
  ]
}
