/**
 * 소속 조직 목록 변환 훅
 * FSD COMPONENT-GUIDE: 데이터 변환·매핑 로직은 model 훅에서 처리
 */
import type { MyInfoClientItem } from '@repo/api/mypage'
import { useCodeList } from '@repo/common-code'
import { useMemo } from 'react'

import { useGetMyInfo } from './useMypage'

/** Badge variant 매핑 (ORGNZ_ROLE codeId → 색상, 공통코드와 무관한 UI 전용) */
export const ORG_ROLE_COLOR: Record<string, 'greenDeep' | 'greenLight' | 'default' | 'blueLight'> =
  {
    O: 'greenDeep',
    R: 'greenDeep',
    A: 'greenLight',
    U: 'default',
    P: 'blueLight',
  }

export interface Organization {
  /** 그리드/리스트 key용 합성 식별자 (clientNo-orgnzName) */
  id: string
  clientNo: number
  /** 소속명 — 서버 affiliationName 그대로 */
  affiliationName: string
  /** 소속조직명 — 서버 orgnzName 그대로 */
  orgnzName: string
  /** 소속명 · 조직명 합성 표시 문자열 (파생) */
  description: string
  /** 화면 표시용 역할 레이블 (한글, 파생) */
  role: string
  /** 역할 codeId (O/R/A/U/P) — 서버 userRole 그대로. 비즈니스 로직 분기에 사용 */
  userRole: string
  /** 역할 Badge 색상 (파생) */
  roleColor: 'greenDeep' | 'greenLight' | 'default' | 'blueLight'
  /** 탈퇴 신청 여부 (leaveRequestAvailable 반전 파생) */
  orgnzLeaveRequested: boolean
}

export const mapOrganizations = (
  list: MyInfoClientItem[],
  roleMap: Record<string, string>
): Organization[] =>
  list.map((item) => {
    const userRole = item.userRole ?? ''
    return {
      id: `${item.clientNo}-${item.orgnzName ?? ''}`,
      clientNo: item.clientNo,
      affiliationName: item.affiliationName,
      orgnzName: item.orgnzName || '-',
      description:
        [item.affiliationName, item.orgnzName].filter(Boolean).join(' · ') || item.affiliationName,
      role: roleMap[userRole] || '-',
      userRole,
      roleColor: ORG_ROLE_COLOR[userRole] ?? 'default',
      orgnzLeaveRequested: !item.leaveRequestAvailable,
    }
  })

/** 사용자의 소속 조직 목록 — getMyInfo.clientList + ROLE 라벨 */
export const useUserOrganizations = () => {
  const { data: myInfo } = useGetMyInfo()
  const { map: roleMap } = useCodeList('ROLE')

  const organizations = useMemo(
    () => mapOrganizations(myInfo?.clientList ?? [], roleMap),
    [myInfo, roleMap]
  )

  return { organizations }
}
