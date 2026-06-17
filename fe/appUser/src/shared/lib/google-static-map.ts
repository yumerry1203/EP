import { ENV } from '@/shared/config/env'

interface StaticMapParams {
  lat: number
  lng: number
  /** 이미지 가로(px). 무료 한도 640, scale 2 와 함께 고해상 렌더 */
  width?: number
  /** 이미지 세로(px) */
  height?: number
  zoom?: number
  scale?: 1 | 2
}

/**
 * Google Static Maps 이미지 URL — 중심 좌표 + 빨강 마커.
 *
 * v1 "지도 보기"(정적 이미지)용. 인터랙티브 지도(react-native-maps · ScheduleMapPage)는 v2/v3.
 * 키는 Geocoding 과 동일한 Maps Platform 키(`GOOGLE_MAPS_GEOCODING_API_KEY`)를 재사용하며,
 * 해당 키에 Static Maps API 가 활성화돼 있어야 한다. 키 부재 시 null(호출부가 폴백 표시).
 */
export const buildGoogleStaticMapUrl = ({
  lat,
  lng,
  width = 640,
  height = 640,
  zoom = 15,
  scale = 2,
}: StaticMapParams): string | null => {
  const key = (ENV.GOOGLE_MAPS_GEOCODING_API_KEY ?? '').trim()
  if (!key) return null
  const center = `${lat},${lng}`
  const params = new URLSearchParams({
    center,
    zoom: String(zoom),
    size: `${width}x${height}`,
    scale: String(scale),
    markers: `color:red|${center}`,
    language: 'ko',
    key,
  })
  return `https://maps.googleapis.com/maps/api/staticmap?${params.toString()}`
}
