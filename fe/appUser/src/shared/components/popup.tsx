import IconCancelBlack from '@assets/images/icons/icon_cancel_black.svg'
import * as React from 'react'
import {
  Modal,
  Pressable,
  ScrollView,
  TouchableWithoutFeedback,
  View,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

type ConfirmButtonVariant = 'default' | 'gradient'

// ----------------------------------------------------------------
// Props
// ----------------------------------------------------------------
export interface PopupProps {
  /**
   * 팝업 열림 상태
   */
  open: boolean
  /**
   * 팝업 상태 변경 콜백
   */
  onOpenChange: (open: boolean) => void
  /**
   * 타이틀
   */
  title?: string
  /**
   * 헤더 표시 여부
   */
  showHeader?: boolean
  /**
   * 내용
   */
  children: React.ReactNode
  /**
   * 팝업 타입
   * - default: 전체 화면 팝업
   * - half: 하단 고정 팝업 (Bottom Sheet)
   */
  variant?: 'default' | 'half'
  /**
   * Footer 패딩 타입
   */
  footerVariant?: 'default' | 'rounded-none'
  /**
   * 취소 버튼 텍스트
   */
  cancelText?: string
  /**
   * 확인 버튼 텍스트
   */
  confirmText?: string
  /**
   * 취소 버튼 클릭 핸들러
   */
  onCancel?: () => void
  /**
   * 확인 버튼 클릭 핸들러
   */
  onConfirm?: () => void
  /**
   * 확인 버튼 비활성화
   */
  confirmDisabled?: boolean
  /**
   * 확인 버튼 클릭 시 팝업 닫기 여부
   */
  closeOnConfirm?: boolean
  /**
   * 취소 버튼 숨김
   */
  hideCancel?: boolean
  /**
   * 확인 버튼 숨김
   */
  hideConfirm?: boolean
  /**
   * Close(X) 버튼 표시 여부
   */
  showClose?: boolean
  /**
   * 닫기 직전 실행. true 반환 시에만 닫힘.
   */
  onBeforeClose?: () => boolean | Promise<boolean>
  /**
   * 그라데이션 배경 (app 호환 prop, RN에서는 옅은 배경 tint 적용)
   */
  bgGradient?: boolean
  /**
   * 확인 버튼 variant (기본: default — 솔리드 primary).
   * 'gradient' 선택 시 mint→cyan 그라데이션 버튼 (회원가입 완료/시작하기 등 최종 CTA 용).
   */
  confirmVariant?: ConfirmButtonVariant
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
export const Popup = ({
  open,
  onOpenChange,
  title,
  showHeader = true,
  children,
  variant = 'default',
  cancelText = '취소',
  confirmText = '확인',
  onCancel,
  onConfirm,
  confirmDisabled = false,
  closeOnConfirm = true,
  hideCancel = false,
  hideConfirm = false,
  footerVariant = 'default',
  showClose = true,
  bgGradient = false,
  confirmVariant = 'default',
  onBeforeClose,
}: PopupProps) => {
  const isHalf = variant === 'half'

  const requestClose = React.useCallback(async () => {
    if (onBeforeClose) {
      const allow = await Promise.resolve(onBeforeClose())
      if (!allow) return
    }
    onOpenChange(false)
  }, [onBeforeClose, onOpenChange])

  const handleCancel = React.useCallback(() => {
    onCancel?.()
    if (closeOnConfirm) {
      onOpenChange(false)
    }
  }, [onCancel, onOpenChange, closeOnConfirm])

  const handleConfirm = React.useCallback(() => {
    onConfirm?.()
    if (closeOnConfirm) {
      onOpenChange(false)
    }
  }, [onConfirm, onOpenChange, closeOnConfirm])

  const shouldShowCancel = !isHalf && !hideCancel && !!onCancel
  const shouldShowConfirm = !hideConfirm && !!onConfirm
  const showDefaultFooter = shouldShowCancel || shouldShowConfirm

  return (
    <Modal
      visible={open}
      transparent={isHalf}
      animationType={isHalf ? 'fade' : 'slide'}
      statusBarTranslucent
      onRequestClose={() => requestClose()}
    >
      {/*
       * iOS RN <Modal> 은 별도 UIViewController 로 마운트되어 루트 SafeAreaProvider
       * context 가 전파되지 않는다. 결과: useSafeAreaInsets()/SafeAreaView 가 0 을 반환해
       * full-screen 풋터 버튼이 home indicator 영역까지 내려가 잘리는 증상.
       * Modal 안에 SafeAreaProvider 를 다시 마운트해 inset 을 복원한다.
       */}
      <SafeAreaProvider>
      {isHalf ? (
        /* ---- Half (Bottom Sheet) ---- */
        <>
          {/* Overlay */}
          <TouchableWithoutFeedback onPress={() => requestClose()}>
            <View className="absolute inset-0 bg-black/40" />
          </TouchableWithoutFeedback>

          {/* Sheet Content */}
          <View className="absolute bottom-0 left-0 right-0 bg-background rounded-t-xl overflow-hidden">
            {/* Header */}
            {showHeader && title && (
              <View className="flex-row items-center justify-between px-6 py-4 ">
                <Text variant="m-4" className="flex-1 text-foreground">
                  {title}
                </Text>
                {showClose && (
                  <Pressable
                    onPress={() => requestClose()}
                    accessibilityLabel="닫기"
                    className="items-center justify-center w-6 h-6"
                  >
                    <IconCancelBlack width={24} height={24} />
                  </Pressable>
                )}
              </View>
            )}

            {/* Body */}
            <ScrollView className={cn(bgGradient && 'bg-primary-10')}>{children}</ScrollView>

            {/* Footer */}
            {shouldShowConfirm && (
              <View
                className={cn(
                  'flex-row justify-center items-center gap-0.5',
                  footerVariant === 'rounded-none'
                    ? ''
                    : 'p-6 pt-0',
                )}
              >
                <Button
                  variant="default"
                  size="lg"
                  onPress={handleConfirm}
                  disabled={confirmDisabled}
                  className={cn(
                    'flex-1',
                    footerVariant === 'rounded-none' && 'rounded-none',
                  )}
                >
                  {confirmText}
                </Button>
              </View>
            )}
          </View>
        </>
      ) : (
        /* ---- Default (Full Screen) ---- */
        <SafeAreaView className="flex-1 bg-background">
          {/* Header */}
          {showHeader && title && (
            <View className="flex-row items-center gap-4 px-6 h-16">
              {showClose && (
                <Pressable
                  onPress={() => requestClose()}
                  accessibilityLabel="닫기"
                  className="items-center justify-center w-6 h-6"
                >
                  <IconCancelBlack width={24} height={24} />
                </Pressable>
              )}
              <Text variant="m-3" className="flex-1 text-foreground">
                {title}
              </Text>
            </View>
          )}

          {/* Body */}
          <ScrollView
            className={cn('flex-1', bgGradient && 'bg-primary-10')}
            contentContainerStyle={{ flexGrow: 1 }}
          >
            {children}
          </ScrollView>

          {/* Footer */}
          {showDefaultFooter && (
            <View
              className={cn(
                'flex-row justify-center items-center gap-0.5',
                footerVariant === 'rounded-none'
                  ? ''
                  : 'px-1.5 pt-1.5 pb-1.5',
              )}
            >
              {shouldShowCancel && (
                <Button
                  variant="common"
                  size="lg"
                  onPress={handleCancel}
                  className={cn(
                    'flex-1',
                    footerVariant === 'rounded-none' && 'rounded-none',
                  )}
                >
                  {cancelText}
                </Button>
              )}
              {shouldShowConfirm && (
                <Button
                  variant={confirmVariant}
                  size="lg"
                  onPress={handleConfirm}
                  disabled={confirmDisabled}
                  className={cn(
                    'flex-1',
                    footerVariant === 'rounded-none' && 'rounded-none',
                  )}
                >
                  {confirmText}
                </Button>
              )}
            </View>
          )}
        </SafeAreaView>
      )}
      </SafeAreaProvider>
    </Modal>
  )
}

Popup.displayName = 'Popup'
