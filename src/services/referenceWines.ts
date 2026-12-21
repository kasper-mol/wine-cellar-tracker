import type { PostgrestError } from '@supabase/supabase-js'
import { getSupabaseClient, throwIfError } from '@/lib/supabase'
import type {
  ReferenceWine,
  ReferenceWineSummary,
  ReferenceWineWrite,
  WineMark,
  WineScope,
} from '@/types/referenceWines'

/** The most rows one request returns */
const PAGE_SIZE = 1000
const WRITE_BATCH = 200

const SUMMARY_COLUMNS =
  'id, name, producer, style, price, highlights, why_notable, country_id, region_id, appellation_id, source_region, source_appellation, created_at'
const MARK_COLUMNS = 'reference_wine_id, status, rating, notes, date_tried, added_at'

async function fetchPages<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown; error: PostgrestError | null }>,
): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1)
    throwIfError(error)
    const batch = (data ?? []) as T[]
    rows.push(...batch)
    if (batch.length < PAGE_SIZE) return rows
  }
}

function scopeColumn(scope: WineScope): [string, string] {
  if ('countryId' in scope) return ['country_id', scope.countryId]
  if ('regionId' in scope) return ['region_id', scope.regionId]
  return ['appellation_id', scope.appellationId]
}

export async function fetchReferenceWineSummaries(
  scope?: WineScope,
): Promise<ReferenceWineSummary[]> {
  const db = getSupabaseClient()
  return fetchPages<ReferenceWineSummary>((from, to) => {
    let query = db.from('reference_wines').select(SUMMARY_COLUMNS)
    if (scope) query = query.eq(...scopeColumn(scope))
    // id breaks ties, so paging cannot skip or repeat rows that share a name
    return query.order('name').order('id').range(from, to)
  })
}

export async function fetchAllReferenceWines(): Promise<ReferenceWine[]> {
  const db = getSupabaseClient()
  return fetchPages<ReferenceWine>((from, to) =>
    db.from('reference_wines').select('*').order('name').order('id').range(from, to),
  )
}

export async function fetchReferenceWine(id: string): Promise<ReferenceWine> {
  const db = getSupabaseClient()
  const { data, error } = await db.from('reference_wines').select('*').eq('id', id).single()
  throwIfError(error)
  return data as ReferenceWine
}

/** Every row of one call must carry the same keys: a batch upsert nulls what a row leaves out. */
export async function upsertReferenceWines(rows: ReferenceWineWrite[]): Promise<void> {
  const db = getSupabaseClient()
  for (let i = 0; i < rows.length; i += WRITE_BATCH) {
    const { error } = await db
      .from('reference_wines')
      .upsert(rows.slice(i, i + WRITE_BATCH), { onConflict: 'id', defaultToNull: false })
    throwIfError(error)
  }
}

export async function updateReferenceWine(
  id: string,
  patch: Partial<ReferenceWineWrite>,
): Promise<ReferenceWine> {
  const db = getSupabaseClient()
  const { data, error } = await db
    .from('reference_wines')
    .update(patch)
    .eq('id', id)
    .select()
    .single()
  throwIfError(error)
  return data as ReferenceWine
}

export async function deleteReferenceWines(ids: string[]): Promise<void> {
  const db = getSupabaseClient()
  for (let i = 0; i < ids.length; i += WRITE_BATCH) {
    const { error } = await db
      .from('reference_wines')
      .delete()
      .in('id', ids.slice(i, i + WRITE_BATCH))
    throwIfError(error)
  }
}

export async function fetchWineMarks(): Promise<WineMark[]> {
  const db = getSupabaseClient()
  return fetchPages<WineMark>((from, to) =>
    db.from('user_reference_wines').select(MARK_COLUMNS).order('reference_wine_id').range(from, to),
  )
}

export async function saveWineMark(mark: Omit<WineMark, 'added_at'>): Promise<WineMark> {
  const db = getSupabaseClient()
  const { data, error } = await db
    .from('user_reference_wines')
    .upsert(mark, { onConflict: 'user_id,reference_wine_id' })
    .select(MARK_COLUMNS)
    .single()
  throwIfError(error)
  return data as WineMark
}

export async function deleteWineMark(wineId: string): Promise<void> {
  const db = getSupabaseClient()
  const { error } = await db.from('user_reference_wines').delete().eq('reference_wine_id', wineId)
  throwIfError(error)
}
