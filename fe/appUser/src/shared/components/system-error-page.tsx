import IconErrorNetwork from '@assets/images/common/icon_error_network.svg'
import IconErrorTemporary from '@assets/images/common/icon_error_temporary.svg'
import IconCancelBlack from '@assets/images/icons/icon_cancel_black.svg'
import { useCallback } from 'react'
import { Platform, Pressable, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { haptic } from '@/shared/lib/haptic'
import { useSystemErrorStore } from '@/shared/stores/systemErrorStore'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

interface VariantConfig {
  Icon: React.FC<{ width?: number; height?: number }>
  title: string
  description: string
}

const VARIANT_CONFIG: Record<'network' | 'temporary', VariantConfig> = {
  network: {
    Icon: IconErrorNetwork,
    title: '네트워크에 연결할 수 없습니다',
    description: '모바일 데이터 또는 Wi-Fi 연결 상태를 확인 후\n다시 시도해 주세요.',
  },
  temporary: {
    Icon: IconErrorTemporary,
    title: '일시적인 오류가 발생했습니다',
    description: '서비스 이용에 불편을 드려 죄송합니다.\n잠시 후 다시 이용해 주세요.',
  },
}

/**
 * 시스템 에러 풀스크린 오버레이 (기획: APP_CM_04_P, APP_CM_06_P)
 *
 * - `useSystemErrorStore.type` 이 null 이 아닐 때만 렌더
 * - 절대 위치로 RootLayoutContent 에 마운트 → 모든 라우트 위 오버레이
 * - 재시도 버튼은 store 에 저장된 `retry` fn 실행. 실패가 지속되면 다음 onError 사이클에서 동일 화면이 다시 show 되어 유지됨
 */
export const SystemErrorPage = () => {
  const type = useSystemErrorStore((s) => s.type)
  const retry = useSystemErrorStore((s) => s.retry)
  const isRetrying = useSystemErrorStore((s) => s.isRetrying)
  const setRetrying = useSystemErrorStore((s) => s.setRetrying)
  const hide = useSystemErrorStore((s) => s.hide)

  const handleRetry = useCallback(async () => {
    if (!retry || isRetrying) return
    haptic.press()
    setRetrying(true)
    try {
      await retry()
      // 재시도 성공 시 hide. 실패 시 (throw 또는 onError 재진입) 동일 화면 유지.
      hide()
    } catch {
      // 실패는 onError 가 다시 show 호출 — 별도 처리 불필요
    } finally {
      setRetrying(false)
    }
  }, [retry, isRetrying, setRetrying, hide])

  // 웹(Expo Web)에서는 시스템 에러 풀스크린 오버레이를 노출하지 않음 (앱 전용 화면)
  if (type === null || Platform.OS === 'web') return null

  const config = VARIANT_CONFIG[type]
  const { Icon, title, description } = config

  return (
    <SafeAreaView
      className="absolute inset-0 bg-background"
      // RN absolute fill 보장 — SafeAreaView 가 일부 플랫폼에서 flex 적용이 늦을 수 있음
      style={{ zIndex: 9999 }}
      accessibilityViewIsModal
    >
      {/* 개발 모드 전용 닫기 버튼 — 5xx/네트워크 오버레이를 수동으로 내려 화면 확인 (프로덕션 미노출) */}
      {__DEV__ && (
        <View className="flex-row justify-end px-6 pt-4">
          <Pressable
            onPress={hide}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="에러 화면 닫기 (개발용)"
          >
            <IconCancelBlack width={24} height={24} />
          </Pressable>
        </View>
      )}

      <View className="flex-1 items-center justify-center px-6">
        <Icon width={80} height={80} />
        <Text variant="m-1" className="mt-6 text-center text-foreground">
          {title}
        </Text>
        <Text variant="m-8" className="mt-2 text-center text-gray-2">
          {description}
        </Text>
      </View>

      <Button
        variant="gradient"
        size="lg"
        className="w-full rounded-none"
        loading={isRetrying}
        onPress={handleRetry}
        accessibilityLabel="재시도"
      >
        재시도
      </Button>
    </SafeAreaView>
  )
}

SystemErrorPage.displayName = 'SystemErrorPage'
