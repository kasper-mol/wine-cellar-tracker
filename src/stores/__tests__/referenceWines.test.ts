import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mark, summary } from '@/lib/wineList/__tests__/listFixtures'
import { useReferenceWinesStore } from '@/stores/referenceWines'

const mocks = vi.hoisted(() => ({
  fetchReferenceWineSummaries: vi.fn(),
  fetchWineMarks: vi.fn(),
  saveWineMark: vi.fn(),
  deleteWineMark: vi.fn(),
}))
vi.mock('@/services/referenceWines', () => mocks)

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
  mocks.fetchWineMarks.mockResolvedValue([])
  mocks.fetchReferenceWineSummaries.mockResolvedValue([])
  mocks.saveWineMark.mockImplementation(async (m) => ({ ...m, added_at: '2026-03-01' }))
  mocks.deleteWineMark.mockResolvedValue(undefined)
})

describe('reference wines store', () => {
  it('adds an unmarked wine to the want list, then removes it', async () => {
    const store = useReferenceWinesStore()
    await store.toggleWant('a')
    expect(mocks.saveWineMark).toHaveBeenCalledWith(
      expect.objectContaining({ reference_wine_id: 'a', status: 'want' }),
    )
    expect(store.marks.get('a')?.status).toBe('want')
    await store.toggleWant('a')
    expect(mocks.deleteWineMark).toHaveBeenCalledWith('a')
    expect(store.marks.has('a')).toBe(false)
  })

  it('never overwrites a tried wine, even before the marks were loaded', async () => {
    mocks.fetchWineMarks.mockResolvedValue([mark('a', 'tried')])
    const store = useReferenceWinesStore()
    await store.toggleWant('a')
    expect(mocks.saveWineMark).not.toHaveBeenCalled()
    expect(mocks.deleteWineMark).not.toHaveBeenCalled()
  })

  it('ignores a second press while the first is being saved', async () => {
    const store = useReferenceWinesStore()
    await Promise.all([store.toggleWant('a'), store.toggleWant('a')])
    expect(mocks.saveWineMark).toHaveBeenCalledTimes(1)
  })

  it('marks a wanted wine tried with its rating', async () => {
    mocks.fetchWineMarks.mockResolvedValue([mark('a', 'want')])
    const store = useReferenceWinesStore()
    await store.markTried('a', { rating: 88, notes: null, date_tried: '2026-03-01' })
    expect(store.marks.get('a')).toMatchObject({ status: 'tried', rating: 88 })
  })

  it('keeps the old mark when saving fails', async () => {
    mocks.saveWineMark.mockRejectedValue(new Error('offline'))
    const store = useReferenceWinesStore()
    await expect(store.toggleWant('a')).rejects.toThrow('offline')
    expect(store.marks.has('a')).toBe(false)
  })

  it('gives the wines of a place, dropping ones that are gone', async () => {
    const store = useReferenceWinesStore()
    mocks.fetchReferenceWineSummaries.mockResolvedValueOnce([
      summary({ id: 'a', region_id: 'r1' }),
      summary({ id: 'b', region_id: 'r1' }),
    ])
    await store.loadScope({ regionId: 'r1' })
    expect(store.winesFor({ regionId: 'r1' })).toHaveLength(2)
    mocks.fetchReferenceWineSummaries.mockResolvedValueOnce([summary({ id: 'b', region_id: 'r1' })])
    await store.loadScope({ regionId: 'r1' })
    expect(store.winesFor({ regionId: 'r1' }).map((w) => w.id)).toEqual(['b'])
  })

  it('empties on reset and ignores a load still under way', async () => {
    let finish!: (rows: unknown[]) => void
    mocks.fetchReferenceWineSummaries.mockReturnValueOnce(new Promise((r) => (finish = r)))
    const store = useReferenceWinesStore()
    await store.toggleWant('a')
    const loading = store.loadAll()
    store.reset()
    finish([summary({ id: 'a' })])
    await loading
    expect(store.marks.size).toBe(0)
    expect(store.allWines).toEqual([])
  })
})
