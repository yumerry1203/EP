import { useCodeList } from '@repo/common-code'
import { useMemo } from 'react'

import { useGetEventParticipantList } from '@/entities/event/member/useGetEventParticipantList'
import type { ParticipantInfo } from '@/features/event/schedule/types'

/** 서버 targetUserCodeList max(1000)와 동일 — 후보 전체를 한 번에 조회 */
const MAX_CANDIDATES = 1000
const EMPTY: ParticipantInfo[] = []

/**
 * 신규 옵션일정 세트 등록 시 접수 대상자 후보(행사 참가자) 목록.
 *
 * Target 후보 API(`getEventOptionScheduleTargetCandidateList`)는 세트 PK(`optionScheduleNo`)를
 * 요구하므로 세트 생성 전에는 쓸 수 없다. 따라서 신규 등록 단계에서는 행사 참가자 목록
 * (`getEventParticipantList`, eventCode 기준)을 후보로 사용한다.
 *
 * `officePosition`/`officeDuty`(codeId)는 OFFICE_POSITION/OFFICE_DUTY codeName 으로 미리 해석해
 * `officePosition` 에 fold 한다 — `makeOptionScheduleParticipantColumns`(원시 표시)와 동일 규약.
 */
export const useOptionScheduleTargetStageCandidates = ({
  eventCode,
  open,
}: {
  eventCode: string | null | undefined
  open: boolean
}) => {
  const { map: posMap } = useCodeList('OFFICE_POSITION')
  const { map: dutyMap } = useCodeList('OFFICE_DUTY')
  // 팝업이 열렸을 때만 조회 (eventCode 를 비우면 useGetEventParticipantList enabled=false)
  const { data, isLoading } = useGetEventParticipantList({
    eventCode: open ? (eventCode ?? '') : '',
    pageNum: 1,
    pageSize: MAX_CANDIDATES,
  })

  const candidates = useMemo<ParticipantInfo[]>(() => {
    const list = data?.list ?? []
    if (list.length === 0) return EMPTY
    return list.map((p) => {
      const office = [posMap[p.officePosition], dutyMap[p.officeDuty]].filter(Boolean).join(' / ')
      return {
        userClientNo: 0,
        userCode: p.userCode,
        nickname: p.nickname ?? '',
        orgnzName: p.orgnzName,
        officePosition: office || undefined,
      }
    })
  }, [data?.list, posMap, dutyMap])

  return { candidates, isLoading }
}
