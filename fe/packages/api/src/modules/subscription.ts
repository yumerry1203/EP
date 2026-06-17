import { apiPost } from '../http/api-client'
import { type ClientListSearchItem } from './client-manage'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** 요금제 목록 검색 요청 */
export interface SubscriptionPlanSearchRequestV1 {
  planStatus?: string
}

/** 요금제 단건 조회 요청 */
export interface SubscriptionPlanRequestV1 {
  planNo: number
}

/**
 * 회사 구독 조회 요청 (Gateway `ClientSubscriptionRequestV1`).
 * OAS `required: ['planNo','subscriptionNo']`는 Java VO 상속 artifact —
 * OnSearch 검증 그룹에서 미검증, optional 유지.
 */
export interface ClientSubscriptionRequestV1 {
  subscriptionNo?: number
  planNo?: number
  billingCycle?: string
  changeReason?: string
  pageNum?: number
  pageSize?: number
  pageStart?: number
  searchList?: ClientListSearchItem[]
}

/** 요금제 VO */
export interface SubscriptionPlanVO {
  planNo: number
  planCode: string
  planName: string
  planDescription?: string
  planLevel?: number
  maxUserCount?: number
  maxOrgnzCount?: number
  maxEventCount?: number
  maxMonthlyMessageCount?: number
  allowAlimtalk: string
  allowMms: string
  monthlyPrice?: number
  annualPrice?: number
  trialDays?: number
  planStatus: string
  useYn: string
  sortOrder?: number
}

/** 회사 구독 정보 */
export interface ClientSubscriptionDtoV1 {
  subscriptionNo: number
  clientNo: number
  planNo: number
  planCode: string
  planName: string
  planLevel?: number
  billingCycle: string
  subscriptionStatus: string
  startDate?: string
  endDate?: string
  trialEndDate?: string
  nextBillingDate?: string
  maxUserCount?: number
  maxOrgnzCount?: number
  maxEventCount?: number
  maxMonthlyMessageCount?: number
  allowAlimtalk: string
  allowMms: string
  regAt?: string
}

// ─── API ─────────────────────────────────────────────────────────────────────

/**
 * POST .../subscription/getSubscriptionPlanList — 요금제 목록 조회
 * @param params - 요금제 검색 조건 (선택)
 * @returns 요금제 목록
 */
export const getSubscriptionPlanList = (
  params?: SubscriptionPlanSearchRequestV1
): Promise<SubscriptionPlanVO[]> =>
  apiPost('/subscription/getSubscriptionPlanList', params)

/**
 * POST .../subscription/getSubscriptionPlan — 요금제 단건 조회
 * @param planNo - 요금제 번호
 * @returns 요금제 상세 정보
 */
export const getSubscriptionPlan = (planNo: number): Promise<SubscriptionPlanVO> =>
  apiPost('/subscription/getSubscriptionPlan', { planNo })

/**
 * POST .../subscription/getClientSubscription — 현재 로그인 회사의 구독 정보 조회
 * @param params - 구독 필터 조건 (모든 필드 선택 — server-docs §getClientSubscription 기준)
 * @returns 회사 구독 정보
 */
export const getClientSubscription = (
  params: ClientSubscriptionRequestV1
): Promise<ClientSubscriptionDtoV1> =>
  apiPost('/subscription/getClientSubscription', params)
