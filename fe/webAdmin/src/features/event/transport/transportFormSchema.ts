/**
 * 교통수단 등록/수정 폼 Zod 스키마.
 *
 * UI 사양: WEB_EM_060101_POP (Figma node 5120:47925)
 * - 좌석 수 · 항공사 · 항공편 · 탑승 마감시간 정보를 디자인 정합으로 검증한다.
 * - 탑승 마감시간: "출발 시간 [숫자] 분 전" 숫자 입력 (0~9999, 최대 4자리).
 */
import * as z from 'zod'

export const transportFormSchema = z
  .object({
    transportType: z.enum(['BUS', 'AIR']),
    transportProviderName: z.string().optional(),
    transportIdentifier: z.string(),
    // RHF v7 useController 는 _formValues[name] === undefined 일 때 마운트 시점에
    // 캐시된 defaultValue 로 폴백한다(수정 모드에서 "40"→"4"→"" 입력 시 "40" 으로
    // snap back 되는 버그). 빈 값은 null 로 보관해 폴백을 회피한다.
    seatCapacityCount: z
      .number({ message: '좌석 수를 입력해 주세요.' })
      .min(1, '좌석 수는 1 이상 9999 이하로 입력해 주세요.')
      .max(9999, '좌석 수는 1 이상 9999 이하로 입력해 주세요.')
      .nullable()
      .optional(),
    /**
     * 탑승 마감시간 — 출발 N분 전 (0 ~ 9999, 4자리).
     * 빈 값은 null (RHF v7 undefined 폴백 회피).
     */
    boardingDeadlineMinutes: z
      .number({ message: '탑승 마감시간을 입력해 주세요.' })
      .min(0, '탑승 마감시간은 0 이상 9999 이하로 입력해 주세요.')
      .max(9999, '탑승 마감시간은 0 이상 9999 이하로 입력해 주세요.')
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    // transportIdentifier: BUS = 버스 번호(최대 10자), AIR = 항공편(영문+숫자, 3~8자)
    if (!data.transportIdentifier?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: data.transportType === 'BUS' ? '버스 번호를 입력해 주세요.' : '항공편을 입력해 주세요.',
        path: ['transportIdentifier'],
      })
    } else if (data.transportType === 'AIR') {
      if (!/^[A-Za-z0-9]+$/.test(data.transportIdentifier)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: '항공편은 영문/숫자만 입력 가능합니다.',
          path: ['transportIdentifier'],
        })
      } else if (data.transportIdentifier.length < 3 || data.transportIdentifier.length > 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: '항공편은 3~8자로 입력해 주세요.',
          path: ['transportIdentifier'],
        })
      }
    } else if (data.transportType === 'BUS' && data.transportIdentifier.length > 10) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '버스 번호는 최대 10자까지 입력 가능합니다.',
        path: ['transportIdentifier'],
      })
    }

    // 항공사: AIR 전용 — 영문/한글만, 최대 10자
    if (data.transportType === 'AIR') {
      const name = data.transportProviderName?.trim() ?? ''
      if (!name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: '항공사를 입력해 주세요.',
          path: ['transportProviderName'],
        })
      } else if (name.length > 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: '항공사는 최대 10자까지 입력 가능합니다.',
          path: ['transportProviderName'],
        })
      } else if (!/^[가-힣A-Za-z\s]+$/.test(name)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: '항공사는 영문/한글만 입력 가능합니다.',
          path: ['transportProviderName'],
        })
      }
    }

    if (data.seatCapacityCount == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '좌석 수를 입력해 주세요.',
        path: ['seatCapacityCount'],
      })
    }

    if (data.boardingDeadlineMinutes == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '탑승 마감 시간을 선택해 주세요.',
        path: ['boardingDeadlineMinutes'],
      })
    }
  })

export type TransportFormValues = z.infer<typeof transportFormSchema>

/**
 * 폼 값이 제출 가능한 상태인지 검사하는 순수 함수.
 * TransportFormModal 확인 버튼 활성화 판단 + superRefine 검증 조건 SSOT.
 *
 * NOTE: superRefine 조건과 동기화 필수. 스키마를 변경하면 이 함수도 함께 수정.
 */
export const isTransportFormSubmittable = (v: TransportFormValues): boolean => {
  if (!v.transportIdentifier?.trim()) return false
  if (v.seatCapacityCount == null || v.seatCapacityCount < 1 || v.seatCapacityCount > 9999)
    return false
  if (
    v.boardingDeadlineMinutes == null ||
    v.boardingDeadlineMinutes < 0 ||
    v.boardingDeadlineMinutes > 9999
  )
    return false
  if (v.transportType === 'AIR') {
    const airline = v.transportProviderName?.trim() ?? ''
    if (!airline) return false
    if (airline.length > 10) return false
    if (!/^[가-힣A-Za-z\s]+$/.test(airline)) return false
    if (v.transportIdentifier.length < 3 || v.transportIdentifier.length > 8) return false
    if (!/^[A-Za-z0-9]+$/.test(v.transportIdentifier)) return false
  }
  if (v.transportType === 'BUS' && v.transportIdentifier.length > 10) return false
  return true
}
