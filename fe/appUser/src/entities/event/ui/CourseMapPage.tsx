import React, { useCallback, useMemo, useRef, useState } from 'react'
import { Linking, Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import MapView, { Marker, Polyline, PROVIDER_DEFAULT, PROVIDER_GOOGLE } from 'react-native-maps'

import {
  computeCourseWaypoints,
  getCourseCoords,
  getLocationLabel,
} from '@/entities/event/course.utils'
import { useEventScheduleData } from '@/entities/event/useEventSchedule'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'
import { ScreenBottomSheet } from '@/shared/components/screen-bottom-sheet'
import { colors } from '@/shared/config/theme'
import { buildGoogleMapsSearchUrl } from '@/shared/lib/google-maps-url'
import { Button } from '@/shared/ui/button'
import { DetailHeader } from '@/shared/ui/detail-header'
import { ScheduleTag } from '@/shared/ui/schedule-tag'
import { Text } from '@/shared/ui/text'

import { MapBottomSheetSkeleton } from './MapBottomSheetSkeleton'

interface Props {
  eventId: string
  date: string
  onBack: () => void
}

const MAP_DELTA = 0.06

/**
 * iOS: Apple Maps (PROVIDER_DEFAULT) — Google Maps SDK iOS 키 없이도 동작.
 * Android: Google Maps (PROVIDER_GOOGLE) — app.config.js androidGoogleMapsApiKey 설정 필수.
 */
const MAP_PROVIDER = Platform.OS === 'ios' ? PROVIDER_DEFAULT : PROVIDER_GOOGLE

interface ResolvedWaypoint {
  item: ReturnType<typeof computeCourseWaypoints>[number]['item']
  label: string
  coords: { lat: number; lon: number } | null
}

interface ResolvedWaypointWithCoords extends Omit<ResolvedWaypoint, 'coords'> {
  coords: { lat: number; lon: number }
}

/**
 * 코스 보기 — 선택 날짜의 일정들을 지도 위 번호 마커 + 경로선으로 표시.
 * 바텀시트에서 선택된 일정의 상세(태그·시간·장소) 확인 및 길 찾기.
 */
export const CourseMapPage = ({ eventId, date, onBack }: Props) => {
  const { data: event, isLoading: isEventLoading } = useGetEventDetail(eventId)
  const { data: scheduleData, isPending: isScheduleLoading } = useEventScheduleData(
    eventId,
    event?.eventNo
  )

  const waypoints = useMemo(
    () => computeCourseWaypoints(scheduleData?.groups ?? [], date, event?.eventNo),
    [scheduleData, date, event?.eventNo]
  )

  const [selectedIndex, setSelectedIndex] = useState(0)

  /** 좌표(위경도) 있는 웨이포인트만 — MV=목적지/그 외=장소(getCourseCoords). 지오코딩 미사용 */
  const markersWithCoords = useMemo<ResolvedWaypointWithCoords[]>(
    () =>
      waypoints
        .map((w) => ({
          item: w.item,
          label: w.label,
          coords: getCourseCoords(w.item),
        }))
        .filter((w): w is ResolvedWaypointWithCoords => w.coords != null),
    [waypoints]
  )

  /** Polyline 좌표 배열 */
  const polylineCoords = useMemo(
    () =>
      markersWithCoords.map((w) => ({
        latitude: w.coords.lat,
        longitude: w.coords.lon,
      })),
    [markersWithCoords]
  )

  /** 지도 초기 중심 — 첫 번째 좌표 있는 웨이포인트 또는 서울 기본값 */
  const mapCenter = useMemo(() => {
    const first = markersWithCoords[0]?.coords
    return first
      ? { latitude: first.lat, longitude: first.lon }
      : { latitude: 37.5665, longitude: 126.978 }
  }, [markersWithCoords])

  const mapRef = useRef<MapView>(null)
  const { height: windowHeight } = useWindowDimensions()

  /** 모든 마커가 한 화면에 보이도록 맞춤 (바텀시트에 가리지 않게 하단 여백 확보). 단일 지점은 기본 줌 유지 */
  const fitToMarkers = useCallback(() => {
    if (markersWithCoords.length < 2) return
    mapRef.current?.fitToCoordinates(
      markersWithCoords.map((w) => ({ latitude: w.coords.lat, longitude: w.coords.lon })),
      {
        edgePadding: { top: 120, right: 64, bottom: Math.round(windowHeight * 0.42), left: 64 },
        animated: false,
      }
    )
  }, [markersWithCoords, windowHeight])

  const selectedWaypoint = markersWithCoords[selectedIndex]

  const handleDirections = useCallback(() => {
    if (!selectedWaypoint) return
    const label = getLocationLabel(selectedWaypoint.item)
    if (!label) return
    void Linking.openURL(buildGoogleMapsSearchUrl(label))
  }, [selectedWaypoint])

  const mapSupported = Platform.OS === 'android' || Platform.OS === 'ios'

  if (isEventLoading || isScheduleLoading) {
    return (
      <View className="flex-1 bg-background">
        <MapBottomSheetSkeleton />
        {/* 헤더 — 지도 위에 absolute 배치 (로딩 중에도 표시) */}
        <View className="absolute left-0 right-0 top-0 bg-background" pointerEvents="box-none">
          <DetailHeader title="코스 보기" onBack={onBack} />
        </View>
      </View>
    )
  }

  return (
    <View className="flex-1 bg-background">
      {/* 지도 영역 */}
      {mapSupported && markersWithCoords.length > 0 ? (
        <MapView
          ref={mapRef}
          provider={MAP_PROVIDER}
          style={StyleSheet.absoluteFillObject}
          initialRegion={{
            ...mapCenter,
            latitudeDelta: MAP_DELTA,
            longitudeDelta: MAP_DELTA,
          }}
          onMapReady={fitToMarkers}
          showsUserLocation={false}
          showsMyLocationButton={false}
        >
          {/* 경로선 */}
          {polylineCoords.length > 1 && (
            <Polyline coordinates={polylineCoords} strokeColor={colors.primary} strokeWidth={2} />
          )}

          {/* 번호 마커 */}
          {markersWithCoords.map((w, idx) => {
            const isSelected = idx === selectedIndex
            return (
              <Marker
                key={w.item.id}
                coordinate={{ latitude: w.coords.lat, longitude: w.coords.lon }}
                onPress={() => setSelectedIndex(idx)}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    backgroundColor: isSelected ? colors.primary : colors.pointNavy,
                  }}
                  className="items-center justify-center rounded-full"
                >
                  <Text variant="body-6" className="text-white">
                    {w.label}
                  </Text>
                </View>
              </Marker>
            )
          })}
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
          ) : waypoints.length === 0 ? (
            <Text variant="m-8" className="text-center text-gray-3">
              선택한 날짜에 코스 정보가 없습니다.
            </Text>
          ) : (
            <Text variant="m-8" className="text-center text-gray-3">
              지도를 불러오지 못했습니다.
            </Text>
          )}
        </View>
      )}

      {/* 헤더 — 지도 위에 absolute 배치 */}
      <View className="absolute left-0 right-0 top-0 bg-background" pointerEvents="box-none">
        <DetailHeader title="코스 보기" onBack={onBack} />
      </View>

      {/* 바텀시트 — 콘텐츠 높이에 맞춤(빈 공간 최소화). 핸들 드래그로 피크 가능 */}
      <ScreenBottomSheet fitContent>
        {selectedWaypoint == null ? (
          <View className="py-4">
            <Text variant="m-8" className="text-center text-gray-2">
              일정을 선택하세요.
            </Text>
          </View>
        ) : (
          <View className="pb-4">
            <ScheduleTag type={selectedWaypoint.item.type} />

            <View className="mt-4 flex-row items-center gap-3">
              <View
                style={{
                  width: 28,
                  height: 28,
                  backgroundColor: colors.primary,
                }}
                className="items-center justify-center rounded-full"
              >
                <Text variant="body-6" className="text-white">
                  {selectedWaypoint.label}
                </Text>
              </View>
              <Text variant="title-5" className="flex-1 text-foreground">
                {selectedWaypoint.item.title}
              </Text>
            </View>

            <View className="mt-5 gap-1">
              <View className="flex-row items-start justify-between gap-4">
                <Text variant="m-7" className="min-w-12 text-gray-2">
                  시간
                </Text>
                <Text variant="m-7" className="flex-1 text-right text-gray-3">
                  {selectedWaypoint.item.startTime} - {selectedWaypoint.item.endTime}
                </Text>
              </View>
              {getLocationLabel(selectedWaypoint.item).length > 0 && (
                <View className="flex-row items-start justify-between gap-4">
                  <Text variant="m-7" className="min-w-12 text-gray-2">
                    도착지
                  </Text>
                  <Text variant="m-7" className="flex-1 text-right text-gray-3">
                    {getLocationLabel(selectedWaypoint.item)}
                  </Text>
                </View>
              )}
            </View>

            <Button
              variant="default"
              size="lg"
              className="mt-5 w-full"
              disabled={getLocationLabel(selectedWaypoint.item).length === 0}
              onPress={handleDirections}
            >
              길 찾기
            </Button>
          </View>
        )}
      </ScreenBottomSheet>
    </View>
  )
}

CourseMapPage.displayName = 'CourseMapPage'
