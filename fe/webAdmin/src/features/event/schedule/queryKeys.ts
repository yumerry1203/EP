import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

/**
 * schedule 도메인 queryKey factory + invalidate 훅.
 *
 * 구 6개 흩어진 *_QUERY_KEY 상수 통합:
 * - SCHEDULE_LIST_QUERY_KEY → scheduleKeys.list
 * - SCHEDULE_DASHBOARD_QUERY_KEY → scheduleKeys.dashboard
 * - SCHEDULE_SHARE_CHECK_QUERY_KEY → scheduleKeys.shareCheck
 * - OPTION_SCHEDULE_ITEM_QUERY_KEY → scheduleKeys.optionItem
 * - OPTION_SCHEDULE_SET_QUERY_KEY → scheduleKeys.optionSet
 * - OPTION_SCHEDULE_AUTO_ASSIGN_QUERY_KEY → scheduleKeys.autoAssignOrder
 *
 * useInvalidateSchedule 은 scheduleKeys.all prefix 로 도메인 전체를 무효화한다.
 * optionItem/optionSet/autoAssignOrder 키에는 eventCode 가 없어 특정 행사로 스코핑이 불가능하므로,
 * eventCode 기준 부분 무효화 대신 전체 무효화를 의도적으로 채택한다.
 * (schedule 화면은 단일 행사 컨텍스트 — 다른 행사 캐시를 함께 날려도 부작용 없음)
 */
export const scheduleKeys = {
  all: ['schedule'] as const,
  list: (eventCode: string | null | undefined, includeCancelled?: boolean) =>
    [...scheduleKeys.all, 'list', eventCode, includeCancelled] as const,
  dashboard: (eventCode: string | null | undefined) =>
    [...scheduleKeys.all, 'dashboard', eventCode] as const,
  shareCheck: (eventCode: string | null | undefined) =>
    [...scheduleKeys.all, 'shareCheck', eventCode] as const,
  optionItem: (optionScheduleItemNo?: number) =>
    [...scheduleKeys.all, 'optionItem', optionScheduleItemNo] as const,
  optionSet: (optionScheduleNo?: number) =>
    [...scheduleKeys.all, 'optionSet', optionScheduleNo] as const,
  autoAssignOrder: (optionScheduleNo?: number) =>
    [...scheduleKeys.all, 'autoAssignOrder', optionScheduleNo] as const,
  participantRegistered: (eventScheduleCode: string | null | undefined) =>
    [...scheduleKeys.all, 'participantRegistered', eventScheduleCode] as const,
  participantCandidate: (eventScheduleCode: string | null | undefined) =>
    [...scheduleKeys.all, 'participantCandidate', eventScheduleCode] as const,
  optionTargetCandidate: (optionScheduleNo?: number) =>
    [...scheduleKeys.all, 'optionTargetCandidate', optionScheduleNo] as const,
  optionTargetRegistered: (optionScheduleNo?: number) =>
    [...scheduleKeys.all, 'optionTargetRegistered', optionScheduleNo] as const,
  optionParticipantCandidate: (optionScheduleItemNo?: number) =>
    [...scheduleKeys.all, 'optionParticipantCandidate', optionScheduleItemNo] as const,
  optionParticipantRegistered: (optionScheduleItemNo?: number) =>
    [...scheduleKeys.all, 'optionParticipantRegistered', optionScheduleItemNo] as const,
}

export const useInvalidateSchedule = () => {
  const queryClient = useQueryClient()
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: scheduleKeys.all }),
    [queryClient]
  )
}
