import { z } from 'zod'

import {
  addScheduleTimeRangeZodIssues,
  scheduleTimeRangeZodFields,
} from '@/features/event/schedule/_shared/form-fields/scheduleTimeRange'
import { isMoveScheduleType } from '@/features/event/schedule/constants'

/** `ScheduleFormModal` 제목 입력과 동일 */
export const SCHEDULE_FORM_TITLE_MAX_LEN = 20

/**
 * 일정 추가/수정 팝업 클라이언트 검증 (OpenAPI `InsertEventScheduleRequest`/`UpdateEventScheduleRequest` 필수 필드 정합)
 *
 * - `eventCode`: insert만 — URL search SSOT(`eventRouteSearch`)와 store를 합친 값을 넘긴다.
 * - `departurePlaceName`(비이동 포함)·`scheduleName`·시간대·`scheduleType`(SCHEDULE_TYPE codeId) — 필수
 * - 이동(MV)일 때만 출발/도착명 구간 검증
 */
export const scheduleFormValidationSchema = z
  .object({
    isEditMode: z.boolean(),
    /** insert: `useEventSelectionStore.selectedEventCode` (URL hydrate 즉시 반영) */
    effectiveEventCode: z.string().nullable(),
    trimmedTitle: z.string(),
    scheduleType: z.string(),
    ...scheduleTimeRangeZodFields,
    trimmedDeparture: z.string(),
    trimmedDestination: z.string(),
    trimmedPlace: z.string(),
  })
  .superRefine((data, ctx) => {
    if (!data.isEditMode) {
      const code = data.effectiveEventCode?.trim()
      if (!code) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['eventCode'],
          message: '행사를 선택해 주세요.',
        })
      }
    }

    if (!data.trimmedTitle.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduleName'],
        message: '일정 제목을 입력해 주세요.',
      })
    } else if (data.trimmedTitle.trim().length > SCHEDULE_FORM_TITLE_MAX_LEN) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduleName'],
        message: `일정 제목은 ${SCHEDULE_FORM_TITLE_MAX_LEN}자 이내로 입력해 주세요.`,
      })
    }

    if (!data.scheduleType.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduleType'],
        message: '일정 유형을 선택해 주세요.',
      })
    }

    if (addScheduleTimeRangeZodIssues(data, ctx, { errorPath: 'time' })) return

    const move = isMoveScheduleType(data.scheduleType)
    if (move) {
      if (!data.trimmedDeparture.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['departurePlaceName'],
          message: '출발지를 입력해 주세요.',
        })
      }
      if (!data.trimmedDestination.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['arrivalPlaceName'],
          message: '도착지를 입력해 주세요.',
        })
      }
    } else if (!data.trimmedPlace.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['departurePlaceName'],
        message: '장소를 입력해 주세요.',
      })
    }
  })

// ─── RHF schema (raw field values — trim은 superRefine 내부) ─────────────────

export const scheduleFormRhfSchema = z
  .object({
    title: z.string(),
    scheduleType: z.string(),
    ...scheduleTimeRangeZodFields,
    // ⚠ departure/destination/place 에 `.min(1)` 등 base 제약 추가 금지. 유형 전환 시 이 필드들은
    //   mount/unmount 되어 ScheduleFormModal 의 scheduleFormResolver 가 undefined→'' 로 코어싱한다.
    //   base 에 min 제약을 두면 언마운트 필드가 ''로 통과해 검증이 깨진다. 필수 여부는 아래 superRefine 의
    //   유형 분기(move → departure/destination, else → place)에서만 판단한다.
    departure: z.string(),
    destination: z.string(),
    place: z.string(),
    departurePlaceGuide: z.string(),
    arrivalPlaceGuide: z.string(),
    operatorNotice: z.string(),
    scheduleNotice: z.string(),
  })
  .superRefine((data, ctx) => {
    const trimmedTitle = data.title.trim()
    if (!trimmedTitle) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['title'],
        message: '일정 제목을 입력해 주세요.',
      })
    } else if (trimmedTitle.length > SCHEDULE_FORM_TITLE_MAX_LEN) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['title'],
        message: `일정 제목은 ${SCHEDULE_FORM_TITLE_MAX_LEN}자 이내로 입력해 주세요.`,
      })
    }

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

export type ScheduleFormValues = z.infer<typeof scheduleFormRhfSchema>
