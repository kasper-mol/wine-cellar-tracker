import type { Confidence, PhaseNow } from '@/types/drinkingWindow'

/** Each phase differs in both hue and lightness so it reads at a glance:
 * hold is mid stone, ready soon is bottle green, at peak is claret, drink up
 * is gold, past prime is dark stone — far enough from hold's lightness that
 * the two don't blur together on a thin timeline bar. */
export const PHASE_COLOR: Record<PhaseNow, string> = {
  Hold: '#b3a699', // stone-400
  Approachable: '#6b7850', // green-500
  'At peak': '#7a2232', // claret-600
  'Mature — drink up': '#96692a', // gold-600
  'Past prime': '#544940', // stone-700
}

/** Tag background + text classes — each pairing is at least 5.5:1. */
export const PHASE_TAG_CLASS: Record<PhaseNow, string> = {
  Hold: 'bg-stone-200 text-stone-800',
  Approachable: 'bg-green-100 text-green-700',
  'At peak': 'bg-claret-100 text-claret-700',
  'Mature — drink up': 'bg-gold-100 text-gold-700',
  'Past prime': 'bg-card text-text-3 shadow-[inset_0_0_0_1px_hsl(var(--border))]',
}

export const PHASE_DOT_CLASS: Record<PhaseNow, string> = {
  Hold: 'bg-stone-400',
  Approachable: 'bg-green-500',
  'At peak': 'bg-primary',
  'Mature — drink up': 'bg-gold-600',
  'Past prime': 'bg-stone-700',
}

/** Display labels — the PhaseNow union itself is unchanged. */
export const PHASE_LABEL: Record<PhaseNow, string> = {
  Hold: 'Hold',
  Approachable: 'Ready soon',
  'At peak': 'At peak',
  'Mature — drink up': 'Drink up',
  'Past prime': 'Past prime',
}

export const PHASE_TITLE: Record<PhaseNow, string> = {
  Hold: 'Too young — let it rest.',
  Approachable: 'Drinkable but not yet at its best.',
  'At peak': 'Prime drinking window.',
  'Mature — drink up': 'Past peak — drink soon before it fades.',
  'Past prime': 'Likely over the hill.',
}

export const CONFIDENCE_TITLE: Record<Confidence, string> = {
  High: 'High — based on a published critic window for this specific wine.',
  Medium: 'Medium — based on a regional vintage rating or formula with score data.',
  Low: 'Low — formula only, no vintage score available, or this appellation has high natural variability (Grand Cru, predikat wines). Treat the dates as a rough guide only.',
}

/** The phases that mean "drink this now". */
export const READY_PHASES: PhaseNow[] = ['At peak', 'Mature — drink up']

export const PHASE_ORDER: PhaseNow[] = [
  'Hold',
  'Approachable',
  'At peak',
  'Mature — drink up',
  'Past prime',
]
