import { diceSimilarity } from '@/lib/foodTagMatcher'
import type { ReferenceWineSummary } from '@/types/referenceWines'

const MIN_NAME_SIMILARITY = 0.75

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim()
}

/** Equal, or one written out in full around the other ("Bruno Clair", "Domaine Bruno Clair") */
function sameProducer(a: string, b: string): boolean {
  if (!a || !b) return false
  return ` ${a} `.includes(` ${b} `) || ` ${b} `.includes(` ${a} `)
}

/** The list wine a cellar bottle most likely is, if any is close enough to ask about */
export function matchCellarWine(
  bottle: { producer: string; name: string },
  wines: ReferenceWineSummary[],
): ReferenceWineSummary | null {
  const producer = normalize(bottle.producer)
  const name = normalize(bottle.name)
  let best: ReferenceWineSummary | null = null
  let bestScore = MIN_NAME_SIMILARITY
  for (const wine of wines) {
    if (!sameProducer(producer, normalize(wine.producer ?? ''))) continue
    const score = diceSimilarity(name, normalize(wine.name))
    if (score >= bestScore) {
      best = wine
      bestScore = score
    }
  }
  return best
}
