/**
 * features/orgnz - 조직 관리 관련 타입
 * FSD: feature model 타입만 export
 */
export type OrgnzModalType =
  | 'upload'
  | 'progress'
  | 'result'
  | 'edit'
  | 'moveOrgnz'

export interface OrgnzMember extends Record<string, unknown> {
  id: string
  userCode?: string
  userName: string
  officePosition?: string
  officeDuty?: string
}
