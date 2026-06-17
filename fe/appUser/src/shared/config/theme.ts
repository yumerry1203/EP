/**
 * 디자인 토큰 — @repo/design-token (appUser/webAdmin과 공유)
 * NativeWind className 적용 불가 영역(React Navigation screenOptions 등)에서 사용
 */
import { colors as efColors, shadow as efShadow } from '@repo/design-token/tokens'
import { Platform, type ViewStyle } from 'react-native'

export const colors = {
  primary: efColors.primary.DEFAULT,
  primaryForeground: efColors.primary.foreground,
  background: efColors.background,
  foreground: efColors.foreground,
  gray1: efColors.gray[1],
  gray2: efColors.gray[2],
  gray3: efColors.gray[3],
  gray4: efColors.gray[4],
  border: efColors.border,
  chromeDivider: efColors.chromeDivider,
  muted: efColors.muted,
  mutedForeground: efColors.mutedForeground,
  disabledForeground2: efColors.disabled.foreground2,
  disabledBackground: efColors.disabled.background,
  foregroundOverlay: efColors.foregroundOverlay,
  input: efColors.input,
  pointNavy: efColors.point.navy,
  pointGray: efColors.point.gray,
} as const

/**
 * RN StyleSheet용 그림자 프리셋
 * NativeWind className으로 shadow를 적용할 수 없는 영역에서 style prop으로 사용
 *
 * 사용법:
 *   <View style={shadows.default} />
 */
type ShadowToken = { ios: object; android: object }
const selectShadow = <T extends ShadowToken>(token: T): T['ios'] | T['android'] =>
  Platform.select({ ios: token.ios, android: token.android, default: token.ios }) as T['ios'] | T['android']

export const shadows = {
  sm: selectShadow(efShadow.sm),
  default: selectShadow(efShadow.default),
  md: selectShadow(efShadow.md),
  lg: selectShadow(efShadow.lg),
  card: selectShadow(efShadow.card),
  tabBar: selectShadow(efShadow.tabBar),
}

/** 바텀 탭 아이콘·레이블 영역 높이(px). 그 아래 safe area 패딩이 추가된다. */
export const APP_TAB_BAR_HEIGHT = 64

/**
 * 바텀 탭: 상단 구분선 + `shadow.tabBar`.
 *
 * `position: 'absolute'` 로 씬 위에 띄운다. 탭바가 레이아웃 높이를 점유하지 않으므로
 * 서브 화면 push 시 탭바가 숨겨져도(`display:'none'`) 씬이 리레이아웃되지 않아,
 * 탭바 자리에 이전 화면(딤 처리 회색)이 한 프레임 노출되던 현상이 사라진다.
 * 대신 탭 루트 화면은 `useAppTabBarHeight()` 만큼 하단 패딩을 줘 콘텐츠가 탭바에 가리지 않게 한다.
 */
export const getAppTabBarStyle = (height: number, paddingBottom: number): ViewStyle => ({
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: colors.background,
  borderTopColor: colors.chromeDivider,
  borderTopWidth: 1,
  height,
  paddingBottom,
  ...shadows.tabBar,
})
