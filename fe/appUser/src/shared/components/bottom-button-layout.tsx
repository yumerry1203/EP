import * as React from 'react'
import { View } from 'react-native'
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
  useKeyboardState,
} from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { cn } from '@/shared/lib/utils'
export interface BottomButtonLayoutProps {
  /** 스크롤되는 본문 영역 */
  children: React.ReactNode
  /** 하단에 고정할 버튼(또는 액션 영역). 보통 Button 또는 form submit 버튼 */
  button: React.ReactNode
  /** 루트 컨테이너에 줄 className */
  className?: string
  /** 본문 영역에 줄 className */
  contentClassName?: string
  /** 하단 버튼 영역에 줄 className */
  buttonClassName?: string
  /**
   * true 이면 키보드가 한 번 열렸다가 닫혔을 때만 button 을 노출한다.
   * - 초기 상태(키보드 안 열림): 숨김
   * - 키보드 visible 중: 숨김
   * - 키보드 visible → invisible 전환 (= 사용자가 키보드 내림): 노출
   * - 다시 input 탭 → 키보드 visible: 숨김
   *
   * 엔터(키보드 done) 로 자동 진행하는 흐름에서, 엔터 안 누른 사용자만 키보드 내려서 button 으로 진행.
   */
  revealButtonOnKeyboardDismiss?: boolean
}

/**
 * 본문 스크롤 + 하단 고정 CTA.
 * - 본문: `KeyboardAwareScrollView`로 포커스된 입력이 가려지지 않게 스크롤
 * - 하단 버튼: `KeyboardStickyView`로 키보드에 붙여 올림
 *
 * 키보드 위치 추적은 `useKeyboardState().height` 를 그대로 신뢰한다.
 * 과거 iOS 시스템 기본 Done input accessory bar 가 키보드 dismiss 후에도 잔존하며
 * height 가 0 으로 떨어지지 않아 sticky 위치가 오염되던 이슈가 있었으나,
 * `NumericKeyboardAccessory` (app/_layout.tsx 마운트) 가 모든 숫자/전화 input 의
 * accessory 를 커스텀 "완료" 툴바로 교체하면서 해소됨.
 */
export const BottomButtonLayout = ({
  children,
  button,
  className,
  contentClassName,
  buttonClassName,
  revealButtonOnKeyboardDismiss = false,
}: BottomButtonLayoutProps) => {
  const insets = useSafeAreaInsets()
  const keyboardState = useKeyboardState()
  const isKeyboardVisible = keyboardState.isVisible && keyboardState.height > 0
  // paddingBottom 은 상수(insets.bottom) 로 둔다. 키보드 열림 시의 SafeArea 보정은
  // KeyboardStickyView 의 offset.opened(애니메이션 동기) 가 담당 

  // 키보드가 한 번이라도 열렸다가 닫혔는지 추적 — revealButtonOnKeyboardDismiss 모드에서만 사용
  const [hasDismissedKeyboard, setHasDismissedKeyboard] = React.useState(false)
  const prevKeyboardVisibleRef = React.useRef(false)
  React.useEffect(() => {
    if (prevKeyboardVisibleRef.current && !isKeyboardVisible) {
      setHasDismissedKeyboard(true)
    } else if (isKeyboardVisible && hasDismissedKeyboard) {
      // 다시 input 탭 → 키보드 visible → reset (다음 dismiss 까지 숨김)
      setHasDismissedKeyboard(false)
    }
    prevKeyboardVisibleRef.current = isKeyboardVisible
  }, [isKeyboardVisible, hasDismissedKeyboard])

  // 버튼 가시성 결정:
  // - revealButtonOnKeyboardDismiss=true: 키보드 한 번 열렸다 닫혔을 때만 노출
  // - false (기본): 항상 노출 (단 키보드 visible 시 sticky 로 키보드 위에 붙임)
  const shouldRenderButton = revealButtonOnKeyboardDismiss
    ? hasDismissedKeyboard && !isKeyboardVisible
    : true

  return (
    <View className={cn('flex-1 bg-background', className)}>
      <KeyboardAwareScrollView
        className={cn('flex-1', contentClassName)}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </KeyboardAwareScrollView>

      {button && shouldRenderButton ? (
        // offset.opened = insets.bottom: 키보드 열림 시 view 를 insets.bottom 만큼 추가로
        // 아래로 밀어, paddingBottom(insets.bottom) 에 의한 공백이 키보드 위에 노출되지 않게 상쇄.
        // paddingBottom 자체는 닫힘·열림 무관하게 항상 insets.bottom 으로 유지된다.
        <KeyboardStickyView enabled offset={{ closed: 0, opened: insets.bottom }}>
          <View
            className={cn('bg-background shrink-0', buttonClassName)}
            accessibilityLabel="하단 액션"
            style={{ paddingBottom: insets.bottom }}
          >
            {button}
          </View>
        </KeyboardStickyView>
      ) : null}
    </View>
  )
}

BottomButtonLayout.displayName = 'BottomButtonLayout'
