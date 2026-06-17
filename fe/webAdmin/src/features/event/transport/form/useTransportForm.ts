import { zodResolver } from '@hookform/resolvers/zod'
import type {
  EventTransportListItem,
  EventTransportScheduleListItem,
  InsertEventTransportRequest,
} from '@repo/api/event-transport'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { invalidateTransportQueries } from '../queryKeys'
import {
  listReusableTransportsFromSchedules,
  resolveBoardingMinutesForForm,
} from '../transportForm.utils'
import { transportFormSchema, type TransportFormValues } from '../transportFormSchema'
import { useInsertTransport, useUpdateTransport } from '../useTransportList'
interface UseTransportFormParams {
  eventScheduleNo: number
  /** 그리드·상단 조회와 동일한 일정 목록 — 기존 정보 불러오기 버튼 활성 여부 계산에 사용 (추가 API 없음) */
  eventScheduleListForReuse: EventTransportScheduleListItem[]
  initialData?: EventTransportListItem
  /** 모달 `open` — 열릴 때마다 폼을 `initialData`에 맞게 reset */
  formOpen: boolean
  /** 등록 모달이 이미 열린 상태에서 [교통수단 등록] 재클릭 시 reset 트리거 (AccordionContents에서 증가) */
  formResetKey?: number
  /** 등록/수정 성공 후 콜백 (모달 닫기 등) */
  onSuccess: () => void
}

/**
 * 교통수단 등록/수정 폼의 모든 비즈니스 로직을 담당하는 훅.
 *
 * UI 컴포넌트(TransportFormModal)는 이 훅의 반환값을 그대로 사용하고,
 * 직접 mutation을 호출하거나 페이로드를 조립하지 않는다.
 */
export const useTransportForm = ({
  eventScheduleNo,
  eventScheduleListForReuse,
  initialData,
  formOpen,
  formResetKey = 0,
  onSuccess,
}: UseTransportFormParams) => {
  const isEdit = !!initialData
  const excludeReuseNo = initialData?.eventTransportNo

  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const insertMutation = useInsertTransport(eventScheduleNo)
  const updateMutation = useUpdateTransport(eventScheduleNo)

  const buildDefaultValues = useCallback((): TransportFormValues => {
    if (initialData) {
      return {
        transportType: (initialData.transportType as TransportFormValues['transportType']) ?? 'BUS',
        transportProviderName: initialData.transportProviderName ?? '',
        transportIdentifier: initialData.transportIdentifier ?? '',
        // null 사용 이유: RHF v7 useController `_formValues[name] === undefined` 폴백 회피
        // (transportFormSchema 의 .nullable() 코멘트 참고)
        seatCapacityCount: initialData.seatCapacityCount ?? null,
        boardingDeadlineMinutes: resolveBoardingMinutesForForm(initialData),
      }
    }
    return {
      transportType: 'BUS',
      transportProviderName: '',
      transportIdentifier: '',
      seatCapacityCount: null,
      boardingDeadlineMinutes: null,
    }
  }, [initialData])

  const form = useForm<TransportFormValues>({
    resolver: zodResolver(transportFormSchema),
    defaultValues: buildDefaultValues(),
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  // buildDefaultValues 최신 참조를 ref에 유지 — formOpen effect가 initialData 변경으로 의도치 않게 재실행되지 않도록
  const buildDefaultValuesRef = useRef(buildDefaultValues)
  buildDefaultValuesRef.current = buildDefaultValues
  // 폼 리셋(모달 오픈) 직후 transportType effect가 공유 필드를 잘못 초기화하는 것을 막는 플래그
  const formJustOpenedRef = useRef(true)

  // `open`이 true로 바뀔 때만 페인트 전에 reset — 이전 세션 에러·값이 화면에 잠깐 노출되지 않도록 useLayoutEffect 사용
  useLayoutEffect(() => {
    if (!formOpen) return
    formJustOpenedRef.current = true
    form.reset(buildDefaultValuesRef.current())
  }, [formOpen, formResetKey, form])

  // useWatch: 지정된 필드 변경 시에만 리렌더 (form.watch 배열 구독은 임의 필드 변경에도 리렌더됨)
  const [transportType] = useWatch({
    control: form.control,
    name: ['transportType'],
  })

  // "기존 정보 불러오기" 버튼 활성 — 그리드 조회 응답으로만 판단 (팝업 오픈 시 별도 목록 API 없음)
  const hasReusableBusTransport = useMemo(() => {
    if (!formOpen || transportType !== 'BUS') return false
    return (
      listReusableTransportsFromSchedules(eventScheduleListForReuse, 'BUS', excludeReuseNo).length >
      0
    )
  }, [eventScheduleListForReuse, excludeReuseNo, formOpen, transportType])

  const hasReusableAirTransport = useMemo(() => {
    if (!formOpen || transportType !== 'AIR') return false
    return (
      listReusableTransportsFromSchedules(eventScheduleListForReuse, 'AIR', excludeReuseNo).length >
      0
    )
  }, [eventScheduleListForReuse, excludeReuseNo, formOpen, transportType])

  // 유형(BUS/AIR) 전환 시 이전 유형 기준으로 캐시된 필드 에러와 공유 필드 초기화
  // useLayoutEffect: 렌더 직후(페인트 전) 동기 실행 → 새 섹션이 이전 값을 잠깐 표시하는 플래시 방지
  useLayoutEffect(() => {
    form.clearErrors()
    if (!formJustOpenedRef.current) {
      form.setValue('transportIdentifier', '')
      form.setValue('seatCapacityCount', null)
      form.setValue('transportProviderName', '')
      form.setValue('boardingDeadlineMinutes', null)
    }
  }, [transportType, form])

  // formOpen·formResetKey 변경 후 "방금 열림" 플래그 해제 — 공유 필드 초기화 오발 방지용
  useEffect(() => {
    formJustOpenedRef.current = false
  }, [formOpen, formResetKey])

  // 기존 정보 불러오기 선택 시 — 식별자·좌석수·마감시간 필드를 한 번에 덮어씀
  const setValueOpts = { shouldDirty: true, shouldTouch: true, shouldValidate: true } as const
  const handleLoadReusable = (item: EventTransportListItem) => {
    form.setValue('transportProviderName', item.transportProviderName ?? '', setValueOpts)
    form.setValue('transportIdentifier', item.transportIdentifier, setValueOpts)
    form.setValue('seatCapacityCount', item.seatCapacityCount, setValueOpts)
    form.setValue('boardingDeadlineMinutes', resolveBoardingMinutesForForm(item), setValueOpts)
  }

  /** 폼 값 → API 요청 페이로드 변환 */
  const buildPayload = (
    data: TransportFormValues
  ): Omit<InsertEventTransportRequest, 'eventCode' | 'eventScheduleNo'> => ({
    transportType: data.transportType,
    transportProviderName: data.transportProviderName || undefined,
    transportIdentifier: data.transportIdentifier,
    seatCapacityCount: data.seatCapacityCount ?? 0,
    boardingDeadlineMinutes: data.boardingDeadlineMinutes ?? 0,
  })

  const handleSubmit = form.handleSubmit(async (data) => {
    const payload = buildPayload(data)
    try {
      if (isEdit && initialData) {
        await updateMutation.mutateAsync({
          ...payload,
          eventTransportNo: initialData.eventTransportNo,
        })
      } else {
        await insertMutation.mutateAsync(payload)
      }
      await alert.success(MSG.transport.saved(isEdit))
      await invalidateTransportQueries(queryClient)
      onSuccess()
    } catch {
      // 에러 alert는 MutationCache.onError 전역 핸들러
    }
  })

  return {
    form,
    isEdit,
    isPending: insertMutation.isPending || updateMutation.isPending,
    handleSubmit,
    handleLoadReusable,
    hasReusableBusTransport,
    hasReusableAirTransport,
    transportType,
  }
}
