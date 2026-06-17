import type { EventScheduleDateGroup, ScheduleListItem } from '@repo/api/schedule'
import {
  isEventScheduleUnifiedDto,
  unifiedNormalRowToScheduleListItem,
  unifiedOptionRowToOptionSetSummary,
} from '@repo/api/schedule'

import { mapOptionScheduleDetailToScheduleItem } from '@/entities/event/optionMapper'
import { mapServerScheduleToLocal } from '@/entities/event/scheduleMapper'
import type { ScheduleItem } from '@/entities/event/types'

export interface CourseWaypoint {
  item: ScheduleItem
  /** 마커 라벨 — 일반 "N", 옵션 하위 "N-k" (N=그날 일정 순번, k=옵션 세트 내 좌표 순번) */
  label: string
}

/** 일정에 위치 정보(텍스트 또는 좌표)가 있는지 여부 (코스 포함 기준 아님 — 일반 위치 유무 판정용) */
export const hasScheduleLocation = (s: ScheduleItem): boolean => {
  if ((s.destination ?? '').trim().length > 0) return true
  if ((s.departure ?? '').trim().length > 0) return true
  if (s.departureLat != null) return true
  if (s.arrivalLat != null) return true
  return false
}

/**
 * 선택 날짜의 코스 웨이포인트 — **좌표(위경도) 있는 일정만**, 일정 순서대로 번호.
 *
 * - NORMAL: 그날 비취소 순번 "N"
 * - OPTION 세트(상위 순번 N): 활성 항목들의 하위 일정 중 좌표 있는 것 → "N-1","N-2"…
 * - 좌표: 이동(move)=목적지(arrival) / 그 외=장소(departure) — `getCourseCoords`. 텍스트만 있는 장소는 제외(지오코딩 미사용).
 *
 * @param eventNo 옵션 하위 일정 합성 시 ScheduleItem.eventNo 채움
 */
export const computeCourseWaypoints = (
  groups: EventScheduleDateGroup[],
  selectedDate: string,
  eventNo?: number
): CourseWaypoint[] => {
  const out: CourseWaypoint[] = []
  for (const g of groups) {
    if (g.eventDate !== selectedDate) continue
    let topIndex = 0
    for (const row of g.scheduleList ?? []) {
      if (isEventScheduleUnifiedDto(row)) {
        if (row.scheduleClassification === 'NORMAL') {
          if (row.cancelYn === 'Y') continue
          topIndex += 1
          const item = mapServerScheduleToLocal(unifiedNormalRowToScheduleListItem(row), {
            eventDate: g.eventDate,
            eventNo,
          })
          if (getCourseCoords(item) != null) out.push({ item, label: String(topIndex) })
        } else if (row.scheduleClassification === 'OPTION') {
          topIndex += 1
          const set = unifiedOptionRowToOptionSetSummary(row)
          let sub = 0
          for (const it of set.itemList) {
            if (it.cancelYn === 'Y') continue
            for (const d of it.detailList) {
              const item = mapOptionScheduleDetailToScheduleItem(g.eventDate, set, it, d, eventNo)
              if (getCourseCoords(item) != null) {
                sub += 1
                out.push({ item, label: `${topIndex}-${sub}` })
              }
            }
          }
        }
      } else {
        // 레거시 ScheduleListItem (NORMAL)
        const legacy = row as ScheduleListItem
        if (legacy.cancelYn === 'Y') continue
        topIndex += 1
        const item = mapServerScheduleToLocal(legacy, { eventDate: g.eventDate, eventNo })
        if (getCourseCoords(item) != null) out.push({ item, label: String(topIndex) })
      }
    }
  }
  return out
}

/**
 * 선택 날짜에 코스 표시 가능한 일정(좌표 있는 비취소 일정, 옵션 포함)이 1개 이상인지 여부.
 * ScheduleActionButton의 코스 버튼 활성화 여부 결정에 사용.
 */
export const hasCourseSchedulesForDate = (
  groups: EventScheduleDateGroup[],
  selectedDate: string,
  eventNo?: number
): boolean => computeCourseWaypoints(groups, selectedDate, eventNo).length > 0

/**
 * 서버 제공 좌표 추출 — 도착지(arrival) 우선, 없으면 출발지(departure).
 * 서버 좌표가 없으면 null → geocodeWithGoogle fallback.
 */
/** 0,0(0E-7) 좌표 = 지도 미설정 placeholder → 유효 좌표 아님 */
const isZeroPair = (lat?: number | null, lng?: number | null): boolean => lat === 0 && lng === 0

export const getServerCoords = (item: ScheduleItem): { lat: number; lon: number } | null => {
  const aLat = item.arrivalLat
  const aLng = item.arrivalLng
  if (
    aLat != null &&
    aLng != null &&
    Number.isFinite(aLat) &&
    Number.isFinite(aLng) &&
    !isZeroPair(aLat, aLng)
  ) {
    return { lat: aLat, lon: aLng }
  }
  const dLat = item.departureLat
  const dLng = item.departureLng
  if (
    dLat != null &&
    dLng != null &&
    Number.isFinite(dLat) &&
    Number.isFinite(dLng) &&
    !isZeroPair(dLat, dLng)
  ) {
    return { lat: dLat, lon: dLng }
  }
  return null
}

/**
 * 코스(지도 마커)용 좌표 — 기획: 이동(move)은 **목적지(arrival)**, 그 외는 **장소(departure)** 기준.
 * 유효 좌표(0,0 placeholder 제외)만 반환. 없으면 null → 코스에서 제외.
 */
export const getCourseCoords = (item: ScheduleItem): { lat: number; lon: number } | null => {
  const isMove = item.type === 'move'
  const lat = isMove ? item.arrivalLat : item.departureLat
  const lng = isMove ? item.arrivalLng : item.departureLng
  if (
    lat != null &&
    lng != null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !isZeroPair(lat, lng)
  ) {
    return { lat, lon: lng }
  }
  return null
}

/** 지도 표시 및 길 찾기에 사용할 장소 레이블 — destination 우선, 없으면 departure */
export const getLocationLabel = (item: ScheduleItem): string => {
  const dest = (item.destination ?? '').trim()
  if (dest.length > 0) return dest
  return (item.departure ?? '').trim()
}

/**
 * 지도 진입 및 길찾기에 사용할 검색어 — departure 우선, 없으면 destination.
 * ScheduleMapPage의 geocodeWithGoogle fallback 입력과 동일한 기준.
 */
export const getMapQuery = (item: ScheduleItem): string =>
  (item.departure?.trim() || item.destination?.trim() || '').trim() || ''

/**
 * 지도보기 버튼 노출 여부.
 * - 유효(0,0 아님) 좌표가 있으면 노출
 * - 좌표가 명시적으로 0,0 (지도 미설정 placeholder)이면 장소명이 있어도 숨김
 * - 좌표가 아예 없고 장소명만 있으면 노출(지오코딩 대상)
 */
export const canShowScheduleMap = (item: ScheduleItem): boolean => {
  if (getServerCoords(item) != null) return true
  if (getMapQuery(item).length === 0) return false
  const hasExplicitZero =
    isZeroPair(item.departureLat, item.departureLng) || isZeroPair(item.arrivalLat, item.arrivalLng)
  return !hasExplicitZero
}
