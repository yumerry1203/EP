import * as React from 'react'
import {
  Modal,
  TouchableWithoutFeedback,
  View,
} from 'react-native'

import { cn } from '@/shared/lib/utils'
import { useAlertStore } from '@/shared/stores/alertStore'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

/**
 * AlertProvider (RN 버전)
 *
 * 앱 루트(_layout.tsx)에서 한 번만 마운트.
 * useAlertStore().showConfirm / showAlert 를 통해 전역 사용.
 *
 * ```tsx
 * // app/_layout.tsx
 * <AlertProvider />
 * ```
 */
export const AlertProvider = () => {
  const { state, handleConfirm, handleCancel, handleOpenChange } = useAlertStore()

  const handleConfirmPress = React.useCallback(async () => {
    handleConfirm()
  }, [handleConfirm])

  const handleCancelPress = React.useCallback(() => {
    handleCancel()
  }, [handleCancel])

  const handleOverlayPress = React.useCallback(() => {
    handleOpenChange(false)
  }, [handleOpenChange])

  /**
   * title/description이 ReactNode인 경우 문자열로 렌더링
   * (RN Text는 ReactNode를 직접 렌더링 가능하지만 개행 처리를 위해 분기)
   */
  const renderText = (
    content: React.ReactNode,
    variant: import('@repo/design-token/tokens').TypographyKey,
    className: string,
  ) => {
    if (!content) return null
    if (typeof content === 'string') {
      return (
        <Text variant={variant} className={className}>
          {content.split('\n').map((line, idx, arr) => (
            <React.Fragment key={`line-${idx}`}>
              {line}
              {idx < arr.length - 1 ? '\n' : ''}
            </React.Fragment>
          ))}
        </Text>
      )
    }
    // ReactNode 직접 반환
    return <View className={className}>{content}</View>
  }

  return (
    <Modal
      visible={state.open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => handleOpenChange(false)}
    >
      {/* Overlay */}
      <TouchableWithoutFeedback onPress={handleOverlayPress}>
        <View className="absolute inset-0 bg-black/40" />
      </TouchableWithoutFeedback>

      {/* Dialog */}
      <View className="flex-1 items-center justify-center px-6">
        <View
          className={cn(
            'w-full bg-background rounded-xl flex-col overflow-hidden',
          )}
          // 다이얼로그 내부 클릭이 오버레이로 전파되지 않도록
          onStartShouldSetResponder={() => true}
        >
          {/* 내용 영역 */}
          <View className="flex-col text-center p-6 pb-0 items-center">
            {state.title &&
              renderText(
                state.title,
                'm-4',
                'text-foreground text-center',
              )}
            {state.description != null &&
              renderText(
                state.description,
                'm-11',
                'text-gray-3 text-center mt-2 ',
              )}
          </View>

          {/* 버튼 영역 */}
          <View
            className={cn(
              'flex-row gap-2 pt-6 pb-5 px-5',
              state.cancelText ? 'justify-between' : 'justify-center',
            )}
          >
            {!!state.cancelText && (
              <Button
                variant="common"
                onPress={handleCancelPress}
                className="flex-1 h-12 rounded-md"
              >
                {state.cancelText}
              </Button>
            )}
            <Button
              variant="gradient"
              onPress={handleConfirmPress}
                className="flex-1 h-12 rounded-md"
            >
              {state.confirmText ?? '확인'}
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  )
}

AlertProvider.displayName = 'AlertProvider'
