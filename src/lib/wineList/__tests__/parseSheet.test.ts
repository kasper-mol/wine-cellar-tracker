import { describe, expect, it } from 'vitest'
import { parseSheets, wineKey } from '@/lib/wineList/parseSheet'

const header = [
  'Producer',
  'Wine',
  'Type',
  'Price',
  'Highlights',
  'Price checked',
  'Appellation',
  'Buy link (URL)',
]
const sheet = (row: unknown[]) => [{ name: 'France', rows: [['France'], header, row] }]
const fields = (row: unknown[]) => parseSheets(sheet(row)).wines[0]?.fields

describe('parseSheets', () => {
  it('maps a row', () => {
    const [wine] = parseSheets(
      sheet([
        ' Domaine X ',
        'Cuvée',
        'Sweet',
        '8.6',
        'Well reviewed · Great value',
        46323,
        'Maury',
        'javascript:alert(1)',
      ]),
    ).wines
    expect(wine?.country).toBe('France')
    expect(wine?.id).toBeNull()
    expect(wine?.appellation).toBe('Maury')
    expect(wine?.fields).toMatchObject({
      producer: 'Domaine X',
      name: 'Cuvée',
      style: 'dessert',
      price: 8.6,
      highlights: ['Well reviewed', 'Great value'],
      price_checked: '2026-10-28',
      buy_url: null,
      source_appellation: 'Maury',
    })
  })

  it('accepts a Date for price checked', () => {
    const date = new Date(Date.UTC(2026, 9, 28))
    expect(fields(['P', 'W', 'Red', 10, '', date])?.price_checked).toBe('2026-10-28')
  })

  it('leaves blank cells empty', () => {
    expect(fields(['P', 'W'])).toMatchObject({
      price: null,
      style: null,
      highlights: [],
      price_checked: null,
      buy_url: null,
    })
  })

  it('gives every row the same field keys', () => {
    const full = fields(['P', 'W', 'Red', 1, 'Hidden gem', 46323, 'A', 'https://example.com/w'])
    expect(Object.keys(fields(['P', 'W']) ?? {})).toEqual(Object.keys(full ?? {}))
    expect(full?.buy_url).toBe('https://example.com/w')
  })

  it('reads the ID and Country columns of an exported file', () => {
    const { wines } = parseSheets([
      {
        name: 'Wines',
        rows: [
          ['ID', 'Country', 'Producer', 'Wine', 'Region'],
          ['abc', 'Italy', 'P', 'W', 'Piedmont'],
        ],
      },
    ])
    expect(wines[0]).toMatchObject({ id: 'abc', country: 'Italy', region: 'Piedmont' })
  })

  it('skips sheets without a header row and empty rows', () => {
    const result = parseSheets([
      { name: 'Overview', rows: [['My Wine Bucket List'], ['Wines', 'Tried']] },
      { name: 'France', rows: [header, [], [null, '']] },
    ])
    expect(result).toEqual({ wines: [], errors: [] })
  })

  it('reports a row with a producer but no wine name', () => {
    expect(parseSheets(sheet(['P', ''])).errors).toEqual([
      { sheet: 'France', row: 3, message: 'Wine name is missing' },
    ])
  })
})

describe('wineKey', () => {
  it('ignores case, accents and spacing', () => {
    expect(wineKey('Château  Y', 'Rosé', null)).toBe(wineKey('chateau y ', 'rose', ''))
  })
})
