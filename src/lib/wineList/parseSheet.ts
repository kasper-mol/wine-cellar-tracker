import type { ReferenceWineStyle, ReferenceWineWrite } from '@/types/referenceWines'

export interface SheetWine {
  id: string | null
  country: string
  region: string | null
  appellation: string | null
  fields: Omit<
    ReferenceWineWrite,
    'id' | 'country_id' | 'region_id' | 'appellation_id' | 'edited_fields'
  >
}

export interface Sheet {
  name: string
  rows: unknown[][]
}

export interface SheetError {
  sheet: string
  row: number
  message: string
}

const STYLES: Record<string, ReferenceWineStyle> = {
  red: 'red',
  white: 'white',
  rosé: 'rosé',
  sparkling: 'sparkling',
  sweet: 'dessert',
  dessert: 'dessert',
  fortified: 'fortified',
  orange: 'orange',
}

function text(value: unknown): string | null {
  if (value === null || value === undefined) return null
  return String(value).trim() || null
}

function price(value: unknown): number | null {
  const raw = text(value)
  if (raw === null) return null
  const parsed = Number(raw.replace(',', '.'))
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : null
}

/** A date cell arrives as a Date, or as Excel's day count when it is not formatted as a date. */
function isoDate(value: unknown): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10)
  }
  const raw = text(value)
  if (raw === null) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  const serial = Number(raw)
  if (!Number.isFinite(serial) || serial <= 0) return null
  // 25569 is the day count of 1970-01-01
  return new Date((Math.floor(serial) - 25569) * 86_400_000).toISOString().slice(0, 10)
}

function webLink(value: unknown): string | null {
  const raw = text(value)
  return raw && /^https?:\/\//i.test(raw) ? raw : null
}

function normalizeKeyPart(value: string | null): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Identifies a wine that has no ID yet: the same bottling written slightly differently. */
export function wineKey(
  producer: string | null,
  name: string,
  appellation: string | null,
): string {
  return [producer, name, appellation].map(normalizeKeyPart).join('|')
}

export function parseSheets(sheets: Sheet[]): { wines: SheetWine[]; errors: SheetError[] } {
  const wines: SheetWine[] = []
  const errors: SheetError[] = []

  for (const sheet of sheets) {
    const headerIndex = sheet.rows.findIndex((row) => {
      const cells = row.map(text)
      return cells.includes('Producer') && cells.includes('Wine')
    })
    // Sheets without a wine table, such as an overview, are not an error
    if (headerIndex === -1) continue

    const columns = new Map<string, number>()
    sheet.rows[headerIndex]?.forEach((cell, index) => {
      const title = text(cell)
      if (title) columns.set(title, index)
    })

    sheet.rows.slice(headerIndex + 1).forEach((row, offset) => {
      const cell = (title: string): unknown => {
        const index = columns.get(title)
        return index === undefined ? null : row[index]
      }
      const producer = text(cell('Producer'))
      const name = text(cell('Wine'))
      if (!name) {
        if (producer) {
          errors.push({
            sheet: sheet.name,
            row: headerIndex + offset + 2,
            message: 'Wine name is missing',
          })
        }
        return
      }

      const region = text(cell('Region'))
      const appellation = text(cell('Appellation'))
      wines.push({
        id: text(cell('ID')),
        country: text(cell('Country')) ?? sheet.name,
        region,
        appellation,
        fields: {
          producer,
          name,
          style: STYLES[text(cell('Type'))?.toLowerCase() ?? ''] ?? null,
          price: price(cell('Price')),
          shop_name: text(cell('Where to buy')),
          buy_vintage: text(cell('Buy vintage')),
          varietal: text(cell('Grapes')),
          highlights: (text(cell('Highlights')) ?? '')
            .split('·')
            .map((part) => part.trim())
            .filter(Boolean),
          style_detail: text(cell('Style (detail)')),
          why_notable: text(cell('Why this wine')),
          why_producer: text(cell('Why the producer matters')),
          vintage_notes: text(cell('Vintage notes')),
          price_status: text(cell('Price status')),
          price_checked: isoDate(cell('Price checked')),
          buy_url: webLink(cell('Buy link (URL)')),
          source_region: region,
          source_appellation: appellation,
        },
      })
    })
  }

  return { wines, errors }
}
