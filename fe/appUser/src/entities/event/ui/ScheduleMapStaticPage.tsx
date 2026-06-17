import { useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'

import { getMapQuery } from '@/entities/event/course.utils'
import { useEventSchedule } from '@/entities/event/useEventSchedule'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import { AppImage } from '@/shared/components/app-image'
import { geocodeWithGoogle } from '@/shared/lib/google-maps-geocode'
import { buildGoogleStaticMapUrl } from '@/shared/lib/google-static-map'
import { DetailHeader } from '@/shared/ui/detail-header'
import { Text } from '@/shared/ui/text'

interface Props {
  eventId: string
  scheduleId: string
  detailId: string
  onBack: () => void
}

/**
 * 지도 보기 (v1) — 정적 Google 지도 이미지. Figma `APP_HOME_020102_P` (15110-6355).
 *
 * 인터랙티브 지도(react-native-maps · `ScheduleMapPage`)는 v2/v3 예정.
 * 좌표는 서버(도착 우선·없으면 출발) → 없으면 Google Geocoding fallback (ScheduleMapPage 와 동일 규칙).
 */
export const ScheduleMapStaticPage = ({
  eventId,
  scheduleId: _scheduleId,
  detailId,
  onBack,
}: Props) => {
  const { data: event } = useGetEventDetail(eventId)
  const { data: scheduleItems = [] } = useEventSchedule(eventId, undefined, event?.eventNo)
  const detail = scheduleItems.find((s) => s.id === detailId)

  const mapQuery = detail ? getMapQuery(detail) : ''

  const serverCoords = useMemo((): { lat: number; lng: number } | null => {
    if (!detail) return null
    const aLat = detail.arrivalLat
    const aLng = detail.arrivalLng
    if (aLat != null && aLng != null && Number.isFinite(aLat) && Number.isFinite(aLng)) {
      return { lat: aLat, lng: aLng }
    }
    const dLat = detail.departureLat
    const dLng = detail.departureLng
    if (dLat != null && dLng != null && Number.isFinite(dLat) && Number.isFinite(dLng)) {
      return { lat: dLat, lng: dLng }
    }
    return null
  }, [detail])

  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)

  useEffect(() => {
    if (serverCoords) {
      setCoords(serverCoords)
      return
    }
    if (!mapQuery) {
      setCoords(null)
      return
    }
    let cancelled = false
    void (async () => {
      const next = await geocodeWithGoogle(mapQuery)
      if (!cancelled) setCoords(next ? { lat: next.lat, lng: next.lon } : null)
    })()
    return () => {
      cancelled = true
    }
  }, [serverCoords, mapQuery])

  const mapUrl = coords ? buildGoogleStaticMapUrl({ lat: coords.lat, lng: coords.lng }) : null

  return (
    <View className="flex-1 bg-background">
      <DetailHeader title="지도 보기" onBack={onBack} />
      {mapUrl ? (
        <AppImage uri={mapUrl} contentFit="cover" className="flex-1" />
      ) : (
        <View className="flex-1 items-center justify-center bg-disabled px-6">
          <Text variant="m-8" className="text-center text-gray-3">
            위치 정보를 불러오지 못했습니다.
          </Text>
        </View>
      )}
    </View>
  )
}

ScheduleMapStaticPage.displayName = 'ScheduleMapStaticPage'
