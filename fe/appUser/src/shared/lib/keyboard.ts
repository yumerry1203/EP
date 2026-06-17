import { Platform } from 'react-native'

/**
 * iOS InputAccessoryView 식별자.
 *
 * 같은 값을 `@/shared/components/numeric-keyboard-accessory` 에서도 선언한다.
 * lib 이 components 를 import 하면 레이어 단방향 의존 위반이라(ARCHITECTURE §5.4),
 * 양쪽 동일 리터럴을 각자 둔다. 문자열 변경 시 두 파일 모두 갱신 필요.
 */
const NUMERIC_KEYBOARD_ACCESSORY_ID = 'numeric-keyboard-accessory'

/**
 * iOS 숫자/전화 키패드(`number-pad` · `phone-pad` · `numeric` · `decimal-pad`) 의
 * 시스템 기본 Done accessory bar 를 앱 커스텀 "완료" 툴바로 교체하기 위한 식별자.
 *
 * 사용법:
 * ```tsx
 * <Input keyboardType="number-pad" inputAccessoryViewID={numericInputAccessoryViewID} />
 * ```
 *
 * Android 는 undefined → noop (Android 는 이 시스템 동작 자체가 없음).
 * 앱 루트에 `<NumericKeyboardAccessory />` 가 마운트돼 있어야 동작.
 */
export const numericInputAccessoryViewID =
  Platform.OS === 'ios' ? NUMERIC_KEYBOARD_ACCESSORY_ID : undefined
