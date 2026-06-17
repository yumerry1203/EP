import type {
  EventParticipantSearchRequestV1,
  EventRole,
} from '@repo/api/event-participant'

import { formatPhone } from '@/shared/lib/format'

/** 목록 조회 API에 넣는 검색 조건 (eventCode·페이지 제외) */
export type MemberListSearchFilters = Omit<
  EventParticipantSearchRequestV1,
  'eventCode' | 'pageNum' | 'pageSize'
>

/**
 * 검색 폼 참가 상태 필터로 노출할 PARTICIPATION_STATUS codeId 목록.
 * L(이탈)은 검색 필터 대상에서 제외한다.
 */
export const PARTICIPATION_STATUS_FILTER_CODES = ['W', 'P', 'NP'] as const
export type ParticipationStatusFilterCode = (typeof PARTICIPATION_STATUS_FILTER_CODES)[number]

/** 참가 상태 체크박스 키 — PARTICIPATION_STATUS codeId 직접 사용 + UI 전용 'all' */
export type MemberSearchStatusKey = 'all' | ParticipationStatusFilterCode

/**
 * 행사 권한 검색 — 역할 codeId 는 `useCodeList('EVENT_ROLE')` 의 value(codeId)와 동일.
 * “전체” 는 공통코드가 아니라 '역할로 필터하지 않음' UI 전용 키.
 */
export const MEMBER_SEARCH_AUTH_ALL = 'all' as const
export type MemberSearchKeywordKey = '1' | '2' | '3' | '4'

type FormSnapshot = {
  keywordSelect: MemberSearchKeywordKey
  keyword: string
  orgnz: string[]
  multiSelect1: string[]
  multiSelect2: string[]
  multiSelect3: string[]
}

/**
 * 검색 폼 값 → getEventParticipantList 요청 필터
 * - 참가자명·휴대전화·이메일(키워드 1·3·4): `searchList` + PII 검색키 (서버 해시·last4)
 * - 휴대전화: 숫자 4자 미만은 서버가 조건에서 제외하므로 동일하게 전송 생략
 */
const applyAuthCheckboxes = (
  out: MemberListSearchFilters,
  checked: string[],
  eventRoleCodeIds: string[]
) => {
  if (eventRoleCodeIds.length === 0) return
  const roleIdSet = new Set(eventRoleCodeIds)
  const selected = [
    ...new Set(
      checked.filter((k) => k !== MEMBER_SEARCH_AUTH_ALL && roleIdSet.has(k))
    ),
  ] as EventRole[]

  if (selected.length === 0) return
  if (selected.length === eventRoleCodeIds.length) return
  if (selected.length === 1) {
    out.eventRole = selected[0]
    return
  }
  out.eventRoleList = selected
}

export const buildMemberListSearchFilters = (
  values: FormSnapshot,
  checkedStatus: MemberSearchStatusKey[],
  checkedAuth: string[] = [],
  eventRoleCodeIds: string[] = []
): MemberListSearchFilters => {
  const out: MemberListSearchFilters = {}

  const kw = values.keyword.trim()
  if (kw) {
    if (values.keywordSelect === '1') {
      out.searchList = [
        { searchKey: 'NICKNAME', searchValue: kw.slice(0, 50), searchType: 'E' },
      ]
    } else if (values.keywordSelect === '2') {
      out.userCode = kw.slice(0, 10)
    } else if (values.keywordSelect === '3') {
      const digits = formatPhone.unformat(kw)
      if (digits.length >= 4) {
        out.searchList = [
          { searchKey: 'MOBILE_NO', searchValue: digits.slice(0, 20), searchType: 'E' },
        ]
      }
    } else if (values.keywordSelect === '4') {
      out.searchList = [{ searchKey: 'EMAIL', searchValue: kw.slice(0, 100), searchType: 'E' }]
    }
  }

  const statusCodes = checkedStatus.filter(
    (k): k is ParticipationStatusFilterCode => k !== 'all',
  )
  if (statusCodes.length > 0 && statusCodes.length < PARTICIPATION_STATUS_FILTER_CODES.length) {
    out.participationStatusList = statusCodes
  }

  applyAuthCheckboxes(out, checkedAuth, eventRoleCodeIds)

  const orgnzNos = values.orgnz.map(Number).filter((n) => !Number.isNaN(n))
  if (orgnzNos.length > 0) {
    out.orgnzNoList = orgnzNos
  }

  const positionCodes = values.multiSelect1.filter((v) => v !== 'all')
  if (positionCodes.length > 0) {
    out.officePositionList = positionCodes
  }

  const dutyCodes = values.multiSelect2.filter((v) => v !== 'all')
  if (dutyCodes.length > 0) {
    out.officeDutyList = dutyCodes
  }

  const uniformNos = values.multiSelect3
    .filter((v) => v !== 'all')
    .map((v) => Number(v))
    .filter((n) => !Number.isNaN(n))
  if (uniformNos.length > 0) {
    out.uniformOptionNoList = uniformNos
  }

  return out
}
