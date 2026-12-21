import { wineKey, type SheetWine } from '@/lib/wineList/parseSheet'
import { placeWine, type PlaceCatalog } from '@/lib/wineList/placeWine'
import type { ReferenceWine, ReferenceWineWrite } from '@/types/referenceWines'

export interface ImportChange {
  field: keyof ReferenceWine
  from: unknown
  to: unknown
  /** Also changed in the app since it was imported */
  clash: boolean
}

export interface ImportPlan {
  added: ReferenceWineWrite[]
  changed: { current: ReferenceWine; changes: ImportChange[] }[]
  missing: ReferenceWine[]
  unchanged: number
  /** Rows without an appellation */
  unplaced: SheetWine[]
  /** Rows repeating an earlier row of the same file */
  duplicates: SheetWine[]
}

/** Every write carries all of these: a batch upsert overwrites any column a row leaves out. */
const WRITE_COLUMNS = [
  'id', 'name', 'producer', 'varietal', 'vintage', 'style', 'description', 'why_notable',
  'country_id', 'region_id', 'appellation_id', 'image_url', 'vivino_link', 'price',
  'price_status', 'price_checked', 'shop_name', 'buy_url', 'buy_vintage', 'highlights',
  'style_detail', 'why_producer', 'vintage_notes', 'source_region', 'source_appellation',
  'edited_fields',
] as const

function toWrite(row: object): ReferenceWineWrite {
  const source = row as Record<string, unknown>
  return Object.fromEntries(
    WRITE_COLUMNS.map((column) => [column, source[column] ?? null]),
  ) as unknown as ReferenceWineWrite
}

function comparable(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.length ? JSON.stringify(value) : ''
  return String(value).trim()
}

export function diffImport(
  sheet: SheetWine[],
  existing: ReferenceWine[],
  catalog: PlaceCatalog,
): ImportPlan {
  const plan: ImportPlan = {
    added: [],
    changed: [],
    missing: [],
    unchanged: 0,
    unplaced: [],
    duplicates: [],
  }
  const byId = new Map(existing.map((w) => [w.id, w]))
  const byKey = new Map(
    existing.map((w) => [wineKey(w.producer, w.name, w.source_appellation), w]),
  )
  const matched = new Set<string>()
  const newKeys = new Set<string>()
  const countryIds = new Set<string>()

  for (const wine of sheet) {
    const placement = placeWine(wine, catalog)
    if (placement.country_id) countryIds.add(placement.country_id)

    const key = wineKey(wine.fields.producer ?? null, wine.fields.name, wine.appellation)
    const current = (wine.id ? byId.get(wine.id) : undefined) ?? byKey.get(key)
    if (current ? matched.has(current.id) : newKeys.has(key)) {
      plan.duplicates.push(wine)
      continue
    }
    if (!placement.appellation_id) plan.unplaced.push(wine)

    if (!current) {
      newKeys.add(key)
      plan.added.push(
        toWrite({
          ...wine.fields,
          ...placement,
          id: wine.id ?? crypto.randomUUID(),
          edited_fields: [],
        }),
      )
      continue
    }

    matched.add(current.id)
    const sameText =
      comparable(wine.fields.source_appellation) === comparable(current.source_appellation)
    const next: Record<string, unknown> = { ...wine.fields, ...placement }
    const changes: ImportChange[] = []
    for (const [name, to] of Object.entries(next)) {
      const field = name as keyof ReferenceWine
      const from = current[field]
      // A place the matcher cannot find must not erase one set by hand
      if (to === null && sameText && field.endsWith('_id')) continue
      // Nor is it a clash when a place was moved in the app and the file says what it always did
      if (sameText && field.endsWith('_id') && current.edited_fields.includes(field)) continue
      if (comparable(from) === comparable(to)) continue
      changes.push({ field, from, to, clash: current.edited_fields.includes(field) })
    }
    if (changes.length) plan.changed.push({ current, changes })
    else plan.unchanged += 1
  }

  plan.missing = existing.filter(
    (w) => !matched.has(w.id) && w.country_id !== null && countryIds.has(w.country_id),
  )
  return plan
}

/** `takeSheet` holds `${wineId}:${field}` for every clash where the file should win. */
export function writesFor(plan: ImportPlan, takeSheet: Set<string>): ReferenceWineWrite[] {
  const updates = plan.changed.flatMap(({ current, changes }) => {
    const applied = changes.filter((c) => !c.clash || takeSheet.has(`${current.id}:${c.field}`))
    if (!applied.length) return []
    const fields = new Set<string>(applied.map((c) => c.field))
    return toWrite({
      ...current,
      ...Object.fromEntries(applied.map((c) => [c.field, c.to])),
      edited_fields: current.edited_fields.filter((f) => !fields.has(f)),
    })
  })
  return [...plan.added, ...updates]
}
