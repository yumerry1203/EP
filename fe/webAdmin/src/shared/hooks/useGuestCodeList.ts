/**
 * 비인증(guest) 화면용 공통코드 조회 훅
 *
 * - `@repo/common-code`의 `useCodeList`와 동일한 반환 시그니처(`{ data, list, map, isLoading }`)로
 *   소비처에서 교체 비용을 최소화한다.
 * - 서버 fetch 없이 `GUEST_COMMON_CODES`(SSOT) 정적 데이터를 반환한다.
 * - 정의되지 않은 codeType은 빈 배열을 반환한다(런타임 에러 방지).
 */
import type { CommonCodeDto, CommonCodeType } from '@repo/api/common-code'
import type { CodeListItem } from '@repo/common-code'
import { useMemo } from 'react'

import { GUEST_COMMON_CODES } from '@/shared/constants/guestCommonCodes'

// 매 렌더마다 새 빈 컬렉션 생성 방지 (원본 `useCodeList` 동일 패턴)
const EMPTY_LIST: CommonCodeDto[] = []
const EMPTY_MAP: Record<string, string> = {}

export const useGuestCodeList = (codeType: CommonCodeType, excludeDisplayN = false) => {
  const data: CommonCodeDto[] = GUEST_COMMON_CODES[codeType] ?? EMPTY_LIST

  const list = useMemo<CodeListItem[]>(
    () =>
      (excludeDisplayN ? data.filter((x) => x.displayYn !== 'N') : data).map((x) => ({
        value: x.codeId,
        label: x.codeName,
      })),
    [data, excludeDisplayN]
  )

  const map = useMemo<Record<string, string>>(
    () =>
      data.length === 0
        ? EMPTY_MAP
        : Object.fromEntries(data.map((x) => [x.codeId, x.codeName])),
    [data]
  )

  return { data, list, map, isLoading: false as const }
}
