import { ENV } from '@/shared/config/env'

/**
 * Geocoding API JSON — 우리가 쓰는 필드만 정의.
 * 응답 예: `status: "OK"`, `results[].geometry.location`에 `lat`/`lng`,
 * `formatted_address`, `partial_match`, `place_id` 등.
 *
 * @see https://developers.google.com/maps/documentation/geocoding/overview#GeocodingResponses
 */
type GoogleGeocodeLocation = {
  lat?: number
  lng?: number
}

type GoogleGeocodeGeometry = {
  location?: GoogleGeocodeLocation
  location_type?: string
  viewport?: unknown
}

type GoogleGeocodeResult = {
  formatted_address?: string
  geometry?: GoogleGeocodeGeometry
  partial_match?: boolean
  place_id?: string
  types?: string[]
  address_components?: unknown[]
  plus_code?: unknown
}

type GoogleGeocodeResponse = {
  status?: string
  error_message?: string
  results?: GoogleGeocodeResult[]
}

/**
 * Google Geocoding API — 주소/장소 문자열 → 좌표.
 * Cloud Console에서 Geocoding API 활성화 및 키 제한 설정 필요.
 *
 * @see https://developers.google.com/maps/documentation/geocoding/overview
 */
export const geocodeWithGoogle = async (
  query: string | null | undefined,
): Promise<{ lat: number; lon: number } | null> => {
  const q = typeof query === 'string' ? query.trim() : ''
  const key = (ENV.GOOGLE_MAPS_GEOCODING_API_KEY ?? '').trim()
  if (!q || !key) return null

  const params = new URLSearchParams({ address: q, key, language: 'ko' })
  const res = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`)
  if (!res.ok) return null

  const data = (await res.json()) as GoogleGeocodeResponse

  if (data.status !== 'OK' || !data.results?.length) {
    if (__DEV__ && data.status != null) {
      console.warn('[geocodeGoogle]', data.status, data.error_message ?? '')
    }
    return null
  }

  // 여러 후보일 때 partial_match가 아닌 첫 항목을 우선(가능하면 정확 매칭)
  const hit =
    data.results.find((r) => r.partial_match !== true) ?? data.results[0]
  const loc = hit?.geometry?.location
  if (loc?.lat == null || loc.lng == null) return null
  if (!Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) return null

  if (__DEV__ && hit.partial_match === true) {
    console.info('[geocodeGoogle] partial_match', q, '→', hit.formatted_address)
  }

  return { lat: loc.lat, lon: loc.lng }
}
