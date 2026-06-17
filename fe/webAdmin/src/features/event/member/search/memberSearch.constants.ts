import type { MemberSearchKeywordKey } from '../memberListSearch'

export type MemberSearchFormDefaultValues = {
  keywordSelect: MemberSearchKeywordKey
  keyword: string
  orgnz: string[]
  multiSelect1: string[]
  multiSelect2: string[]
  multiSelect3: string[]
}

export const createMemberSearchFormDefaultValues = (): MemberSearchFormDefaultValues => ({
  keywordSelect: '1',
  keyword: '',
  orgnz: [],
  multiSelect1: [],
  multiSelect2: [],
  multiSelect3: [],
})

