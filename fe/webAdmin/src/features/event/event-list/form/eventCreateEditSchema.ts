import { isBefore, startOfDay } from 'date-fns'
import { z } from 'zod'

export const EVENT_TITLE_MAX = 30
export const PAST_DATE_MESSAGE = '과거 일자는 선택할 수 없습니다.'

const staffItemSchema = z.object({
  contactName: z.string().max(7, '담당자명은 7자 이내로 입력해 주세요.'),
  contactNumber: z.string(),
  messengerId: z.string().optional(),
})

const baseSchema = z.object({
  eventTitle: z
    .string()
    .max(EVENT_TITLE_MAX, `행사 제목은 최대 ${EVENT_TITLE_MAX}자까지 입력할 수 있습니다.`),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  eventDeadlineDate: z.date().optional(),
  collectUniform: z.boolean(),
  eventLocation: z.string(),
  placeId: z.string().optional(),
  placeLatitude: z.number(),
  placeLongitude: z.number(),
  /** insertEvent 전용 — Google Places address_components */
  country: z.string().optional(),
  areaLevel1: z.string().optional(),
  eventDescription: z.string(),
  staffContactList: z.array(staffItemSchema).min(1),
})

export type EventCreateEditFormValues = z.infer<typeof baseSchema>

export const buildDefaultEventCreateEditFormValues = (): EventCreateEditFormValues => ({
  eventTitle: '',
  startDate: undefined,
  endDate: undefined,
  eventDeadlineDate: undefined,
  collectUniform: false,
  eventLocation: '',
  placeId: undefined,
  placeLatitude: 0,
  placeLongitude: 0,
  country: undefined,
  areaLevel1: undefined,
  eventDescription: '',
  staffContactList: [{ contactName: '', contactNumber: '' }],
})

export const makeEventCreateEditSchema = (isCreate: boolean) =>
  baseSchema.superRefine((data, ctx) => {
    const titleTrimmed = data.eventTitle.trim()
    if (titleTrimmed.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['eventTitle'],
        message: '행사 제목을 입력해 주세요.',
      })
    }

    if (!data.startDate || !data.endDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startDate'],
        message: '행사 시작일과 종료일을 선택해 주세요.',
      })
    } else if (data.startDate.getTime() > data.endDate.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: '종료일은 시작일 이후로 선택해 주세요.',
      })
    } else if (isCreate) {
      const today = startOfDay(new Date())
      if (
        isBefore(startOfDay(data.startDate), today) ||
        isBefore(startOfDay(data.endDate), today)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['startDate'],
          message: PAST_DATE_MESSAGE,
        })
      }
    }

    if (isCreate && data.eventDeadlineDate) {
      const today = startOfDay(new Date())
      if (isBefore(startOfDay(data.eventDeadlineDate), today)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['eventDeadlineDate'],
          message: PAST_DATE_MESSAGE,
        })
      }
    }

    if (data.eventLocation.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['eventLocation'],
        message: '행사 위치를 입력해 주세요.',
      })
    } else if (data.placeLatitude === 0 && data.placeLongitude === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['placeLatitude'],
        message: '검색 목록에서 장소를 선택해 주세요.',
      })
    }

    const seenPhones = new Set<string>()
    for (const [i, staff] of data.staffContactList.entries()) {
      const n = staff.contactName.trim()
      const p = staff.contactNumber.trim()
      const nameExceedsMax = staff.contactName.length > 7
      if (n.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['staffContactList', i, 'contactName'],
          message: '이름을 입력해 주세요.',
        })
      }
      // contactName max(7) 에러가 이미 발생한 경우 contactNumber 에러를 중복 추가하지 않는다
      if (p.length === 0 && !nameExceedsMax) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['staffContactList', i, 'contactNumber'],
          message: '연락처를 입력해 주세요.',
        })
      }
      if (p.length > 0) {
        if (seenPhones.has(p)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['staffContactList', i, 'contactNumber'],
            message: '이미 등록된 연락처입니다.',
          })
        }
        seenPhones.add(p)
      }
    }
  })
