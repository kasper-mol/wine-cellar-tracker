import { describe, expect, it } from 'vitest'
import { catalog, sheetWine } from './listFixtures'
import { diffImport, writesFor } from '@/lib/wineList/diffImport'
import type { ReferenceWine } from '@/types/referenceWines'

/** The wines as the database would hold them after a first import */
const saved = (...wines: ReturnType<typeof sheetWine>[]): ReferenceWine[] =>
  writesFor(diffImport(wines, [], catalog), new Set()) as ReferenceWine[]

describe('diffImport', () => {
  it('adds new wines, placed', () => {
    const plan = diffImport([sheetWine({})], [], catalog)
    expect(plan.added).toHaveLength(1)
    expect(plan.added[0]).toMatchObject({ appellation_id: 'rully', region_id: 'chal' })
    expect(plan.unplaced).toEqual([])
  })

  it('reports no changes when the file matches the database, so a second run adds nothing', () => {
    const wines = [sheetWine({}), sheetWine({ name: 'Other' })]
    const plan = diffImport(wines, saved(...wines), catalog)
    expect(plan).toMatchObject({ added: [], changed: [], missing: [], unchanged: 2 })
  })

  it('writes a changed row whole', () => {
    const plan = diffImport([sheetWine({ price: 12 })], saved(sheetWine({})), catalog)
    expect(plan.changed[0]?.changes).toEqual([{ field: 'price', from: 10, to: 12, clash: false }])
    expect(writesFor(plan, new Set())[0]).toMatchObject({
      price: 12,
      name: 'Wine',
      buy_url: 'https://example.com/w',
    })
  })

  it('leaves an app-edited field alone unless accepted', () => {
    const existing = saved(sheetWine({})).map((w) => ({ ...w, price: 15, edited_fields: ['price'] }))
    const plan = diffImport([sheetWine({ price: 12 })], existing, catalog)
    expect(plan.changed[0]?.changes[0]?.clash).toBe(true)
    expect(writesFor(plan, new Set())).toEqual([])
    const accepted = writesFor(plan, new Set([`${existing[0]!.id}:price`]))
    expect(accepted[0]).toMatchObject({ price: 12, edited_fields: [] })
  })

  it('does not erase a place set by hand', () => {
    const wine = sheetWine({ appellation: 'Somewhere' })
    const existing = saved(wine).map((w) => ({ ...w, appellation_id: 'rully' }))
    expect(diffImport([wine], existing, catalog).changed).toEqual([])
  })

  it('only reports missing wines from countries in the file', () => {
    const existing = saved(sheetWine({}), sheetWine({ country: 'Italy', name: 'Rosso' }))
    const plan = diffImport([sheetWine({ name: 'New' })], existing, catalog)
    expect(plan.missing.map((w) => w.name)).toEqual(['Wine'])
  })

  it('counts a repeated row once', () => {
    const plan = diffImport([sheetWine({}), sheetWine({})], [], catalog)
    expect(plan.added).toHaveLength(1)
    expect(plan.duplicates).toHaveLength(1)
  })
})
