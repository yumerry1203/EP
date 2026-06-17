import * as React from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors } from '@/shared/config/theme'
import { cn } from '@/shared/lib/utils'
import { type ToastType,useToastStore } from '@/shared/stores/toastStore'
import { Text } from '@/shared/ui/text'

// ----------------------------------------------------------------
// 타입별 배경색 맵
// ----------------------------------------------------------------
const toastBgClass: Record<ToastType, string> = {
  success: 'bg-point-success',
  error: 'bg-danger',
  warning: 'bg-primary',
  info: 'bg-gray-4',
}

// ----------------------------------------------------------------
// ToastProvider
// ----------------------------------------------------------------
/**
 * ToastProvider (RN 버전)
 *
 * 앱 루트(_layout.tsx)에서 한 번만 마운트.
 * 화면 하단에 절대 위치로 고정되어 토스트를 표시.
 *
 * ```tsx
 * // app/_layout.tsx
 * <ToastProvider />
 * ```
 *
 * 사용:
 * ```tsx
 * const toast = useToastStore()
 * toast.success('저장되었습니다')
 * ```
 */
export const ToastProvider = () => {
  const toasts = useToastStore((s) => s.toasts)
  const insets = useSafeAreaInsets()

  if (toasts.length === 0) return null

  return (
    <View
      pointerEvents="none"
      className="absolute left-6 right-6 z-toast flex-col gap-1.5"
      style={{ bottom: insets.bottom + 44 }}
    >
      {toasts.map((toast) => (
        <View
          key={toast.id}
          className={cn(
            'w-full rounded-lg px-2 py-3 items-center',
            // info/default 는 어두운 반투명 배경 (app과 동일)
            toast.type === 'info'
              ? ''
              : toastBgClass[toast.type],
          )}
          style={
            toast.type === 'info'
              ? { backgroundColor: colors.foregroundOverlay }
              : undefined
          }
        >
          <Text variant="m-9" className="text-white text-center">
            {toast.message}
          </Text>
        </View>
      ))}
    </View>
  )
}

ToastProvider.displayName = 'ToastProvider'
