import { useCallback,useMemo } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { useGetMe } from '@/entities/auth/useGetMe'
import { type SelectBoxItem } from '@/shared/components/combobox'

import { useSwitchClient } from './login/useSwitchClient'

/**
 * 헤더 조직 전환 Combobox 전용 훅
 *
 * - getUserContext 응답의 clientList를 Combobox items로 변환
 * - 다른 회사 선택 시 POST /step/getSwitchClient → applySwitchClientSuccess: setTokens 후 getUserContext(레이트리밋 백오프)·실패 시 stepData 폴백 → /event/list 등
 * - ME_QUERY_KEY와 동일한 queryKey 사용 → 마이페이지 조직관리 탈퇴 후 자동 갱신
 *
 * COMPONENT-GUIDE: API 호출·비즈니스 로직은 model 훅에서 담당
 */
export const useOrgSwitch = () => {
  const currentClient = useAuthStore((s) => s.currentClient)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  const { data: meData } = useGetMe({ enabled: isAuthenticated })
  const switchClientMutation = useSwitchClient()

  const orgItems = useMemo((): SelectBoxItem[] => {
    // getUserContext clientList 기준으로 목록 구성
    if (meData?.clientList?.length) {
      const seen = new Set<number>()
      return meData.clientList.reduce<SelectBoxItem[]>((acc, org) => {
        if (seen.has(org.clientNo)) return acc
        seen.add(org.clientNo)
        acc.push({
          value: org.clientNo.toString(),
          label: org.clientName,
        })
        return acc
      }, [])
    }

    // API 데이터 로드 전 fallback: 현재 선택 조직만 표시
    if (!currentClient) return []
    return [
      {
        value: currentClient.clientNo.toString(),
        label: currentClient.clientName,
      },
    ]
  }, [meData, currentClient])

  const currentValue = currentClient?.clientNo?.toString() ?? ''

  const handleOrgChange = useCallback(
    (value: string) => {
      if (!value) return
      if (switchClientMutation.isPending) return
      const clientNo = Number(value)
      // 현재 조직을 다시 선택한 경우 무시
      if (clientNo === currentClient?.clientNo) return
      void switchClientMutation.handleSwitchClient({ clientNo })
    },
    [currentClient?.clientNo, switchClientMutation]
  )

  return {
    orgItems,
    currentValue,
    handleOrgChange,
    /** 조직 전환 중 Combobox 비활성화용 */
    isOrgSwitching: switchClientMutation.isPending,
  }
}
