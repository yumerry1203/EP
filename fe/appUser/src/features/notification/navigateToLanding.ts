import * as Linking from 'expo-linking'
import { router } from 'expo-router'

import {
  NOTI_LANDING_KEY,
  type NotiLandingParams,
  resolveNotiLanding,
} from '@/entities/notification/notiLanding'
import { toHref } from '@/shared/lib/router'
import { useAuthStore } from '@/shared/stores/authStore'
import { useCheckinModalStore } from '@/shared/stores/checkinModalStore'
import { usePendingLandingStore } from '@/shared/stores/pendingLandingStore'

/** URL 쿼리 값 정규화 — 중복 쿼리는 첫 값, 빈 문자열은 undefined */
const firstParam = (value: string | string[] | undefined): string | undefined => {
  const v = Array.isArray(value) ? value[0] : value
  return v && v.length > 0 ? v : undefined
}

/**
 * 앱 스킴 딥링크 URL → navigateToLanding.
 *
 * `moggoji://landing?route=APP_HOME_0201_P&eventCode=..&scheduleCode=..` 를 파싱한다.
 * **FCM 푸시 `data.link` 와 알림톡 버튼이 동일한 단일 스킴 URL 형식**으로 이 진입점에 수렴한다.
 * (`app/landing.tsx` 는 Expo Router 가 이미 파싱한 쿼리를 직접 `navigateToLanding` 에 전달)
 */
export const navigateToLandingUrl = (url: string, opts?: { replace?: boolean }): void => {
  const { queryParams } = Linking.parse(url)
  navigateToLanding(
    firstParam(queryParams?.route),
    {
      eventId: firstParam(queryParams?.eventCode),
      scheduleId: firstParam(queryParams?.scheduleCode),
      optionScheduleNo: firstParam(queryParams?.optionScheduleNo),
      popup: firstParam(queryParams?.popup),
    },
    opts
  )
}

/**
 * 알림 랜딩 실행 — 화면키 + 대상 식별자 → 라우팅(+특수 동작).
 *
 * **FCM 푸시 탭(`useFcmNavigation`)** 과 **앱 스킴 진입(`app/landing` — 알림톡 등 외부 채널)** 의
 * 공용 진입점. 두 채널 모두 동일한 스킴 URL(`moggoji://landing?route=..`) 형식으로 들어와
 * 같은 화면키 어휘·동작으로 이 함수에 수렴한다.
 *
 * @param landingRoute 서버 화면키(NOTI_LANDING_KEY). 없으면 무시.
 * @param params 대상 식별자(eventId/scheduleId)
 * @param replace history 치환 여부 — 스킴 landing 엔트리는 기록에 남기지 않도록 `true`.
 */
export const navigateToLanding = (
  landingRoute: string | undefined,
  params: NotiLandingParams,
  { replace = false }: { replace?: boolean } = {}
): void => {
  if (!landingRoute) return

  // 체크인 팝업(APPPU-019): TODAY 이동 + 해당 일정 체크인 모달 오픈
  if (landingRoute === NOTI_LANDING_KEY.TODAY_CHECKIN_POPUP && params.scheduleId) {
    useCheckinModalStore.getState().openCheckin(params.scheduleId)
  }

  const path = resolveNotiLanding(landingRoute, params) ?? '/(app)/events'

  // 비로그인 상태면 목표를 보류 저장 — (app) 가드가 로그인으로 보낸 뒤,
  // 로그인 완료(applyAppLoginStepResult) 시 이 경로로 복귀시킨다.
  if (!useAuthStore.getState().isAuthenticated) {
    usePendingLandingStore.getState().setPending(path)
  }

  const href = toHref(path)
  if (replace) router.replace(href)
  else router.push(href)
}
