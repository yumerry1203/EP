import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'

import { participationServerToAttendance } from '@/entities/event/eventMapper'
import { EVENT_SCHEDULE_ROUTE_SEGMENT } from '@/entities/event/scheduleRoute'
import type { AttendanceStatus } from '@/entities/event/types'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import { useUserSession } from '@/entities/user/useUserSession'
import { appendQueryParam, appendTabFrom, eventStackBasePath, toHref } from '@/shared/lib/router'
import { MSG } from '@/shared/messages/ko'
import { useAlertStore } from '@/shared/stores/alertStore'
import { useToastStore } from '@/shared/stores/toastStore'

import { useAcceptParticipation } from './useAcceptParticipation'
import { useRejectParticipation } from './useRejectParticipation'

/**
 * 행사 상세 페이지 로직 (목록·상세·참가상태는 API 연동, 단체복/옵션/객실은 `useEventExtras`)
 */
export const useEventDetailPage = (id: string) => {
  const router = useRouter()
  const { from } = useLocalSearchParams<{ from?: string }>()
  const showConfirm = useAlertStore((s) => s.showConfirm)
  const { data: event, isLoading, isError } = useGetEventDetail(id)

  const { data: session } = useUserSession()

  const [status, setStatus] = useState<AttendanceStatus>('pending')

  const acceptMutation = useAcceptParticipation(id, session?.userClientNo)
  const rejectMutation = useRejectParticipation(id, session?.userClientNo)

  const submitParticipationStatus = useCallback(
    (nextStatus: Exclude<AttendanceStatus, 'pending'>) => {
      if (!event) {
        useToastStore.getState().error(MSG.event.detailNotLoaded)
        return
      }

      // 행사 식별자는 라우트 파라미터 id(eventCode) — 수락/거절 API 는 eventCode 로 호출
      if (nextStatus === 'accepted') {
        acceptMutation.mutate(id, {
          onSuccess: () => setStatus('accepted'),
        })
        return
      }
      rejectMutation.mutate(id, {
        onSuccess: () => setStatus('declined'),
      })
    },
    [acceptMutation, event, id, rejectMutation]
  )

  // 참가상태 초기화 — getEvent 응답의 본인 participationStatus(self) 기준.
  // (관리자 getEventParticipantDetail 호출 제거. 서버가 getEvent 에 participationStatus 추가 시 반영됨)
  useEffect(() => {
    if (event?.participationStatus) {
      const mapped = participationServerToAttendance(event.participationStatus)
      setStatus(mapped ?? 'pending')
    }
  }, [event?.participationStatus])

  /**
   * 참가 상태 변경
   * accepted → declined: 확인 팝업 후 변경
   * declined / pending → accepted: 바로 변경
   */
  // 재진입 가드 — accepted→declined 는 `await showConfirm` 동안 버튼이 enabled 라(아직 mutation
  // pending 아님), 더블탭이 확인 팝업을 두 번 띄워 파괴적 변경(불참=단체복·옵션 삭제)을 중복 실행할 수 있다.
  const isChangingStatusRef = useRef(false)
  const handleChangeStatus = useCallback(async () => {
    if (isChangingStatusRef.current) return
    isChangingStatusRef.current = true
    try {
      if (status === 'accepted') {
        const confirmed = await showConfirm({
          title: '참가 상태를 불참으로\n변경하시겠습니까?',
          description:
            '불참으로 변경하면 선택한 단체복 정보와\n옵션일정 정보가 있는 경우\n해당 정보는 모두 삭제됩니다.',
          confirmText: '변경',
          cancelText: '취소',
        })
        if (!confirmed) return
      }
      submitParticipationStatus(status === 'accepted' ? 'declined' : 'accepted')
    } finally {
      isChangingStatusRef.current = false
    }
  }, [status, showConfirm, submitParticipationStatus])

  /**
   * 일정 상세 페이지 이동
   */
  const navigateToScheduleDetail = useCallback(
    (scheduleId: string = EVENT_SCHEDULE_ROUTE_SEGMENT) => {
      const basePath = appendTabFrom(
        `${eventStackBasePath(from)}/${id}/schedule/${scheduleId}`,
        from
      )
      const withSource = basePath.includes('?')
        ? `${basePath}&source=detail`
        : `${basePath}?source=detail`
      router.push(toHref(withSource))
    },
    [from, id, router]
  )

  /**
   * 교통 배차 정보 — TODAY 퀵메뉴 교통과 동일 화면(/(app)/today/transport).
   * eventCode·startDate·endDate 쿼리로 진입 (useTransportSchedule 가 파싱).
   */
  const navigateToTransport = useCallback(() => {
    if (!event) return
    router.push(
      toHref(
        appendQueryParam(
          appendQueryParam(
            appendQueryParam('/(app)/today/transport', 'eventCode', id),
            'startDate',
            event.startDate
          ),
          'endDate',
          event.endDate
        )
      )
    )
  }, [event, id, router])

  return {
    event,
    isLoading,
    isError,
    status,
    submitParticipationStatus,
    handleChangeStatus,
    isAcceptPending: acceptMutation.isPending,
    isRejectPending: rejectMutation.isPending,
    navigateToScheduleDetail,
    navigateToTransport,
    userName: session?.userName,
    userClientNo: session?.userClientNo,
    userCode: session?.userCode,
  }
}
