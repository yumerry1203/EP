import { isBefore, startOfDay } from 'date-fns'
import { z } from 'zod'

/** 서버 insertEventUniformSetting — uniformCategoryName·optionName 최대 50자 */
export const UNIFORM_CATEGORY_NAME_MAX = 50

const PAST_DATE_MESSAGE = '과거 일자는 선택할 수 없습니다.'

const sortableOptionItemSchema = z.object({
  id: z.string(),
  value: z.string(),
  removable: z.boolean().optional(),
  uniformOptionNo: z.number().optional(),
})

export const uniformSettingSchema = z
  .object({
    uniformCategoryName: z
      .string()
      .max(
        UNIFORM_CATEGORY_NAME_MAX,
        `단체복 명칭은 최대 ${UNIFORM_CATEGORY_NAME_MAX}자까지 입력할 수 있습니다.`
      ),
    deadlineOption: z.enum(['option1', 'option2']),
    deadlineDate: z.date().optional(),
    optionItems: z.array(sortableOptionItemSchema),
  })
  .superRefine((data, ctx) => {
    if (data.uniformCategoryName.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['uniformCategoryName'],
        message: '단체복 명칭을 입력해 주세요.',
      })
    }

    if (data.deadlineOption === 'option2') {
      if (!data.deadlineDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['deadlineDate'],
          message: '마감일을 선택해 주세요.',
        })
      } else if (isBefore(startOfDay(data.deadlineDate), startOfDay(new Date()))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['deadlineDate'],
          message: PAST_DATE_MESSAGE,
        })
      }
    }
  })

export type UniformSettingFormValues = z.input<typeof uniformSettingSchema>

export const buildDefaultUniformSettingFormValues = (): UniformSettingFormValues => ({
  uniformCategoryName: '',
  deadlineOption: 'option1',
  deadlineDate: undefined,
  optionItems: [
    { id: '1', value: '', removable: false },
    { id: '2', value: '' },
    { id: '3', value: '' },
    { id: '4', value: '' },
  ],
})
