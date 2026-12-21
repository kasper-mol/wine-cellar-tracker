import { describe, expect, it } from 'vitest'
import { catalog, sheetWine } from './listFixtures'
import { diffImport, writesFor } from '@/lib/wineList/diffImport'
import { exportRows } from '@/lib/wineList/exportSheet'
import { parseSheets } from '@/lib/wineList/parseSheet'
import type { ReferenceWine } from '@/types/referenceWines'

const saved = (): ReferenceWine[] =>
  writesFor(
    diffImport(
      [sheetWine({}), sheetWine({ name: 'Other', appellation: 'Maury area' })],
      [],
      catalog,
    ),
    new Set(),
  ).map((wine) => ({
    ...wine,
    highlights: ['Hidden gem', 'Benchmark'],
    price_checked: '2026-10-28',
    style: 'dessert',
  })) as ReferenceWine[]

const reimport = (wines: ReferenceWine[]) => {
  const { wines: rows } = parseSheets([{ name: 'Wines', rows: exportRows(wines, catalog) }])
  return diffImport(rows, wines, catalog)
}

describe('exportRows', () => {
  it('re-imports unchanged', () => {
    const wines = saved()
    expect(reimport(wines)).toMatchObject({ added: [], changed: [], missing: [], unchanged: 2 })
  })

  it('keeps a place chosen in the app without reporting a clash', () => {
    const wines = saved().map((wine) => ({
      ...wine,
      appellation_id: 'chablis',
      region_id: 'cha',
      edited_fields: ['appellation_id', 'region_id'],
    }))
    expect(reimport(wines)).toMatchObject({ changed: [], unchanged: 2 })
  })

  it('matches a renamed wine by its ID', () => {
    const wines = saved()
    const rows = exportRows(wines, catalog)
    rows[1]![rows[0]!.indexOf('Wine')] = 'Renamed'
    const plan = diffImport(parseSheets([{ name: 'Wines', rows }]).wines, wines, catalog)
    expect(plan.added).toEqual([])
    expect(plan.changed[0]?.changes).toMatchObject([{ field: 'name', to: 'Renamed' }])
  })
})
