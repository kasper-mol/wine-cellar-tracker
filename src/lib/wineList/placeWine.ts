import { APPELLATION_ALIASES, REGION_ALIASES } from '@/content/wineListPlaces'
import type { SheetWine } from '@/lib/wineList/parseSheet'

export interface PlaceCatalog {
  countries: { id: string; name: string }[]
  regions: { id: string; name: string; country_id: string }[]
  appellations: { id: string; name: string; region_id: string | null }[]
}

export interface Placement {
  country_id: string | null
  region_id: string | null
  appellation_id: string | null
}

const SUFFIX = /\s+(docg|doca|doc|doq|do|aoc|aop|igt|igp)$/

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

/** Without bracketed text and the legal class written before or after the name */
function bare(value: string): string {
  return normalize(value.replace(/\([^)]*\)/g, ' '))
    .replace(SUFFIX, '')
    .replace(/^do(ca|q)?\s+/, '')
}

const aliases = new Map(
  Object.entries(APPELLATION_ALIASES).map(([from, to]) => [normalize(from), to]),
)

/** Names to try, most specific first */
function candidates(appellation: string): string[] {
  const full = normalize(appellation)
  const short = bare(appellation)
  const names = [full, short]
  const alias = aliases.get(full) ?? aliases.get(short)
  if (alias) names.unshift(normalize(alias))
  const premier = /^(.*?)\s+(1er|premier) cru\b/.exec(short)
  if (premier) names.push(`${premier[1]} premier cru`, premier[1]!)
  const grand = /^(.*?)\s+grand cru\b/.exec(short)
  if (grand) names.push(`${grand[1]} grand cru`, grand[1]!)
  return names
}

export function placeWine(wine: SheetWine, catalog: PlaceCatalog): Placement {
  const country = catalog.countries.find((c) => normalize(c.name) === normalize(wine.country))
  if (!country) return { country_id: null, region_id: null, appellation_id: null }

  const regions = catalog.regions.filter((r) => r.country_id === country.id)
  const alias = wine.region === null ? undefined : REGION_ALIASES[wine.region]
  const regionName = alias === undefined ? wine.region : alias
  const region = regionName
    ? regions.find((r) => normalize(r.name) === normalize(regionName))
    : undefined

  const regionIds = new Set(region ? [region.id] : regions.map((r) => r.id))
  const inScope = catalog.appellations.filter((a) => a.region_id && regionIds.has(a.region_id))
  let appellation: (typeof inScope)[number] | undefined
  for (const name of wine.appellation ? candidates(wine.appellation) : []) {
    appellation = inScope.find((a) => normalize(a.name) === name || bare(a.name) === name)
    if (appellation) break
  }
  // Where one appellation covers the whole region (Mosel, Champagne), a village or vineyard is in it
  if (!appellation && region) {
    appellation = inScope.find((a) => bare(a.name) === normalize(region.name))
  }

  return {
    country_id: country.id,
    region_id: region?.id ?? appellation?.region_id ?? null,
    appellation_id: appellation?.id ?? null,
  }
}
