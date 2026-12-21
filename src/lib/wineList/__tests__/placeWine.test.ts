import { describe, expect, it } from 'vitest'
import { catalog, sheetWine } from './listFixtures'
import { placeWine } from '@/lib/wineList/placeWine'

const place = (appellation: string, region: string | null = null, country = 'France') =>
  placeWine(sheetWine({ country, region, appellation }), catalog)

describe('placeWine', () => {
  it.each([
    ['Chablis 1er Cru Les Lys', 'chablis-1er'],
    ['Rully 1er Cru La Pucelle', 'rully'],
    ['Alsace', 'alsace'],
    ['Chablis AOC (Fourchaume)', 'chablis'],
  ])('places %s', (name, id) => {
    expect(place(name).appellation_id).toBe(id)
  })

  it('keeps the region when the appellation is unknown', () => {
    expect(place('Maury area', 'Chablis & Grand Auxerrois')).toEqual({
      country_id: 'fr',
      region_id: 'cha',
      appellation_id: null,
    })
  })

  it('takes the region from the appellation for a mixed group', () => {
    expect(place('Rully', 'Burgundy-adjacent & Crémants gap-fill').region_id).toBe('chal')
  })

  it('maps a spreadsheet region name to the app region', () => {
    expect(place('Unknown', 'Chablis & Grand Auxerrois').region_id).toBe('cha')
  })

  it('falls back to the appellation that shares the region name', () => {
    expect(place('Turckheim (Sommerberg)', 'Alsace').appellation_id).toBe('alsace')
    expect(place('Irancy', 'Chablis & Grand Auxerrois').appellation_id).toBeNull()
  })

  it('does not match an appellation of another country', () => {
    expect(place('Alsace', null, 'Italy').appellation_id).toBeNull()
  })
})
