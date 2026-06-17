import * as Haptics from 'expo-haptics'

/**
 * expo-haptics 유틸
 *
 * 플랫폼 지원:
 * - iOS: 전체 지원 (Impact / Notification 피드백 구분)
 * - Android: press는 진동으로 대체, success/warning/error는 동일 진동
 * - Web: no-op (에러 없이 무시됨)
 *
 * 사용 예:
 * ```typescript
 * import { haptic } from '@/shared/lib/haptic'
*
 * // 버튼 클릭
 * <Button onPress={() => { haptic.press(); handleSubmit() }}>...</Button>
 *
 * // 성공/실패 피드백
 * haptic.success()
 * haptic.error()
 * ```
 */
export const haptic = {
  /** 가벼운 탭 피드백 (버튼 클릭, 선택 등) */
  press: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  /** 성공 피드백 (완료, 저장 등) */
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  /** 경고 피드백 (주의 필요 상황) */
  warning: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  /** 에러 피드백 (실패, 오류 등) */
  error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
}
