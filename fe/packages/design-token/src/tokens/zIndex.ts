/**
 * z-index 토큰
 *
 * UI 레이어별 z-index 관리. arbitrary 값(z-[999]) 대신 토큰 사용.
 */
export const zIndex = {
  dropdown: 1000,
  sticky: 1020,
  modal: 1100,
  /** 모달 내부 DatePicker, Combobox 등 드롭다운 — modal 위에 표시 */
  'dropdown-modal': 1150,
  toast: 1200,
  alert: 1300,
  /** 사이드바 접힌 상태 서브메뉴 플라이아웃 — 로컬 스태킹 */
  'sidebar-submenu': 2,
} as const

export type ZIndex = typeof zIndex
