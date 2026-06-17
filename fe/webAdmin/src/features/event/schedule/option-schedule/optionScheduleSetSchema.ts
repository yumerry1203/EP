import { z } from 'zod'

import {
  addScheduleTimeRangeZodIssues,
  scheduleTimeRangeZodFields,
} from '@/features/event/schedule/_shared/form-fields/scheduleTimeRange'

export const optionScheduleSetSchema = z
  .object({
    setName: z
      .string()
      .min(1, '옵션일정 세트명칭을 입력해 주세요.')
      .max(20, '최대 20자까지 입력 가능합니다.'),
    recipientType: z
      .enum(['all', 'partial', ''])
      .refine((v) => v !== '', { message: '접수 대상을 선택해 주세요.' }),
    deadline: z.date().nullable(),
    notes: z.string().max(200),
    ...scheduleTimeRangeZodFields,
  })
  .superRefine((data, ctx) => {
    if (!data.deadline) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: '접수 마감일을 선택해 주세요.',
        path: ['deadline'],
      })
    }
    addScheduleTimeRangeZodIssues(data, ctx, { mode: 'presence' })
  })

export type OptionScheduleSetFormValues = z.input<typeof optionScheduleSetSchema>
