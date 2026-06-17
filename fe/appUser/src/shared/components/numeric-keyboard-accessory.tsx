import { InputAccessoryView, Keyboard, Platform, Pressable, View } from 'react-native'

import { haptic } from '@/shared/lib/haptic'
import { Text } from '@/shared/ui/text'

/**
 * iOS InputAccessoryView 식별자.
 *
 * 같은 값을 `@/shared/lib/keyboard` 에서도 선언한다 (역방향 의존 회피 — 거기서 import 하지 않음).
 * 사용처(Input) 는 `numericInputAccessoryViewID` 상수만 import 한다.
 * 문자열 변경 시 두 파일 모두 갱신 필요.
 */
const NUMERIC_KEYBOARD_ACCESSORY_ID = 'numeric-keyboard-accessory'

const handleDone = () => {
  haptic.press()
  Keyboard.dismiss()
}

/**
 * iOS 숫자/전화 키패드(Return 키 없음) 위에 띄우는 커스텀 "완료" 툴바.
 * 앱 루트(app/_layout.tsx)에 1회만 마운트한다 (Stack 외부, 모든 화면이 공유).
 */
export const NumericKeyboardAccessory = () => {
  if (Platform.OS !== 'ios') return null

  return (
    <InputAccessoryView nativeID={NUMERIC_KEYBOARD_ACCESSORY_ID}>
      <View className="bg-muted flex-row items-center justify-end px-4 py-2">
        <Pressable
          onPress={handleDone}
          accessibilityRole="button"
          accessibilityLabel="키보드 닫기"
          hitSlop={12}
          className="px-3 py-1"
        >
          <Text variant="m-7" className="text-primary">
            완료
          </Text>
        </Pressable>
      </View>
    </InputAccessoryView>
  )
}
NumericKeyboardAccessory.displayName = 'NumericKeyboardAccessory'
