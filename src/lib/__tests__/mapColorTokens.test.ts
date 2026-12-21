import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(path, 'utf8')

/** The maps read CSS variables by name at runtime, so a removed one fails without any error. */
describe('wine map colour tokens', () => {
  it('are all declared in main.css', () => {
    const css = read('src/assets/main.css')
    const sources = [
      read('src/components/WineCountries/wineMapDisplay.vue'),
      read('src/lib/wineMapOverlay.ts'),
    ].join('\n')
    const tokens = [...new Set(sources.match(/--(map-claret|accent|neutral|water)-\d{3}/g))]

    expect(tokens.length).toBeGreaterThan(0)
    expect(tokens.filter((token) => !css.includes(`${token}:`))).toEqual([])
  })
})
