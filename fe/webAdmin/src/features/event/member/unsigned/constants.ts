import type { EventUnsignedParticipantSearchListItemV1 } from '@repo/api/event-participant'

export type SearchField = EventUnsignedParticipantSearchListItemV1['searchKey']

export const SEARCH_FIELD_OPTIONS: Array<{ value: SearchField; label: string }> = [
  { value: 'NICKNAME', label: '참가자명(별명)' },
  { value: 'USER_CODE', label: '구성원 코드' },
  { value: 'MOBILE_NO', label: '휴대전화번호' },
  { value: 'EMAIL', label: '이메일 주소' },
]

export const PLACEHOLDER_MAP: Record<SearchField, string> = {
  NICKNAME: '검색어를 정확하게 입력해 주세요.',
  USER_CODE: '검색어를 입력해 주세요.',
  MOBILE_NO: '뒷 4자리만 입력해 주세요.',
  EMAIL: '검색어를 정확하게 입력해 주세요.',
}
