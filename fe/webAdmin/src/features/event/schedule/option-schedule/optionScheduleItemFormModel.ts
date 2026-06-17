import type {
  EventOptionScheduleItemDetailRequest,
  EventOptionScheduleItemDetailResponse,
  EventOptionScheduleItemGetResponseV1,
} from '@repo/api/event-option-schedule'
import { z } from 'zod'

import {
  addScheduleTimeRangeZodIssues,
  EMPTY_SCHEDULE_TIME_RANGE,
  scheduleTimeRangeFromDatetime12,
  scheduleTimeRangeToApiDatetimes,
  scheduleTimeRangeZodFields,
} from '@/features/event/schedule/_shared/form-fields/scheduleTimeRange'
import { isMoveScheduleType, SCHEDULE_TYPE_DEFAULT_CODE } from '@/features/event/schedule/constants'
import { type GooglePlaceResolvedPayload } from '@/shared/components/GooglePlaceInput'

// "제한 없음"을 나타낼 때 서버와 주고받는 `maxParticipantCount` 고정값(NotNull 스펙)
export const OPTION_ITEM_UNLIMITED_MAX_API_PARTICIPANT_COUNT = 999_999

export const isUnlimitedOptionItemMaxParticipantCount = (
  n: number | string | undefined | null
): boolean => {
  if (n == null) return false
  const v = Number(n)
  return Number.isFinite(v) && v === OPTION_ITEM_UNLIMITED_MAX_API_PARTICIPANT_COUNT
}

// ─── RHF 스키마 ───────────────────────────────────────────────────────────────

export const placeBlockSchema = z
  .object({
    ...scheduleTimeRangeZodFields,
    scheduleType: z.string(),
    departureInputType: z.enum(['map', 'text']),
    destinationInputType: z.enum(['map', 'text']),
    departure: z.string(),
    destination: z.string(),
    place: z.string(),
    placeGuide: z.string(),
    operatorNotice: z.string(),
    scheduleNotice: z.string(),
  })
  .superRefine((data, ctx) => {
    if (!data.scheduleType.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduleType'],
        message: '일정 유형을 선택해 주세요.',
      })
    }

    if (addScheduleTimeRangeZodIssues(data, ctx)) return

    const move = isMoveScheduleType(data.scheduleType)
    if (move) {
      if (!data.departure.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['departure'],
          message: '출발지를 입력해 주세요.',
        })
      }
      if (!data.destination.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['destination'],
          message: '도착지를 입력해 주세요.',
        })
      }
    } else if (!data.place.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['place'],
        message: '장소를 입력해 주세요.',
      })
    }
  })

export const optionScheduleItemFormSchema = z
  .object({
    title: z.string(),
    maxParticipants: z.string(),
    unlimitedCapacity: z.boolean(),
    blocks: z.array(placeBlockSchema).min(1),
  })
  .superRefine((data, ctx) => {
    if (!data.title.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['title'],
        message: '옵션명을 입력해 주세요.',
      })
    }
    if (!data.unlimitedCapacity) {
      const n = Number(data.maxParticipants.trim())
      if (!data.maxParticipants.trim() || !Number.isFinite(n) || n < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['maxParticipants'],
          message: '정원 수를 입력해 주세요.',
        })
      }
    }
  })

export type OptionScheduleItemFormValues = z.infer<typeof optionScheduleItemFormSchema>
export type PlaceBlockFormValues = z.infer<typeof placeBlockSchema>

// ─── 비직렬화 상태 (지도 resolved 객체) ───────────────────────────────────────

export type BlockResolvedState = {
  departurePlaceResolved: GooglePlaceResolvedPayload | null
  arrivalPlaceResolved: GooglePlaceResolvedPayload | null
  placeResolved: GooglePlaceResolvedPayload | null
}

export const emptyBlockResolved = (): BlockResolvedState => ({
  departurePlaceResolved: null,
  arrivalPlaceResolved: null,
  placeResolved: null,
})

// 신규 블록 추가 시 쓰는 기본값
export const createEmptyBlockFormValues = (): PlaceBlockFormValues => ({
  ...EMPTY_SCHEDULE_TIME_RANGE,
  scheduleType: '',
  departureInputType: 'map',
  destinationInputType: 'map',
  departure: '',
  destination: '',
  place: '',
  placeGuide: '',
  operatorNotice: '',
  scheduleNotice: '',
})

// ─── API 타입 변환 ─────────────────────────────────────────────────────────────

const coordResolved = (
  lat: number | undefined,
  lng: number | undefined
): GooglePlaceResolvedPayload | null =>
  lat != null && lng != null
    ? ({ placeId: '', latitude: lat, longitude: lng } satisfies GooglePlaceResolvedPayload)
    : null

/** 좌표 보유 여부 → 입력 모드 ('map' = 지도 좌표 / 'text' = 텍스트). 중첩 삼항 평탄화용 */
const coordInputType = (hasCoord: boolean): 'map' | 'text' => (hasCoord ? 'map' : 'text')

// `getEventOptionScheduleItem` detail 한 줄 → 편집 모달 폼 초기값 + resolved 상태
export const detailResponseToBlockValues = (
  d: EventOptionScheduleItemDetailResponse
): { formValues: PlaceBlockFormValues; resolved: BlockResolvedState } => {
  const timeRange = scheduleTimeRangeFromDatetime12(d.startDatetime, d.endDatetime)
  const move = isMoveScheduleType(d.scheduleType)
  const hasDepCoord = d.departureLatitude != null && d.departureLongitude != null
  const hasArrCoord = d.arrivalLatitude != null && d.arrivalLongitude != null
  return {
    formValues: {
      ...timeRange,
      scheduleType: d.scheduleType,
      // 이동(move) 일정은 출발/도착 각자의 좌표로, 비이동은 단일 장소(출발 좌표)로 입력 모드 결정
      departureInputType: move ? coordInputType(hasDepCoord) : 'map',
      destinationInputType: move ? coordInputType(hasArrCoord) : coordInputType(hasDepCoord),
      departure: d.departurePlaceName ?? '',
      destination: d.arrivalPlaceName ?? '',
      place: d.departurePlaceName ?? '',
      placeGuide: move ? (d.arrivalPlaceGuideText ?? '') : (d.departurePlaceGuideText ?? ''),
      operatorNotice: d.operatorNoticeContent ?? '',
      scheduleNotice: d.allNoticeContent ?? '',
    },
    resolved: {
      departurePlaceResolved: coordResolved(d.departureLatitude, d.departureLongitude),
      arrivalPlaceResolved: coordResolved(d.arrivalLatitude, d.arrivalLongitude),
      placeResolved: coordResolved(d.departureLatitude, d.departureLongitude),
    },
  }
}

// 블록 폼값 + resolved 상태 → `insert`/`update` API detail 요청 본문
// OAS: 비이동 일정의 "장소"는 `departurePlaceName`(필수). 단일 UI guide → departure/arrivalPlaceGuideText 로 매핑
export const blockToItemDetail = (
  values: PlaceBlockFormValues,
  resolved: BlockResolvedState,
  eventYmd8: string
): EventOptionScheduleItemDetailRequest => {
  const moveType = isMoveScheduleType(values.scheduleType)
  const { startDatetime, endDatetime } = scheduleTimeRangeToApiDatetimes(eventYmd8, values)
  const guide = values.placeGuide.trim()

  if (moveType) {
    const d = values.departure.trim()
    const a = values.destination.trim()
    return {
      startDatetime,
      endDatetime,
      scheduleType: values.scheduleType,
      ...(d && { departurePlaceName: d }),
      ...(values.departureInputType === 'map' &&
        resolved.departurePlaceResolved && {
          departureLatitude: resolved.departurePlaceResolved.latitude,
          departureLongitude: resolved.departurePlaceResolved.longitude,
        }),
      ...(a && { arrivalPlaceName: a }),
      ...(values.destinationInputType === 'map' &&
        resolved.arrivalPlaceResolved && {
          arrivalLatitude: resolved.arrivalPlaceResolved.latitude,
          arrivalLongitude: resolved.arrivalPlaceResolved.longitude,
        }),
      ...(guide && { arrivalPlaceGuideText: guide }),
      ...(values.operatorNotice.trim() && {
        operatorNoticeContent: values.operatorNotice.trim(),
      }),
      ...(values.scheduleNotice.trim() && { allNoticeContent: values.scheduleNotice.trim() }),
    }
  }

  const p = values.place.trim()
  return {
    startDatetime,
    endDatetime,
    scheduleType: values.scheduleType,
    ...(p && { departurePlaceName: p }),
    ...(values.destinationInputType === 'map' &&
      resolved.placeResolved && {
        departureLatitude: resolved.placeResolved.latitude,
        departureLongitude: resolved.placeResolved.longitude,
      }),
    ...(values.destinationInputType === 'map' && guide && { departurePlaceGuideText: guide }),
    ...(values.operatorNotice.trim() && {
      operatorNoticeContent: values.operatorNotice.trim(),
    }),
    ...(values.scheduleNotice.trim() && { allNoticeContent: values.scheduleNotice.trim() }),
  }
}

// `getEventOptionScheduleItem` 응답 → 옵션 수정 모달에 바인딩할 값(정원·블록)
export const itemGetResponseToForm = (item: EventOptionScheduleItemGetResponseV1) => {
  const unlimited = isUnlimitedOptionItemMaxParticipantCount(item.maxParticipantCount)
  const list = (item.detailList ?? [])
    .slice()
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))

  let blockValues: PlaceBlockFormValues[]
  let resolvedStates: BlockResolvedState[]

  if (list.length > 0) {
    const converted = list.map((d) => detailResponseToBlockValues(d))
    blockValues = converted.map((c) => c.formValues)
    resolvedStates = converted.map((c) => c.resolved)
  } else {
    const timeRange = scheduleTimeRangeFromDatetime12(item.startDatetime, item.endDatetime)
    blockValues = [
      {
        ...createEmptyBlockFormValues(),
        ...timeRange,
        scheduleType: SCHEDULE_TYPE_DEFAULT_CODE,
      },
    ]
    resolvedStates = [emptyBlockResolved()]
  }

  return {
    title: item.itemName,
    maxParticipants: unlimited ? '' : String(item.maxParticipantCount),
    unlimitedCapacity: unlimited,
    blockValues,
    resolvedStates,
  }
}
