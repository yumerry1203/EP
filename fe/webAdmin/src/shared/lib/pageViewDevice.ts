/**
 * 페이지뷰 추적용 디바이스/브라우저/해상도 감지.
 *
 * - UA 기반 단순 분기 — 외부 라이브러리 없음
 * - 서버에 raw `User-Agent` 도 함께 적재되므로 정밀 분류는 서버에서 처리
 */

export const detectDeviceType = (ua: string = navigator.userAgent): string => {
  if (/iPad|Tablet/i.test(ua)) return 'tablet'
  if (/Mobi|Android|iPhone/i.test(ua)) return 'mobile'
  return 'desktop'
}

export const detectBrowserType = (ua: string = navigator.userAgent): string => {
  if (/Edg\//i.test(ua)) return 'Edge'
  if (/OPR\//i.test(ua)) return 'Opera'
  if (/Firefox\//i.test(ua)) return 'Firefox'
  if (/Chrome\//i.test(ua)) return 'Chrome'
  if (/Safari\//i.test(ua)) return 'Safari'
  return 'Other'
}

export const detectScreenResolution = (): string => {
  if (typeof window === 'undefined' || !window.screen) return ''
  return `${window.screen.width}x${window.screen.height}`
}
