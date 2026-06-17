import type { LoginCompleteStepData, LoginStepNo, LoginStepResponseV1 } from '@repo/api/auth'
import { inferLoginStepNo, isClientSelectStepData, isLoginCompleteStepData } from '@repo/api/auth'
import { router } from 'expo-router'

import { authStorage } from '@/core/storage'
import { toHref } from '@/shared/lib/router'
import { MSG } from '@/shared/messages/ko'
import { toClientSelectItem, useAuthFlowStore } from '@/shared/stores/authFlowStore'
import { useAuthStore } from '@/shared/stores/authStore'
import { useLoginStepSnapshotStore } from '@/shared/stores/loginStepSnapshotStore'
import { usePendingLandingStore } from '@/shared/stores/pendingLandingStore'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * 약관 재동의 게이트 — stepData 에 `termsReagreeRequired === true` 가 있으면
 * 재동의 리스트를 store 에 적재하고 `/(auth)/terms-reagree` 로 보낸다.
 *
 * @returns true 이면 호출자가 이후 라우팅(`completeHref`)을 건너뛰어야 함.
 *
 * @todo 기획·디자인 확정 후 보강:
 *   1. 거부 UX (`terms-reagree` 화면에서 사용자가 동의 거부) — 강제 로그아웃 vs 로그인 복귀 vs 머무름
 *   2. `pendingEventList` 처리 — 동일 stepData 에 들어올 수 있음. 현재는 drop.
 *      (자동 모달 / `/(app)/myinfo/pending-events` redirect / 토스트 중 결정 필요)
 */
const routeToTermsReagreeIfNeeded = (stepData: LoginCompleteStepData | undefined): boolean => {
  if (!stepData) return false
  if (stepData.termsReagreeRequired !== true) return false
  const list = stepData.reagreeTermsList ?? []
  if (list.length === 0) {
    // 서버가 termsReagreeRequired=true 를 보냈는데 reagreeTermsList 가 비어 있는 응답 정합성 이슈.
    // 게이트 우회 가능성이 있으나, 화면에서 진행 버튼 없이 사용자 stuck 을 막기 위해 일단 통과.
    // @todo 백엔드 정책 확정 후 강제 로그아웃·재시도 등 보강.
    if (__DEV__) {
      console.warn(
        '[terms-reagree] termsReagreeRequired=true but reagreeTermsList is empty — fallback to skip'
      )
    }
    return false
  }

  useAuthFlowStore.getState().setPendingReagreeTermsList(list)
  router.replace(toHref('/(auth)/terms-reagree'))
  return true
}

export interface ApplyAppLoginStepOptions {
  /**
   * Step 99(또는 토큰만 있는 완료) 시 이동 경로.
   * 로그인 기본 `/(app)/today`, 조직 전환 `/(app)/myinfo` 등.
   */
  completeRedirect?: string
  /** 완료 시 성공 토스트 (기본: 로그인되었습니다.) */
  successMessage?: string
  /** 현재 Step 번호. 동일 Step 라우트로의 불필요한 replace 방지. */
  currentStep?: LoginStepNo
  /**
   * 토큰 영구 보관 여부 (자동로그인).
   * - true: SecureStore 영구 저장 (앱 종료 후에도 자동로그인)
   * - false: 메모리만 (앱 종료 시 소실)
   * - 미지정: `authStorage`의 기억된 모드 유지 (멀티 step 진행 중 stickiness)
   */
  persistTokens?: boolean
}

const persistStepTokens = async (
  result: LoginStepResponseV1,
  stepNo: LoginStepNo | undefined,
  persistTokens?: boolean
): Promise<void> => {
  // persistTokens 명시 시 그 값, 없으면 직전 세션의 보관 모드 유지
  const persist = persistTokens ?? authStorage.isPersistMode()
  if (stepNo === 2 && result.tempToken) {
    // TEMP 토큰(회사선택 전이)은 메모리만 — keychain 영속 시 잔류·콜드스타트 Bearer 재시도 방지.
    // persist 는 자동로그인 stickiness 보존용으로만 전달(실제 keychain 기록은 Step99 실제 토큰부터).
    await authStorage.setTempSession(result.tempToken, persist)
    return
  }
  if (result.accessToken) {
    await authStorage.setSession(result.accessToken, result.refreshToken ?? '', persist)
  }
}

/**
 * Gateway `clientType === app` — api-docs `stepNo`에 따라 화면 분기 (3~5 전용 라우트).
 *
 * 약관 재동의 (`termsReagreeRequired === true`) 가드는 case 99 와 stepNo==null fallback 에서 처리.
 * case 2 의 ClientSelectStepData 는 `termsReagreeRequired` 를 포함하지 않음 (서버 컨트랙트 — LoginCompleteStepData 만 보유).
 *
 * @todo `result.stepData.pendingEventList` 처리 — 디자인·기획 확정 후 보강.
 *   appUser 초대 알림 후보 (자동 모달 / `/(app)/myinfo/pending-events` redirect / 토스트 중 결정 필요).
 *   현재는 drop.
 */
export const applyAppLoginStepResult = async (
  result: LoginStepResponseV1,
  options?: ApplyAppLoginStepOptions
): Promise<void> => {
  const completeHref = options?.completeRedirect ?? '/(app)/today'
  const successToast = options?.successMessage ?? MSG.auth.loggedIn

  const setClientSelect = useAuthFlowStore.getState().setClientSelect
  const clearClientSelect = useAuthFlowStore.getState().clearClientSelect
  const setAuthenticated = useAuthStore.getState().setAuthenticated
  const setSnapshot = useLoginStepSnapshotStore.getState().setSnapshot

  const stepNo = result.stepNo ?? inferLoginStepNo(result)

  if (stepNo == null) {
    if (result.tempToken && isClientSelectStepData(result.stepData)) {
      await persistStepTokens(result, 2, options?.persistTokens)
      const clientList = result.stepData.clientList ?? []
      setClientSelect(result.tempToken, clientList.map(toClientSelectItem))
      if (options?.currentStep !== 2) {
        router.replace(toHref('/(auth)/select-org'))
      }
      return
    }
    if (result.accessToken) {
      await persistStepTokens(result, 99, options?.persistTokens)
      clearClientSelect()
      setSnapshot(null)
      const stepData = isLoginCompleteStepData(result.stepData) ? result.stepData : undefined
      // 약관 재동의가 필요하면 `setAuthenticated(true)` 를 호출하지 않음.
      // (auth) layout 가드가 인증 상태에서 즉시 `/(app)/today` 로 redirect 해 약관 화면이 렌더링되지 않기 때문.
      // 동의 완료 후 useTermsReagree.onSuccess 에서 setAuthenticated + redirect 수행.
      if (routeToTermsReagreeIfNeeded(stepData)) return
      setAuthenticated(true)
      useToastStore.getState().success(successToast)
      // 비로그인 딥링크/푸시 진입 시 보류된 목표가 있으면 그 화면으로 복귀 (없으면 기본 경로)
      router.replace(toHref(usePendingLandingStore.getState().consumePending() ?? completeHref))
    }
    return
  }

  await persistStepTokens(result, stepNo, options?.persistTokens)

  switch (stepNo) {
    case 2: {
      if (result.tempToken && isClientSelectStepData(result.stepData)) {
        const clientList = result.stepData.clientList ?? []
        setClientSelect(result.tempToken, clientList.map(toClientSelectItem))
        if (options?.currentStep !== 2) {
          router.replace(toHref('/(auth)/select-org'))
        }
      }
      break
    }
    case 3:
      setSnapshot(result)
      if (options?.currentStep !== 3) {
        router.replace(toHref('/(auth)/login-step/participation'))
      }
      break
    case 4:
      setSnapshot(result)
      if (options?.currentStep !== 4) {
        router.replace(toHref('/(auth)/login-step/uniform'))
      }
      break
    case 5:
      setSnapshot(result)
      if (options?.currentStep !== 5) {
        router.replace(toHref('/(auth)/login-step/schedule'))
      }
      break
    case 99: {
      setSnapshot(null)
      clearClientSelect()
      const stepData = isLoginCompleteStepData(result.stepData) ? result.stepData : undefined
      // 약관 재동의 진입 시에는 setAuthenticated(true) 호출을 미룬다.
      // (auth) layout 가드가 isAuthenticated=true 면 즉시 /(app)/today 로 redirect 해
      // terms-reagree 라우트가 실제 렌더링되지 않기 때문. 동의 완료 후 useTermsReagree.onSuccess 에서 처리.
      if (routeToTermsReagreeIfNeeded(stepData)) break
      setAuthenticated(true)
      useToastStore.getState().success(successToast)
      // 비로그인 딥링크/푸시 진입 시 보류된 목표가 있으면 그 화면으로 복귀 (없으면 기본 경로)
      router.replace(toHref(usePendingLandingStore.getState().consumePending() ?? completeHref))
      break
    }
    default:
      break
  }
}

/**
 * 로그인 Step(3~5)을 보류·종료하고 행사 탭으로 진입한다.
 * 서버 API 호출 없이 snapshot 정리 + 인증 상태만 갱신 — 사용자는 추후
 * "행사 → 준비중 행사" 메뉴에서 재선택/재응답할 수 있다.
 * 공통 사용처: Step4 단체복 skip · Step5 옵션일정 skip · Step3 마감(EF_EVENT_CLOSED) 종료.
 */
export const exitLoginStepToEvents = (): void => {
  useLoginStepSnapshotStore.getState().setSnapshot(null)
  useAuthStore.getState().setAuthenticated(true)
  router.replace(toHref('/(app)/events'))
}
