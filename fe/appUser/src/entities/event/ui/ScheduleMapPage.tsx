import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Linking, Platform, StyleSheet, View } from 'react-native'
import MapView, { Marker, PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps'

import { getMapQuery } from '@/entities/event/course.utils'
import { useEventSchedule } from '@/entities/event/useEventSchedule'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import { ScreenBottomSheet } from '@/shared/components/screen-bottom-sheet'
import { geocodeWithGoogle } from '@/shared/lib/google-maps-geocode'
import { buildGoogleMapsSearchUrl } from '@/shared/lib/google-maps-url'
import { Button } from '@/shared/ui/button'
import { DetailHeader } from '@/shared/ui/detail-header'
import { ScheduleTag } from '@/shared/ui/schedule-tag'
import { Text } from '@/shared/ui/text'

import { MapBottomSheetSkeleton } from './MapBottomSheetSkeleton'

interface Props {
  eventId: string
  scheduleId: string
  detailId: string
  onBack: () => void
}

const MAP_DELTA = 0.06

/**
 * iOS: Apple Maps (PROVIDER_DEFAULT) — Google Maps SDK iOS 키 없이도 동작.
 * Android: Google Maps (PROVIDER_GOOGLE) — app.config.js 에서 androidGoogleMapsApiKey 설정 필수.
 */
const MAP_PROVIDER = Platform.OS === 'ios' ? PROVIDER_DEFAULT : PROVIDER_GOOGLE

export const ScheduleMapPage = ({ eventId, scheduleId: _scheduleId, detailId, onBack }: Props) => {
  const { data: event, isLoading: isEventLoading } = useGetEventDetail(eventId)
  const { data: scheduleItems = [], isLoading: isScheduleLoading } = useEventSchedule(eventId, undefined, event?.eventNo)
  const detail = scheduleItems.find((s) => s.id === detailId)

  /** 일정 목록 내 1-based 순번 — 바텀시트 순번 배지에 표시 */
  const detailIndex = useMemo(
    () => scheduleItems.findIndex((s) => s.id === detailId),
    [scheduleItems, detailId],
  )

  const mapQuery = detail ? getMapQuery(detail) : ''
  const destinationLabel = detail?.destination
    ? detail.destination
    : detail?.departure
      ? detail.departure
      : ''

  /**
   * 서버가 제공하는 좌표를 우선 사용한다.
   * 도착지(arrival) 좌표가 있으면 우선, 없으면 출발지(departure) 좌표.
   * 서버 좌표가 없을 때만 Google Geocoding API fallback.
   */
  const serverCoords = React.useMemo((): { lat: number; lon: number } | null => {
    if (!detail) return null
    const aLat = detail.arrivalLat
    const aLng = detail.arrivalLng
    if (aLat != null && aLng != null && Number.isFinite(aLat) && Number.isFinite(aLng)) {
      return { lat: aLat, lon: aLng }
    }
    const dLat = detail.departureLat
    const dLng = detail.departureLng
    if (dLat != null && dLng != null && Number.isFinite(dLat) && Number.isFinite(dLng)) {
      return { lat: dLat, lon: dLng }
    }
    return null
  }, [detail])

  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [geoState, setGeoState] = useState<'idle' | 'loading' | 'error'>('idle')

  useEffect(() => {
    // 서버 좌표가 있으면 geocoding 불필요
    if (serverCoords) {
      setCoords(serverCoords)
      setGeoState('idle')
      return
    }

    if (!detail || !mapQuery) {
      setCoords(null)
      setGeoState('error')
      return
    }

    let cancelled = false
    setGeoState('loading')
    setCoords(null)

    void (async () => {
      try {
        const next = await geocodeWithGoogle(mapQuery)
        if (cancelled) return
        if (next) {
          setCoords(next)
          setGeoState('idle')
        } else {
          setGeoState('error')
        }
      } catch {
        if (!cancelled) setGeoState('error')
      }
    })()

    return () => {
      cancelled = true
    }
  }, [detail, mapQuery, serverCoords])

  const handleDirections = useCallback(() => {
    if (!mapQuery) return
    void Linking.openURL(buildGoogleMapsSearchUrl(mapQuery))
  }, [mapQuery])

  const mapSupported = Platform.OS === 'android' || Platform.OS === 'ios'

  if (isEventLoading || isScheduleLoading) {
    return (
      <View className="flex-1 bg-background">
        <MapBottomSheetSkeleton />
        {/* 헤더 — 지도 위에 absolute 배치 (로딩 중에도 표시) */}
        <View className="absolute left-0 right-0 top-0 bg-background" pointerEvents="box-none">
          <DetailHeader title="지도 보기" onBack={onBack} />
        </View>
      </View>
    )
  }

  if (!detail) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <Text variant="m-8" className="text-center text-foreground">
          존재하지 않는 일정입니다.
        </Text>
      </View>
    )
  }

  return (
    <View className="flex-1 bg-background">
      {mapSupported && coords != null ? (
        <MapView
          key={`${coords.lat.toFixed(5)}-${coords.lon.toFixed(5)}`}
          provider={MAP_PROVIDER}
          style={StyleSheet.absoluteFillObject}
          initialRegion={{
            latitude: coords.lat,
            longitude: coords.lon,
            latitudeDelta: MAP_DELTA,
            longitudeDelta: MAP_DELTA,
          }}
          showsUserLocation={false}
          showsMyLocationButton={false}
        >
          <Marker coordinate={{ latitude: coords.lat, longitude: coords.lon }} />
        </MapView>
      ) : (
        <View
          className="absolute inset-0 items-center justify-center bg-disabled px-6"
          pointerEvents="none"
        >
          {!mapSupported ? (
            <Text variant="m-8" className="text-center text-gray-3">
              지도는 iOS·Android 앱에서만 표시됩니다.
            </Text>
          ) : geoState === 'loading' ? (
            <ActivityIndicator size="large" />
          ) : (
            <Text variant="m-8" className="text-center text-gray-3">
              지도를 불러오지 못했습니다. Geocoding API 키와 네트워크를 확인한 뒤 다시 시도해
              주세요.
            </Text>
          )}
        </View>
      )}

      <View className="absolute left-0 right-0 top-0 bg-background" pointerEvents="box-none">
        <DetailHeader title="지도 보기" onBack={onBack} />
      </View>

      <ScreenBottomSheet openSnapPoint="44%">
        <ScheduleTag type={detail.type} />

        <View className="mt-4 flex-row items-center gap-3">
          <View className="h-8 min-h-8 w-8 min-w-8 items-center justify-center rounded-full bg-point-navy">
            <Text variant="body-6" className="text-white">
              {detailIndex >= 0 ? detailIndex + 1 : ''}
            </Text>
          </View>
          <Text variant="title-5" className="flex-1 text-foreground">
            {detail.title}
          </Text>
        </View>

        <View className="mt-5 gap-1">
          <View className="flex-row items-start justify-between gap-4">
            <Text variant="m-7" className="min-w-12 text-gray-2">
              시간
            </Text>
            <Text variant="m-7" className="flex-1 text-right text-gray-3">
              {detail.startTime} - {detail.endTime}
            </Text>
          </View>
          {destinationLabel.length > 0 && (
            <View className="flex-row items-start justify-between gap-4">
              <Text variant="m-7" className="min-w-12 text-gray-2">
                도착지
              </Text>
              <Text variant="m-7" className="flex-1 text-right text-gray-3">
                {destinationLabel}
              </Text>
            </View>
          )}
        </View>

        <Button
          variant="default"
          size="lg"
          className="mt-5 w-full"
          disabled={!mapQuery}
          onPress={handleDirections}
        >
          길 찾기
        </Button>
      </ScreenBottomSheet>
    </View>
  )
}

ScheduleMapPage.displayName = 'ScheduleMapPage'
