/**
 * Lists the spreadsheet places the app has no entry for.
 * npx tsx scripts/wine-list/places-report.mts <file.xlsx> <catalog.json>
 */
import { readFileSync } from 'node:fs'
import readXlsxFile from 'read-excel-file/node'
import { parseSheets } from '../../src/lib/wineList/parseSheet'
import { placeWine, type PlaceCatalog } from '../../src/lib/wineList/placeWine'

const [file, catalogFile] = process.argv.slice(2)
if (!file || !catalogFile) throw new Error('usage: places-report.mts <file.xlsx> <catalog.json>')

const catalog = JSON.parse(readFileSync(catalogFile, 'utf8')) as PlaceCatalog
const sheets = (await readXlsxFile(file)).map((s) => ({ name: s.sheet, rows: s.data }))
const { wines, errors } = parseSheets(sheets)

const count = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1)
const regions = new Map<string, number>()
const appellations = new Map<string, number>()
let placed = 0
for (const wine of wines) {
  const placement = placeWine(wine, catalog)
  if (placement.appellation_id) placed += 1
  else count(appellations, `${wine.country} | ${wine.region} | ${wine.appellation}`)
  if (!placement.region_id) count(regions, `${wine.country} | ${wine.region}`)
}

console.log(`${wines.length} wines, ${errors.length} errors, ${placed} with appellation`)
console.log('\nWITHOUT REGION')
for (const [key, n] of [...regions].sort()) console.log(`${n}\t${key}`)
console.log('\nWITHOUT APPELLATION')
for (const [key, n] of [...appellations].sort()) console.log(`${n}\t${key}`)
