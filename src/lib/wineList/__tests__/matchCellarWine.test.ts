import { describe, expect, it } from 'vitest'
import { summary } from './listFixtures'
import { matchCellarWine } from '@/lib/wineList/matchCellarWine'

const wines = [
  summary({ id: 'a', producer: 'Domaine Bruno Clair', name: 'Marsannay Les Vaudenelles' }),
  summary({ id: 'b', producer: 'Domaine Bruno Clair', name: 'Marsannay Les Longeroies' }),
  summary({ id: 'c', producer: 'Château Roux', name: 'Cuvée Rosé' }),
]
const match = (producer: string, name: string) => matchCellarWine({ producer, name }, wines)?.id

describe('matchCellarWine', () => {
  it('matches the same producer and name', () => {
    expect(match('Domaine Bruno Clair', 'Marsannay Les Vaudenelles')).toBe('a')
  })
  it('ignores accents, case and a shorter producer name', () => {
    expect(match('roux', 'cuvee rose')).toBe('c')
    expect(match('Bruno Clair', 'MARSANNAY LES LONGEROIES')).toBe('b')
  })
  it('does not match another producer', () => {
    expect(match('Domaine Fourrier', 'Marsannay Les Vaudenelles')).toBeUndefined()
    expect(match('Rou', 'Cuvée Rosé')).toBeUndefined()
  })
  it('does not match without a producer', () => {
    expect(match('', 'Marsannay Les Vaudenelles')).toBeUndefined()
  })
  it('does not match another wine of the producer', () => {
    expect(match('Domaine Bruno Clair', 'Gevrey-Chambertin')).toBeUndefined()
  })
})
