import type { EventStatusFilterKey } from '@/entities/event/eventStatusFilter'

import { buildSelectEventPopupSearchRequest, selectEventPopupListBase } from './selectEventPopupSearch'

describe('selectEventPopupListBase', () => {
  it('기본값: pageNum 1, pageSize DEFAULT_PAGE_SIZE, targetClientNo 없음', () => {
    const req = selectEventPopupListBase()
    expect(req.pageNum).toBe(1)
    expect(req.pageSize).toBeGreaterThan(0)
    expect(req.targetClientNo).toBeUndefined()
  })

  it('targetClientNo 전달 시 포함', () => {
    const req = selectEventPopupListBase(100084)
    expect(req.targetClientNo).toBe(100084)
  })

  it('targetClientNo null/undefined 전달 시 미포함', () => {
    expect(selectEventPopupListBase(undefined).targetClientNo).toBeUndefined()
  })
})

describe('buildSelectEventPopupSearchRequest', () => {
  const emptyStatus: EventStatusFilterKey[] = []

  it('키워드 없으면 searchList 미설정', () => {
    const req = buildSelectEventPopupSearchRequest('', 'EVENT_TITLE', emptyStatus)
    expect(req.searchList).toBeUndefined()
  })

  it('공백만 있으면 searchList 미설정', () => {
    const req = buildSelectEventPopupSearchRequest('   ', 'EVENT_CODE', emptyStatus)
    expect(req.searchList).toBeUndefined()
  })

  it('EVENT_CODE → searchKey EVENT_CODE, searchType E', () => {
    const req = buildSelectEventPopupSearchRequest('E0000173', 'EVENT_CODE', emptyStatus)
    expect(req.searchList).toEqual([{ searchKey: 'EVENT_CODE', searchValue: 'E0000173', searchType: 'E' }])
  })

  it('EVENT_CODE 8자 초과 시 8자로 truncate', () => {
    const req = buildSelectEventPopupSearchRequest('E0000173LONG', 'EVENT_CODE', emptyStatus)
    expect(req.searchList![0].searchValue).toHaveLength(8)
    expect(req.searchList![0].searchValue).toBe('E0000173')
  })

  it('EVENT_TITLE → searchKey EVENT_TITLE, searchType L', () => {
    const req = buildSelectEventPopupSearchRequest('신입생 오리엔테이션', 'EVENT_TITLE', emptyStatus)
    expect(req.searchList).toEqual([
      { searchKey: 'EVENT_TITLE', searchValue: '신입생 오리엔테이션', searchType: 'L' },
    ])
  })

  it('EVENT_TITLE 30자 초과 시 30자로 truncate', () => {
    const longTitle = 'A'.repeat(35)
    const req = buildSelectEventPopupSearchRequest(longTitle, 'EVENT_TITLE', emptyStatus)
    expect(req.searchList![0].searchValue).toHaveLength(30)
  })

  it('progressStatusList — all 제외하고 실제 상태만', () => {
    const req = buildSelectEventPopupSearchRequest('', 'EVENT_TITLE', ['all', 'P', 'IP'] as EventStatusFilterKey[])
    expect(req.progressStatusList).toEqual(['P', 'IP'])
  })

  it('targetClientNo 전달 시 포함', () => {
    const req = buildSelectEventPopupSearchRequest('test', 'EVENT_TITLE', emptyStatus, 100084)
    expect(req.targetClientNo).toBe(100084)
  })

  it('날짜 전달 시 searchStartDate/searchEndDate 포맷 yyyyMMdd', () => {
    const req = buildSelectEventPopupSearchRequest(
      '',
      'EVENT_TITLE',
      emptyStatus,
      undefined,
      new Date('2026-06-01'),
      new Date('2026-06-30'),
    )
    expect(req.searchStartDate).toBe('20260601')
    expect(req.searchEndDate).toBe('20260630')
  })
})
