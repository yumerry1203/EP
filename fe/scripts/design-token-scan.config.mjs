/**
 * design-token 스캐너 의도적 예외 (중앙 allowlist).
 * - file: 경로 부분문자열(슬래시 기준) · rule: 생략 시 파일 전체
 * - 라인 단위 예외는 코드에 `design-token-ignore` 주석 사용
 * 시드: 토큰/래퍼 정의 출처(이들이 직접 import·하드코딩하는 건 정상)
 */
export const ALLOWLIST = [
  { file: 'shared/config/theme', rule: 'color' }, // RN theme/shadow 정의 출처
  { file: 'shared/config/theme', rule: 'inline-color' }, // 동상 (StyleSheet 색 정의)
  { file: 'shared/lib/haptic', rule: 'haptics-import' }, // haptic 래퍼는 expo-haptics 직접 import
  { file: 'shared/components/app-bottom-sheet', rule: 'bottomsheet-import' }, // AppBottomSheet 래퍼
  { file: 'shared/components/screen-bottom-sheet', rule: 'bottomsheet-import' }, // ScreenBottomSheet 래퍼
]
