import { parseSheets, type SheetWine } from '@/lib/wineList/parseSheet'
import type { PlaceCatalog } from '@/lib/wineList/placeWine'
import type { ReferenceWineSummary, WineMark, WineMarkStatus } from '@/types/referenceWines'

export const catalog: PlaceCatalog = {
  countries: [
    { id: 'fr', name: 'France' },
    { id: 'it', name: 'Italy' },
  ],
  regions: [
    { id: 'cha', name: 'Burgundy - Chablis', country_id: 'fr' },
    { id: 'chal', name: 'Burgundy - Côte Chalonnaise', country_id: 'fr' },
    { id: 'als', name: 'Alsace', country_id: 'fr' },
  ],
  appellations: [
    { id: 'chablis', name: 'Chablis', region_id: 'cha' },
    { id: 'chablis-1er', name: 'Chablis Premier Cru', region_id: 'cha' },
    { id: 'rully', name: 'Rully', region_id: 'chal' },
    { id: 'alsace', name: 'Alsace AOC', region_id: 'als' },
  ],
}

export function sheetWine(over: {
  id?: string
  country?: string
  region?: string | null
  appellation?: string | null
  name?: string
  price?: number
}): SheetWine {
  const header = ['ID', 'Country', 'Producer', 'Wine', 'Price', 'Region', 'Appellation', 'Buy link (URL)']
  const row = [
    over.id ?? '',
    over.country ?? 'France',
    'Producer',
    over.name ?? 'Wine',
    over.price ?? 10,
    over.region ?? '',
    over.appellation === undefined ? 'Rully' : over.appellation,
    'https://example.com/w',
  ]
  return parseSheets([{ name: 'Wines', rows: [header, row] }]).wines[0]!
}

export function summary(over: Partial<ReferenceWineSummary> & { id: string }): ReferenceWineSummary {
  return {
    name: 'Wine',
    producer: 'Producer',
    style: 'red',
    price: 10,
    highlights: [],
    why_notable: null,
    country_id: 'fr',
    region_id: null,
    appellation_id: null,
    source_region: null,
    source_appellation: null,
    created_at: '2026-01-01',
    ...over,
  }
}

export function mark(wineId: string, status: WineMarkStatus, addedAt = '2026-01-01'): WineMark {
  return {
    reference_wine_id: wineId,
    status,
    rating: null,
    notes: null,
    date_tried: null,
    added_at: addedAt,
  }
}
