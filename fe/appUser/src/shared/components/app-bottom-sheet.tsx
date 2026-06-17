import IconCancelBlack from '@assets/images/icons/icon_cancel_black.svg'
import type {
  BottomSheetBackdropProps,
  BottomSheetFooterProps,
} from '@gorhom/bottom-sheet'
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetScrollView,
} from '@gorhom/bottom-sheet'
import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { InteractionManager, Pressable, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors } from '@/shared/config/theme'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

// ----------------------------------------------------------------
// Props
// ----------------------------------------------------------------
export interface AppBottomSheetProps {
  /** 열림 상태 */
  open: boolean
  /** 상태 변경 콜백 */
  onOpenChange: (open: boolean) => void
  /** 타이틀 */
  title?: string
  /** X 닫기 버튼 표시 여부 (기본: true) */
  showClose?: boolean
  /** 내용 */
  children: React.ReactNode
  /** 스냅 포인트 (`dynamicSizing`이면 생략 가능, 기본: ['50%']) */
  snapPoints?: (string | number)[]
  /**
   * true면 내용 높이에 맞춤(필요 시 스크롤). 고정 비율(`snapPoints`) 대신 쓸 때.
   */
  dynamicSizing?: boolean
  /** 확인 버튼 텍스트 */
  confirmText?: string
  /** 확인 버튼 핸들러 (없으면 버튼 미표시) */
  onConfirm?: () => void | Promise<void>
  /** 확인 버튼 비활성화 */
  confirmDisabled?: boolean
  /** 확인 버튼 숨김 */
  hideConfirm?: boolean
  /** 상단 핸들바 숨김 (디자인에 핸들 인디케이터가 없는 시트용) */
  hideHandle?: boolean
  /**
   * 닫기 직전 실행. false 반환 시 취소.
   * 주의: 드래그/백드롭 탭 닫기에는 적용되지 않음.
   */
  onBeforeClose?: () => boolean | Promise<boolean>
  /**
   * 외부 액션으로 닫히는 것 허용 여부 (기본: true)
   * - false: 백드롭 탭·드래그 다운으로 닫히지 않음. 명시적 close 액션(X·확인·onOpenChange)만 닫음.
   *   강제 동의가 필요한 시트(예: 회원가입 약관동의) 에서 사용.
   */
  dismissible?: boolean
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
export const AppBottomSheet = ({
  open,
  onOpenChange,
  title,
  showClose = true,
  children,
  snapPoints,
  dynamicSizing = false,
  confirmText = '확인',
  onConfirm,
  confirmDisabled = false,
  hideConfirm = false,
  hideHandle = false,
  onBeforeClose,
  dismissible = true,
}: AppBottomSheetProps) => {
  const ref = useRef<BottomSheetModal>(null)
  /**
   * gorhom v5 버그 가드 — Issue #2669
   * 첫 present 전에 dismiss() 가 호출되면 internal statusRef 가 DISMISSING 으로 박제되어
   * 이후 present() 가 silent fail. 한 번이라도 present 한 적이 있을 때만 dismiss 호출.
   * (PR #2670 머지 후 라이브러리 업그레이드 시 가드 제거 가능)
   */
  const hasPresentedRef = useRef(false)
  const insets = useSafeAreaInsets()
  const { height: windowHeight } = useWindowDimensions()

  const resolvedSnapPoints = dynamicSizing ? snapPoints : (snapPoints ?? ['50%'])
  const maxDynamicContentSize = useMemo(
    () => (dynamicSizing ? Math.round(windowHeight * 0.92) : undefined),
    [dynamicSizing, windowHeight],
  )

  useEffect(() => {
    if (!open) {
      // gorhom Issue #2669: 첫 present 전에 dismiss 호출 시 statusRef 가 DISMISSING 으로
      // 박제되어 이후 present 가 silent fail. 한 번이라도 present 한 후에만 dismiss.
      if (hasPresentedRef.current) {
        ref.current?.dismiss()
      }
      return
    }
    /**
     * React 19 + @gorhom 포털: 첫 마운트 직후 present 시 "hasn't mounted yet" 방지 위해
     * `InteractionManager.runAfterInteractions` 로 지연. 단, 일부 화면(특히 인증 플로우)에서
     * 다른 애니메이션/포털이 IM 을 영구 busy 로 잡고 있어 콜백이 영원히 안 도는 케이스가 있다.
     * 100ms timeout fallback 으로 보장.
     */
    hasPresentedRef.current = true
    let presented = false
    const present = () => {
      if (presented) return
      presented = true
      ref.current?.present()
    }
    const task = InteractionManager.runAfterInteractions(present)
    const fallback = setTimeout(present, 100)
    return () => {
      task.cancel()
      clearTimeout(fallback)
    }
  }, [open])

  const requestClose = useCallback(async () => {
    if (onBeforeClose) {
      const allow = await Promise.resolve(onBeforeClose())
      if (!allow) return
    }
    onOpenChange(false)
  }, [onBeforeClose, onOpenChange])

  const handleConfirm = useCallback(async () => {
    try {
      await Promise.resolve(onConfirm?.())
      onOpenChange(false)
    } catch {
      // onConfirm 실패 시 sheet 유지 — 에러 처리는 호출부 책임
    }
  }, [onConfirm, onOpenChange])

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior={dismissible ? 'close' : 'none'}
      />
    ),
    [dismissible],
  )

  const showConfirm = !hideConfirm && !!onConfirm

  const titleRow =
    title === undefined ? null : (
      <View className="flex-row items-center justify-between px-6 py-4">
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
    )

  const confirmPaddingBottom = insets.bottom > 0 ? insets.bottom : 24

  const renderFooter = useCallback(
    (footerProps: BottomSheetFooterProps) => (
      <BottomSheetFooter {...footerProps}>
        <View
          style={{
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: confirmPaddingBottom,
          }}
        >
          <Button
            variant="gradient"
            size="lg"
            onPress={handleConfirm}
            disabled={confirmDisabled}
            className="w-full"
          >
            {confirmText}
          </Button>
        </View>
      </BottomSheetFooter>
    ),
    [confirmDisabled, confirmPaddingBottom, confirmText, handleConfirm],
  )

  return (
    <BottomSheetModal
      ref={ref}
      {...(resolvedSnapPoints !== undefined ? { snapPoints: resolvedSnapPoints } : {})}
      enableDynamicSizing={dynamicSizing}
      maxDynamicContentSize={maxDynamicContentSize}
      enablePanDownToClose={dismissible}
      onDismiss={() => {
        // 자연 close (backdrop·드래그-다운·panDown) 종료 후, 우리 effect 가 또 dismiss 호출하면
        // statusRef 가 DISMISSED → DISMISSING 으로 재오염 (Issue #2669 와 같은 박제 메커니즘).
        // 닫힘 완료 시점에 가드를 리셋해 다음 effect 가 dismiss 를 스킵하게 한다.
        hasPresentedRef.current = false
        onOpenChange(false)
      }}
      backdropComponent={renderBackdrop}
      {...(hideHandle
        ? { handleComponent: null }
        : {
            handleIndicatorStyle: {
              backgroundColor: colors.border,
              width: 40,
              height: 4,
            },
          })}
      footerComponent={dynamicSizing && showConfirm ? renderFooter : undefined}
    >
      {dynamicSizing ? (
        <BottomSheetScrollView
          showsVerticalScrollIndicator={false}
          enableFooterMarginAdjustment={showConfirm}
          contentContainerStyle={{ flexGrow: 0 }}
          style={{ flexGrow: 0 }}
        >
          {titleRow}
          {children}
        </BottomSheetScrollView>
      ) : (
        <>
          {titleRow}
          <BottomSheetScrollView showsVerticalScrollIndicator={false}>
            {children}
          </BottomSheetScrollView>
          {showConfirm && (
            <View
              style={{
                paddingHorizontal: 24,
                paddingTop: 8,
                paddingBottom: confirmPaddingBottom,
              }}
            >
              <Button
                variant="gradient"
                size="lg"
                onPress={handleConfirm}
                disabled={confirmDisabled}
                className="w-full"
              >
                {confirmText}
              </Button>
            </View>
          )}
        </>
      )}
    </BottomSheetModal>
  )
}

AppBottomSheet.displayName = 'AppBottomSheet'
