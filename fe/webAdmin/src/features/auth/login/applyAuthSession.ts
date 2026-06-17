/**
 * 로그인/회사선택/조직전환 완료 후 세션 반영 유틸
 * - applyLoginComplete, applySelectClientSuccess, applySwitchClientSuccess
 * - 세션 반영 순수 함수들 — React 훅 미포함
 */
import { getApiErrorMessage } from '@repo/api'
import {
  isLoginCompleteStepData,
  type LoginCompleteStepData,
  type LoginStepResponseV1,
  type UserContextResponse,
} from '@repo/api/auth'

import { useAuthStore } from '@/entities/auth/store'
import { mapLoginResultToUserContext, mapServerUserRoleToUserRole } from '@/entities/auth/types'
import { ME_QUERY_KEY, meQueryKey } from '@/entities/auth/useGetMe'
import { navigateAfterLoginByRole, type NavigateFn } from '@/features/auth/authSessionNavigation'
import { refreshAuthContextFromServer } from '@/features/auth/refreshAuthContext'
import { queryClient } from '@/shared/config/query-client'
import { fetchUserContext } from '@/shared/lib/auth/fetchUserContext'
import { isRateLimitApiError } from '@/shared/lib/apiErrorUtils'
import { getAccessToken, withPersistWriteSuppressed } from '@/shared/lib/auth/storage'
import {
  isSwitchClientInProgress,
  setSwitchClientInProgress,
} from '@/shared/lib/auth/switchClientState'

// ─── Retry 상수 (getSwitchClient 직후 getUserContext) ─────────────────────────

/** `getSwitchClient` 직후 `getUserContext` — 일시 레이트리밋 시 서버가 준 RT는 유지하고 백오프 재시도 */
export const SWITCH_GET_CONTEXT_MAX_ATTEMPTS = 5
export const SWITCH_GET_CONTEXT_BASE_DELAY_MS = 1_000
export const SWITCH_GET_CONTEXT_MAX_DELAY_MS = 15_000

// ─── Private helpers ─────────────────────────────────────────────────────────

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

const getUserContextAfterSwitchWithRetry = async (): Promise<UserContextResponse> => {
  let lastErr: unknown
  for (let attempt = 0; attempt < SWITCH_GET_CONTEXT_MAX_ATTEMPTS; attempt++) {
    try {
      return await fetchUserContext()
    } catch (e) {
      lastErr = e
      const canRetry = isRateLimitApiError(e) && attempt < SWITCH_GET_CONTEXT_MAX_ATTEMPTS - 1
      if (!canRetry) throw e
      const delay = Math.min(
        SWITCH_GET_CONTEXT_BASE_DELAY_MS * 2 ** attempt,
        SWITCH_GET_CONTEXT_MAX_DELAY_MS
      )
      await sleep(delay)
    }
  }
  throw lastErr
}

const navigateAfterLoginComplete = (userRole: string | undefined, navigate: NavigateFn): void => {
  navigateAfterLoginByRole(mapServerUserRoleToUserRole(userRole), navigate)
}

/** 약관 재동의 상태를 스토어에 반영하고, 재동의 필요 시 해당 화면으로 이동. 이동했으면 true 반환 */
const applyPendingReagree = (
  stepData: LoginCompleteStepData | null,
  navigate: NavigateFn
): boolean => {
  useAuthStore
    .getState()
    .setPendingReagreeTerms(
      stepData?.termsReagreeRequired ? (stepData.reagreeTermsList ?? []) : null
    )
  if (stepData?.termsReagreeRequired) {
    navigate({ to: '/auth/terms-reagree' })
    return true
  }
  return false
}

/**
 * Step 99: LoginCompleteStepData → 스토어 반영 + 네비게이션
 * - applyLoginComplete, useLogin(step 99) 공용
 */
const applyLoginComplete = async (
  stepData: LoginCompleteStepData,
  at: string,
  rt: string,
  navigate: NavigateFn,
  rememberMe?: boolean,
  skipNavigation?: boolean
): Promise<void> => {
  const user = mapLoginResultToUserContext(stepData)
  const currentClient = { clientNo: stepData.clientNo, clientName: stepData.clientName }
  useAuthStore.getState().setAuth(user, at, rt, currentClient, rememberMe)

  // getUserContext는 setAuth 이후 보강 작업(orgnzName 등 동기화).
  // 배포 중 일시적 서버 오류 등으로 실패해도 AT/RT는 이미 유효하므로 로그인은 진행한다.
  // 실패 시 useGetMe가 인증 화면 진입 후 자동 재조회한다.
  try {
    await refreshAuthContextFromServer()
  } catch {
    queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY })
  }

  if (applyPendingReagree(stepData, navigate)) return
  if (skipNavigation) return
  navigateAfterLoginComplete(stepData.userRole, navigate)
}

/**
 * AT+RT만 있고 stepData에 사용자 정보 없을 때 getUserContext로 보완 (앱 쪽 로그인 step 필드와 연동되는 경로).
 * 웹은 step을 설정하지 않으며, 로그인 직후 이동은 `navigateAfterLoginByRole`와 동일 규칙.
 */
const applyLoginFromContext = async (
  at: string,
  rt: string,
  navigate: NavigateFn,
  rememberMe: boolean,
  skipNavigation?: boolean
): Promise<void> => {
  // AT+RT를 getUserContext 전에 즉시 반영 — 비동기 대기 중 refresh 발동 시 새 RT 사용
  // persist 기록은 setAuth에서 1회만 — 중간 상태(RT 신규 + currentClient 구) storage 이벤트 방지
  withPersistWriteSuppressed(() => {
    useAuthStore.getState().setTokens(at, rt)
  })
  const ctx = await fetchUserContext()
  const user = ctx.currentUser
  const currentClient = ctx.currentClient
    ? { clientNo: ctx.currentClient.clientNo, clientName: ctx.currentClient.clientName }
    : null
  useAuthStore.getState().setAuth(user, at, rt, currentClient, rememberMe)
  queryClient.setQueryData(meQueryKey(useAuthStore.getState().authEpoch), ctx)
  if (skipNavigation) return
  navigateAfterLoginByRole(user.userRole, navigate)
}

// ─── Public exports ──────────────────────────────────────────────────────────

/** getUserContext 등 로그인 후속 단계 실패 시 — 반쯤만 로그인된 상태로 네비게이션하지 않도록 */
export const runLoginFollowUpOrRecover = async (
  alertError: (msg: string) => Promise<unknown>,
  fn: () => Promise<void>
): Promise<void> => {
  try {
    await fn()
  } catch (e) {
    // 에러 문구는 서버 message 그대로(FE 폴백 없음). 네트워크/5xx 는 client.ts 가 문구 제공.
    const message = getApiErrorMessage(e, '')
    if (message) await alertError(message)
    useAuthStore.getState().clearAuth()
  }
}

export type ApplySelectClientSuccessOptions = {
  /**
   * true: 헤더 조직 전환 등 — 약관 재동의 리다이렉트는 유지, 나머지 네비게이션 생략
   */
  skipNavigation?: boolean
  /**
   * 로그인 폼의 "로그인 기억" 선택값. 직접 로그인(단일 회사) 경로에서 setAuth 까지 전달.
   * 회사 선택(step 2) 경로는 useLogin tempToken 분기에서 setAuthRemember 로 이미 반영되므로 생략 가능(undefined → store 값 폴백).
   */
  rememberMe?: boolean
}

/**
 * 회사 선택(step 2 완료) 성공 시 공통 처리: 스토어 반영 + 권한별 이동
 * - useSelectClient onSuccess 에서 사용
 * - store 접근은 모두 getState()로 통일 (클로저 스냅샷 방지)
 */
export const applySelectClientSuccess = async (
  response: LoginStepResponseV1,
  navigate: NavigateFn,
  options?: ApplySelectClientSuccessOptions
): Promise<void> => {
  const { skipNavigation, rememberMe } = options ?? {}

  if (response.accessToken && isLoginCompleteStepData(response.stepData)) {
    await applyLoginComplete(
      response.stepData,
      response.accessToken,
      response.refreshToken ?? '',
      navigate,
      rememberMe,
      skipNavigation
    )
    return
  }

  // 앱 전용 step(3~5) 등: AT만 있는 경우 — webAdmin은 getUserContext로 보완
  if (response.accessToken) {
    await applyLoginFromContext(
      response.accessToken,
      response.refreshToken ?? '',
      navigate,
      rememberMe ?? true,
      skipNavigation
    )
  }
}

/**
 * 조직 전환(switchClient) 성공 시 처리.
 * 기본: getUserContext → ctx.currentUser → 단일 setAuth + setQueryData.
 * 레이트리밋: 서버가 이미 RT를 회전시킨 뒤이므로 구 RT로 롤백하지 않고, getUserContext만 백오프 재시도.
 * 재시도 모두 실패 시 stepData가 LoginComplete 형태면 mapLoginResultToUserContext로 최소 setAuth + ME invalidate.
 *
 * handleSwitchClient 가 Web Lock 으로 API·본 함수까지 직렬화. in-flight guard 로 동일 탭 중복 방지.
 */
export const applySwitchClientSuccess = async (
  response: LoginStepResponseV1,
  navigate: NavigateFn
): Promise<void> => {
  if (isSwitchClientInProgress()) return
  setSwitchClientInProgress(true)

  try {
    const at = response.accessToken ?? ''
    const rt = response.refreshToken ?? ''

    // AT+RT를 getUserContext 전에 즉시 반영 — 비동기 대기 중 refresh 발동 시 새 RT 사용
    // (setAccessToken만 하면 Zustand RT가 구 토큰이라 refresh 실패 → 강제 로그아웃)
    // persist 기록은 setAuth에서 1회만 — 중간 상태(RT 신규 + currentClient 구) storage 이벤트 방지
    withPersistWriteSuppressed(() => {
      useAuthStore.getState().setTokens(at, rt)
    })

    let ctx: UserContextResponse
    try {
      ctx = await getUserContextAfterSwitchWithRetry()
    } catch (e) {
      const stepData = isLoginCompleteStepData(response.stepData) ? response.stepData : null
      if (stepData != null && getAccessToken() === at) {
        const user = mapLoginResultToUserContext(stepData)
        const currentClient = { clientNo: stepData.clientNo, clientName: stepData.clientName }
        useAuthStore.getState().setAuth(user, at, rt, currentClient)
        if (applyPendingReagree(stepData, navigate)) return
        navigateAfterLoginByRole(user.userRole, navigate)
        return
      }
      throw e
    }

    // Stale call guard: 비동기 getUserContext 동안 다른 전환이 AT를 덮어썼으면
    // 이 호출의 결과는 무효 — 최신 전환이 처리하도록 bail out
    if (getAccessToken() !== at) return

    const user = ctx.currentUser
    const currentClient = ctx.currentClient
      ? { clientNo: ctx.currentClient.clientNo, clientName: ctx.currentClient.clientName }
      : null

    useAuthStore.getState().setAuth(user, at, rt, currentClient)

    const epoch = useAuthStore.getState().authEpoch
    queryClient.setQueryData(meQueryKey(epoch), ctx)

    const stepData = isLoginCompleteStepData(response.stepData) ? response.stepData : null
    if (applyPendingReagree(stepData, navigate)) return

    navigateAfterLoginByRole(user.userRole, navigate)
  } finally {
    setSwitchClientInProgress(false)
  }
}
