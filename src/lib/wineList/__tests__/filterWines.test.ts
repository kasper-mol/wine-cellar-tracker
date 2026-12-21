import { describe, expect, it } from 'vitest'
import { mark, summary } from './listFixtures'
import { EMPTY_FILTER, filterWines, sortWines, triedCount } from '@/lib/wineList/filterWines'
import type { WineFilter } from '@/lib/wineList/filterWines'

const wines = [
  summary({ id: 'a', name: 'Rosé', producer: 'Château Y', price: 50 }),
  summary({ id: 'b', name: 'Barolo', price: 150, highlights: ['Hidden gem'], region_id: 'r1' }),
  summary({ id: 'c', name: 'Chablis', price: null, style: 'white' }),
  summary({ id: 'd', name: 'Amarone', price: 49.99 }),
]
const marks = new Map([
  ['a', mark('a', 'want', '2026-01-01')],
  ['b', mark('b', 'tried', '2026-02-01')],
])
const ids = (over: Partial<WineFilter>) =>
  filterWines(wines, marks, { ...EMPTY_FILTER, ...over }).map((w) => w.id)

describe('filterWines', () => {
  it('passes everything with the empty filter', () => {
    expect(ids({})).toEqual(['a', 'b', 'c', 'd'])
  })

  it('searches producer and name ignoring accents and case', () => {
    expect(ids({ search: 'chateau' })).toEqual(['a'])
    expect(ids({ search: 'ROSE' })).toEqual(['a'])
  })

  it.each([
    ['under50', ['d']],
    ['50to150', ['a']],
    ['150to300', ['b']],
    ['none', ['c']],
  ] as const)('filters price band %s', (priceBand, expected) => {
    expect(ids({ priceBand })).toEqual(expected)
  })

  it('filters by place, style and highlight', () => {
    expect(ids({ regionId: 'r1' })).toEqual(['b'])
    expect(ids({ style: 'white' })).toEqual(['c'])
    expect(ids({ highlight: 'Hidden gem' })).toEqual(['b'])
  })

  it('finds wines without an appellation', () => {
    expect(ids({ appellationId: 'none' })).toEqual(['a', 'b', 'c', 'd'])
  })

  it('filters by mark', () => {
    expect(ids({ status: 'want' })).toEqual(['a'])
    expect(ids({ status: 'tried' })).toEqual(['b'])
    expect(ids({ status: 'mine' })).toEqual(['a', 'b'])
  })
})

describe('sortWines', () => {
  const order = (sort: Parameters<typeof sortWines>[2]) =>
    sortWines(wines, marks, sort).map((w) => w.id)

  it('sorts by name', () => expect(order('name')).toEqual(['d', 'b', 'c', 'a']))
  it('puts wines without a price last, whichever way', () => {
    expect(order('priceAsc')).toEqual(['d', 'a', 'b', 'c'])
    expect(order('priceDesc')).toEqual(['b', 'a', 'd', 'c'])
  })
  it('puts the newest addition first', () => expect(order('added').slice(0, 2)).toEqual(['b', 'a']))
})

describe('triedCount', () => {
  it('counts only tried wines', () => expect(triedCount(wines, marks)).toBe(1))
})
