import { describe, expect, it } from '@jest/globals'

import { DEFAULT_MEMBER_LIST_FILTER, type MemberListFilterValues } from '@/features/event/participantFilter'

import { buildParticipantSearchList, mapFilterToHookParams } from './participantFilter.utils'

describe('mapFilterToHookParams', () => {
  it('빈 필터(기본값)는 빈 객체를 반환한다', () => {
    expect(mapFilterToHookParams(DEFAULT_MEMBER_LIST_FILTER)).toEqual({})
  })

  it("assignment 'all' 은 미전송 (서버 전체 조회)", () => {
    const filter: MemberListFilterValues = { ...DEFAULT_MEMBER_LIST_FILTER, assignment: 'all' }
    expect(mapFilterToHookParams(filter)).toEqual({})
  })

  it('assignment 단일 선택은 assignmentStatusList 배열 1개로 전송', () => {
    const filter: MemberListFilterValues = { ...DEFAULT_MEMBER_LIST_FILTER, assignment: ['N'] }
    expect(mapFilterToHookParams(filter)).toEqual({ assignmentStatusList: ['N'] })
  })

  it('assignment 다중 선택은 assignmentStatusList 배열로 OR 결합 전송', () => {
    const filter: MemberListFilterValues = { ...DEFAULT_MEMBER_LIST_FILTER, assignment: ['N', 'T'] }
    expect(mapFilterToHookParams(filter)).toEqual({ assignmentStatusList: ['N', 'T'] })
  })

  it("eventRole 'all'·null 은 미전송", () => {
    expect(mapFilterToHookParams({ ...DEFAULT_MEMBER_LIST_FILTER, eventRole: 'all' })).toEqual({})
    expect(mapFilterToHookParams({ ...DEFAULT_MEMBER_LIST_FILTER, eventRole: null })).toEqual({})
  })

  it("eventRole 구체 값은 그대로 전송", () => {
    expect(mapFilterToHookParams({ ...DEFAULT_MEMBER_LIST_FILTER, eventRole: 'O' })).toEqual({
      eventRole: 'O',
    })
  })

  it("gender 'all'·null 은 미전송, 구체 값은 그대로", () => {
    expect(mapFilterToHookParams({ ...DEFAULT_MEMBER_LIST_FILTER, gender: 'all' })).toEqual({})
    expect(mapFilterToHookParams({ ...DEFAULT_MEMBER_LIST_FILTER, gender: null })).toEqual({})
    expect(mapFilterToHookParams({ ...DEFAULT_MEMBER_LIST_FILTER, gender: 'M' })).toEqual({ gender: 'M' })
  })

  it('officePosition / officeDuty 빈 문자열은 미전송, 값 있으면 그대로', () => {
    expect(mapFilterToHookParams({ ...DEFAULT_MEMBER_LIST_FILTER, officePosition: '' })).toEqual({})
    expect(
      mapFilterToHookParams({ ...DEFAULT_MEMBER_LIST_FILTER, officePosition: 'CEO', officeDuty: 'MGR' }),
    ).toEqual({ officePosition: 'CEO', officeDuty: 'MGR' })
  })

  it('organizationIds 단일 선택은 orgnzNo 숫자로 전송', () => {
    expect(
      mapFilterToHookParams({ ...DEFAULT_MEMBER_LIST_FILTER, organizationIds: ['100839'] }),
    ).toEqual({ orgnzNo: 100839 })
  })

  it('organizationIds 다중 선택은 미전송 (OpenAPI 단일만 지원·응답 DTO orgnzNo 없음)', () => {
    expect(
      mapFilterToHookParams({
        ...DEFAULT_MEMBER_LIST_FILTER,
        organizationIds: ['100839', '100840'],
      }),
    ).toEqual({})
  })

  it('organizationIds 빈 배열은 미전송', () => {
    expect(mapFilterToHookParams({ ...DEFAULT_MEMBER_LIST_FILTER, organizationIds: [] })).toEqual({})
  })

  it('복합 필터를 정확히 합성한다', () => {
    const filter: MemberListFilterValues = {
      assignment: ['N', 'T'],
      eventRole: 'O',
      gender: 'M',
      organizationIds: ['100839'],
      officePosition: 'CEO',
      officeDuty: 'MGR',
    }
    expect(mapFilterToHookParams(filter)).toEqual({
      assignmentStatusList: ['N', 'T'],
      eventRole: 'O',
      gender: 'M',
      officePosition: 'CEO',
      officeDuty: 'MGR',
      orgnzNo: 100839,
    })
  })
})

describe('buildParticipantSearchList', () => {
  it('빈 키워드는 undefined 반환', () => {
    expect(buildParticipantSearchList('participantName', '')).toBeUndefined()
    expect(buildParticipantSearchList('roomNumber', '   ')).toBeUndefined()
  })

  it('participantName 은 NICKNAME equals (PII hash)', () => {
    expect(buildParticipantSearchList('participantName', '홍길동')).toEqual([
      { searchKey: 'NICKNAME', searchValue: '홍길동', searchType: 'E' },
    ])
  })

  it('roomNumber 는 ROOM_NUMBER LIKE', () => {
    expect(buildParticipantSearchList('roomNumber', '101')).toEqual([
      { searchKey: 'ROOM_NUMBER', searchValue: '101', searchType: 'L' },
    ])
  })

  it('roomName 은 ROOM_NAME LIKE', () => {
    expect(buildParticipantSearchList('roomName', '디럭스')).toEqual([
      { searchKey: 'ROOM_NAME', searchValue: '디럭스', searchType: 'L' },
    ])
  })

  it('키워드 앞뒤 공백은 trim', () => {
    expect(buildParticipantSearchList('participantName', '  홍길동  ')).toEqual([
      { searchKey: 'NICKNAME', searchValue: '홍길동', searchType: 'E' },
    ])
  })
})
