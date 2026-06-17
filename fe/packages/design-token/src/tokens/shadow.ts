/**
 * 그림자 토큰 (플랫폼별 분리 보관)
 *
 * Web: preset.js에서 theme.extend.boxShadow로 변환 (`.web` 문자열 사용)
 * RN:  shared/config/theme.ts의 selectShadow()가 Platform.select로 `.ios`/`.android` 선택
 *
 * 주의: `pinLeft`/`pinRight`는 webAdmin DataGrid 전용 — RN에서 inset shadow 불가
 */

export const shadow = {
  /** 기본 그림자 — 플로팅 버튼, 드롭다운 */
  default: {
    web: '2px 2px 16px 0 rgba(0, 0, 0, 0.08)',
    ios: { shadowColor: '#000000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 2, height: 2 } },
    android: { elevation: 4 },
  },
  /** 미묘한 그림자 — 인풋 포커스 등 */
  sm: {
    web: '0 1px 4px 0 rgba(0, 0, 0, 0.06)',
    ios: { shadowColor: '#000000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
    android: { elevation: 2 },
  },
  /** 카드 리스트 — Figma Card_Shadow */
  card: {
    web: '0 2px 8px 0 rgba(0, 0, 0, 0.12)',
    ios: { shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
    android: { elevation: 2 },
  },
  /** 중간 그림자 — 모달, 팝오버 */
  md: {
    web: '0 4px 16px 0 rgba(0, 0, 0, 0.12)',
    ios: { shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 4 } },
    android: { elevation: 8 },
  },
  /** 강한 그림자 — 바텀시트, 드로어 */
  lg: {
    web: '0 8px 24px 0 rgba(0, 0, 0, 0.16)',
    ios: { shadowColor: '#000000', shadowOpacity: 0.16, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } },
    android: { elevation: 16 },
  },
  /** 바텀 탭 네비 — 상단으로 퍼지는 소프트 섀도
   *  Android elevation은 아래 방향만 지원 → 탭바 구분은 borderTopWidth: 1이 실질 역할
   *  elevation은 탭바가 콘텐츠 위에 떠 있음을 표현하는 z축 효과 용도로만 사용
   */
  tabBar: {
    web: '0 -8px 8px 0 rgba(0, 0, 0, 0.04)',
    ios: { shadowColor: '#000000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: -8 } },
    android: { elevation: 4 },
  },
  /** 고정 열 왼쪽 경계 — webAdmin DataGrid pinned column 전용
   *  RN은 inset shadow 미지원 → web 전용 토큰
   */
  pinLeft: {
    web: '-4px 0 4px -4px rgba(0, 0, 0, 0.15) inset',
  },
  /** 고정 열 오른쪽 경계 — webAdmin DataGrid pinned column 전용
   *  RN은 inset shadow 미지원 → web 전용 토큰
   */
  pinRight: {
    web: '4px 0 4px -4px rgba(0, 0, 0, 0.15) inset',
  },
} as const

export type Shadow = typeof shadow
export type ShadowKey = keyof Shadow
