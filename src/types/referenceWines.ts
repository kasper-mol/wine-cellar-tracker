export type ReferenceWineStyle =
  | 'red'
  | 'white'
  | 'rosé'
  | 'sparkling'
  | 'dessert'
  | 'fortified'
  | 'orange'

export interface ReferenceWine {
  id: string
  name: string
  producer: string | null
  varietal: string | null
  vintage: number | null
  style: ReferenceWineStyle | null
  description: string | null
  why_notable: string | null
  country_id: string | null
  region_id: string | null
  appellation_id: string | null
  image_url: string | null
  vivino_link: string | null
  price: number | null
  price_status: string | null
  /** yyyy-mm-dd */
  price_checked: string | null
  shop_name: string | null
  buy_url: string | null
  buy_vintage: string | null
  highlights: string[]
  style_detail: string | null
  why_producer: string | null
  vintage_notes: string | null
  /** Place as written in the spreadsheet, shown when the linked entry is hidden or missing */
  source_region: string | null
  source_appellation: string | null
  /** Fields changed in the app; a re-import does not overwrite these without being told */
  edited_fields: string[]
  created_at: string
  updated_at: string
}

export type ReferenceWineSummary = Pick<
  ReferenceWine,
  | 'id'
  | 'name'
  | 'producer'
  | 'style'
  | 'price'
  | 'highlights'
  | 'why_notable'
  | 'country_id'
  | 'region_id'
  | 'appellation_id'
  | 'source_region'
  | 'source_appellation'
  | 'created_at'
>

export type ReferenceWineWrite = Partial<Omit<ReferenceWine, 'created_at' | 'updated_at'>> & {
  name: string
}

export type WineMarkStatus = 'want' | 'tried'

export interface WineMark {
  reference_wine_id: string
  status: WineMarkStatus
  /** 1 to 100, as in the cellar */
  rating: number | null
  notes: string | null
  date_tried: string | null
  added_at: string
}

export type WineScope = { countryId: string } | { regionId: string } | { appellationId: string }
