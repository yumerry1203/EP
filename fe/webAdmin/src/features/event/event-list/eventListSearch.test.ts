import type { EventStatusFilterKey } from '@/entities/event/eventStatusFilter'

import { buildEventSearchRequest, defaultEventListSearchRequest } from './eventListSearch'

describe('buildEventSearchRequest — searchList 전송', () => {
  const base = { keyword: '', keywordSelect: 'EVENT_TITLE' as const, checkedStatus: [] as EventStatusFilterKey[] }

  it('키워드 없으면 searchList 미설정', () => {
    const req = buildEventSearchRequest({ ...base })
    expect(req.searchList).toBeUndefined()
  })

  it('공백 키워드 — searchList 미설정', () => {
    const req = buildEventSearchRequest({ ...base, keyword: '   ' })
    expect(req.searchList).toBeUndefined()
  })

  it('EVENT_CODE → searchKey EVENT_CODE, searchType E', () => {
    const req = buildEventSearchRequest({ ...base, keyword: 'E0000173', keywordSelect: 'EVENT_CODE' })
    expect(req.searchList).toEqual([
      { searchKey: 'EVENT_CODE', searchValue: 'E0000173', searchType: 'E' },
    ])
    expect((req as Record<string, unknown>).eventCode).toBeUndefined()
  })

  it('EVENT_TITLE → searchKey EVENT_TITLE, searchType L', () => {
    const req = buildEventSearchRequest({ ...base, keyword: '워크샵', keywordSelect: 'EVENT_TITLE' })
    expect(req.searchList).toEqual([
      { searchKey: 'EVENT_TITLE', searchValue: '워크샵', searchType: 'L' },
    ])
    expect((req as Record<string, unknown>).eventTitle).toBeUndefined()
  })

  it('progressStatusList — all 제외', () => {
    const req = buildEventSearchRequest({ ...base, checkedStatus: ['all', 'P', 'C'] as EventStatusFilterKey[] })
    expect(req.progressStatusList).toEqual(['P', 'C'])
  })

  it('날짜 전달 시 searchStartDate/searchEndDate 포맷 yyyyMMdd', () => {
    const req = buildEventSearchRequest({
      ...base,
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
    })
    expect(req.searchStartDate).toBe('20260101')
    expect(req.searchEndDate).toBe('20261231')
  })
})

describe('defaultEventListSearchRequest', () => {
  it('pageNum·pageSize 포함, searchList 없음', () => {
    const req = defaultEventListSearchRequest(new Date('2026-06-01'))
    expect(req.pageNum).toBe(1)
    expect(req.pageSize).toBeGreaterThan(0)
    expect(req.searchList).toBeUndefined()
  })
})
