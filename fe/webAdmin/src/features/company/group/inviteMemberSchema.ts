/**
 * 구성원 초대 폼 스키마 (InviteMemberPopup 개별 초대 탭)
 *
 * 위치: features/company/group/ root (implicit shared)
 * - 소비처: invite/, list/ 두 sub-feature
 * - 형제 sub-feature 직접 import 금지(ARCHITECTURE §2.B)이므로 root 에 둠
 */
import * as z from 'zod'

import { PHONE_DIGITS_PATTERN } from '@/shared/lib/validation/primitives'

export const inviteMemberFormSchema = z
  .object({
    email: z
      .string()
      .min(1, '이메일 주소를 다시 확인해 주세요.')
      .email('이메일 주소를 다시 확인해 주세요.'),
    userName: z
      .string()
      .min(1, '이름을 입력해 주세요.')
      .min(2, '2자 이상 입력해 주세요.')
      .max(15, '15자 이내로 입력해 주세요.'),
    mobileNo: z
      .string()
      .min(1, '휴대전화번호를 확인해 주세요.')
      .regex(PHONE_DIGITS_PATTERN, '휴대전화 형식이 올바르지 않습니다. (예: 01012345678)'),
    userRole: z.string().min(1, '권한을 선택해 주세요.'),
    /** 소속 조직 — insertInviteUser 의 orgnzNo (Select 값이라 string, 전송 시 Number 변환) */
    orgnzNo: z.string().min(1, '소속 조직을 선택해 주세요.'),
    officePosition: z.string().min(1, '직급을 선택해 주세요.'),
    officeDuty: z.string().min(1, '직책을 선택해 주세요.'),
    /** 행사 제목 (표시 전용 — API 미전송) */
    eventTitle: z.string().optional(),
    /** 행사 코드(표시·추적용) */
    eventCode: z.string().optional(),
    /** 행사 번호 — insertInviteUser 의 eventNo */
    eventNo: z.number().optional(),
    /** 행사 권한 (O/P) — 행사 선택 시 조건부 필수 (eventRole) */
    eventRole: z.string().optional(),
    /** 참가자명(별명) — API eventNickname 으로 전송. 선택(미입력 시 서버가 구성원명으로 폴백) */
    eventNickname: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    // 행사(eventNo) 선택 시 행사 권한은 서버 필수
    // (server-docs insertInviteUser: eventNo 동반 시 eventRole 필수)
    if (data.eventNo != null && !data.eventRole) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['eventRole'],
        message: '행사 권한을 선택해 주세요.',
      })
    }
  })
export type InviteMemberFormData = z.infer<typeof inviteMemberFormSchema>
