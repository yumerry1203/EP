import { getSwitchClient } from '@repo/api/auth'
import { fetchCommonCodes, resetCommonCodes } from '@repo/common-code'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { useCallback } from 'react'

import { getDeviceIdForApiBody } from '@/core/deviceId'
import { authStorage } from '@/core/storage'
import { BIZ_ERROR_CODES, parseApiError } from '@/shared/config/api'
import { ENV } from '@/shared/config/env'
import { toHref } from '@/shared/lib/router'
import { MSG } from '@/shared/messages/ko'
import { useAlertStore } from '@/shared/stores/alertStore'
import { useCheckinModalStore } from '@/shared/stores/checkinModalStore'
import { useToastStore } from '@/shared/stores/toastStore'

import { useOrgListForChange } from './useOrgList'

/**
 * 조직 변경 페이지 상태 관리 hook
 * - app: `deviceInfo.deviceId` + Step 응답 시 완료 경로는 마이페이지 (`applyAppLoginStepResult`)
 * - web: `deviceInfo` 없음, 토큰 저장 후 마이페이지 (로그인 Step UI 없음)
 */
export const useOrgChangePage = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { data: organizations = [], isLoading } = useOrgListForChange()

  // force: DEVICE_CONFLICT(다른 기기 로그인) 발생 시 사용자가 '강제 로그인'을 택하면
  // forceLogin: true 로 동일 회사 전환을 재시도한다 (select-org useSelectClient 와 동일 UX).
  const handleChangeClick = useCallback(
    async (organizationId: string, force = false) => {
      try {
        if (ENV.APP_PLATFORM === 'app') {
          const deviceId = await getDeviceIdForApiBody()
          const result = await getSwitchClient(Number(organizationId), {
            deviceInfo: { deviceId },
            ...(force && { forceLogin: true }),
          })
          // 조직전환은 새 조직이 Step(3/4/5)을 요구해도, 이미 인증된 상태라 (auth) Step 화면이
          // 가드에 막혀 TODAY 로 튕긴다(=반쪽 전환·stale 화면). 그래서 로그인용 Step 네비게이션
          // (applyAppLoginStepResult)을 타지 않고, 새 세션 토큰만 적용한 뒤 내정보 탭에 머문다.
          // 사용자가 TODAY 탭을 누르면 그때 새 조직 데이터로 갱신된다. (단체복/일정 Step 은 추후
          // "행사 → 준비중 행사" 등에서 완료)
          if (result.accessToken) {
            await authStorage.setSession(
              result.accessToken,
              result.refreshToken ?? '',
              authStorage.isPersistMode()
            )
          }
          useToastStore.getState().success(MSG.org.changed)
          router.replace(toHref('/(app)/myinfo'))
        } else {
          const result = await getSwitchClient(
            Number(organizationId),
            force ? { forceLogin: true } : undefined
          )
          if (result.accessToken) await authStorage.setToken(result.accessToken)
          if (result.refreshToken) await authStorage.setRefreshToken(result.refreshToken)
          useToastStore.getState().success(MSG.org.changed)
          router.replace(toHref('/(app)/myinfo'))
        }
        // 회사 전환 시 회사 컨텍스트에 의존하는 캐시를 전면 폐기하고 공통코드를 재로드한다.
        // - TanStack Query: 모든 query 폐기 (회사별 데이터 잔존 방지)
        // - 공통코드: store 비움 → 새 회사 코드 fetch
        queryClient.clear()
        useCheckinModalStore.getState().closeCheckin()
        resetCommonCodes()
        await fetchCommonCodes()
      } catch (error) {
        const { code, message } = parseApiError(error, '')
        // 다른 기기 로그인 충돌은 일반 토스트가 아니라 앱 공용 확인 모달로 안내하고
        // '강제 로그인' 선택 시 forceLogin 으로 재시도한다.
        if (code === BIZ_ERROR_CODES.DEVICE_CONFLICT) {
          const confirmed = await useAlertStore.getState().showConfirm({
            title: '다른 기기에서 로그인 중',
            description: message,
            confirmText: '강제 로그인',
            cancelText: '취소',
          })
          if (confirmed) await handleChangeClick(organizationId, true)
          return
        }
        if (message) useToastStore.getState().error(message)
      }
    },
    [router, queryClient]
  )

  return {
    organizations,
    isLoading,
    handleChangeClick,
  }
}
