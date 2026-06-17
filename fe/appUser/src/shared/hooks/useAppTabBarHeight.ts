import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { APP_TAB_BAR_HEIGHT } from '@/shared/config/theme'

/**
 * 바텀 탭바의 전체 높이(아이콘 영역 + safe-area bottom).
 *
 * 탭바가 `position: 'absolute'` 로 떠 있으므로(`getAppTabBarStyle`), 탭 루트 화면은
 * 이 값만큼 하단 패딩을 줘 스크롤 콘텐츠가 떠 있는 탭바에 가리지 않게 한다.
 * `app/(app)/_layout.tsx` 의 `defaultTabBarStyle` height 계산과 동일 출처를 사용한다.
 */
export const useAppTabBarHeight = () => {
  const insets = useSafeAreaInsets()
  return APP_TAB_BAR_HEIGHT + insets.bottom
}
