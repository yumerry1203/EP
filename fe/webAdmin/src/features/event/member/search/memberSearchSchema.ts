import { z } from 'zod'

export const memberSearchSchema = z.object({
  keywordSelect: z.enum(['1', '2', '3', '4']),
  keyword: z.string(),
  orgnz: z.array(z.string()),
  multiSelect1: z.array(z.string()),
  multiSelect2: z.array(z.string()),
  multiSelect3: z.array(z.string()),
})

export type MemberSearchFormValues = z.infer<typeof memberSearchSchema>
