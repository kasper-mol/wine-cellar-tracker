import { ALL_FILTER } from '@/lib/manageFilters'
import type { ReferenceWineSummary, WineMark } from '@/types/referenceWines'

export type PriceBand = 'all' | 'under50' | '50to150' | '150to300' | 'over300' | 'none'
export type WineSort = 'name' | 'priceAsc' | 'priceDesc' | 'added'

export interface WineFilter {
  search: string
  countryId: string
  regionId: string
  appellationId: string
  style: string
  highlight: string
  priceBand: PriceBand
  /** `mine` = on the user's list, wanted or tried */
  status: 'all' | 'want' | 'tried' | 'mine'
}

export const EMPTY_FILTER: WineFilter = {
  search: '',
  countryId: ALL_FILTER,
  regionId: ALL_FILTER,
  appellationId: ALL_FILTER,
  style: ALL_FILTER,
  highlight: ALL_FILTER,
  priceBand: 'all',
  status: 'all',
}

type Marks = Map<string, WineMark>

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

function inBand(price: number | null, band: PriceBand): boolean {
  if (band === 'all') return true
  if (price === null) return band === 'none'
  if (band === 'under50') return price < 50
  if (band === '50to150') return price >= 50 && price < 150
  if (band === '150to300') return price >= 150 && price < 300
  return band === 'over300' && price >= 300
}

/** Appellation filter value for wines that have none */
export const NO_APPELLATION = 'none'

export function filterWines<T extends ReferenceWineSummary>(
  wines: T[],
  marks: Marks,
  filter: WineFilter,
): T[] {
  const search = normalize(filter.search.trim())
  const is = (wanted: string, value: string | null) => wanted === ALL_FILTER || wanted === value
  return wines.filter((wine) => {
    const status = marks.get(wine.id)?.status
    if (filter.status === 'mine' ? !status : filter.status !== 'all' && filter.status !== status) {
      return false
    }
    return (
      is(filter.countryId, wine.country_id) &&
      is(filter.regionId, wine.region_id) &&
      (filter.appellationId === NO_APPELLATION
        ? wine.appellation_id === null
        : is(filter.appellationId, wine.appellation_id)) &&
      is(filter.style, wine.style) &&
      (filter.highlight === ALL_FILTER || wine.highlights.includes(filter.highlight)) &&
      inBand(wine.price, filter.priceBand) &&
      (!search || normalize(`${wine.producer ?? ''} ${wine.name}`).includes(search))
    )
  })
}

export function sortWines<T extends ReferenceWineSummary>(
  wines: T[],
  marks: Marks,
  sort: WineSort,
): T[] {
  const byName = (a: ReferenceWineSummary, b: ReferenceWineSummary) =>
    a.name.localeCompare(b.name) || (a.producer ?? '').localeCompare(b.producer ?? '')
  return [...wines].sort((a, b) => {
    if (sort === 'priceAsc' || sort === 'priceDesc') {
      if (a.price === null || b.price === null) {
        return Number(a.price === null) - Number(b.price === null) || byName(a, b)
      }
      return (sort === 'priceAsc' ? a.price - b.price : b.price - a.price) || byName(a, b)
    }
    if (sort === 'added') {
      const added = (wine: ReferenceWineSummary) => marks.get(wine.id)?.added_at ?? ''
      return added(b).localeCompare(added(a)) || byName(a, b)
    }
    return byName(a, b)
  })
}

export function triedCount(wines: ReferenceWineSummary[], marks: Marks): number {
  return wines.filter((wine) => marks.get(wine.id)?.status === 'tried').length
}
