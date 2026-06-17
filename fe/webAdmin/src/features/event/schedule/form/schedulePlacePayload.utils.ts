import type { GooglePlaceResolvedPayload } from '@/shared/components/GooglePlaceInput'

export interface SchedulePlacePayloadInput {
  /** 이동 일정 여부 — true면 출발지+도착지, false면 단일 장소 */
  moveType: boolean
  /** 이동 일정 출발지명 (raw, 미trim) */
  departure: string
  /** 이동 일정 도착지명 (raw, 미trim) */
  destination: string
  /** 비이동 일정 장소명 (raw, 미trim) */
  place: string
  /** 출발지 길 안내(departurePlaceGuideText) 원본 (raw, 미trim). 비이동 일정의 장소 길 안내도 이 값 */
  departurePlaceGuide: string
  /** 도착지 길 안내(arrivalPlaceGuideText) 원본 (raw, 미trim). 이동 일정만 사용 */
  arrivalPlaceGuide: string
  /** 이동 일정 출발지 입력 모드 */
  departureInputType: 'map' | 'text'
  /** 이동 일정 도착지 입력 모드 */
  destinationInputType: 'map' | 'text'
  /** 비이동 일정 장소 입력 모드 (출발 슬롯과 독립) */
  placeInputType: 'map' | 'text'
  departurePlaceResolved: GooglePlaceResolvedPayload | null
  arrivalPlaceResolved: GooglePlaceResolvedPayload | null
  placeResolved: GooglePlaceResolvedPayload | null
}

/**
 * 일정 등록/수정 요청의 장소 관련 필드를 조립하는 순수 함수.
 *
 * - 이동 일정(moveType=true): `departure*`(출발) + `arrival*`(도착) 분리 전송
 * - 비이동 일정: OAS상 출발지(`departurePlaceName`)로만 전송 (좌표도 departure* 필드 사용)
 * - 좌표는 해당 입력이 'map' 모드이고 place 가 resolved 된 경우에만 채우고, 아니면 0
 * - 비이동 장소의 게이트는 출발/도착과 독립된 `placeInputType` 을 사용 (move 슬롯 상태 누수 방지)
 *
 * 텍스트 모드 전환 시 `SchedulePlaceInputBlock` 이 guide·resolved place 를 비우므로,
 * 여기서의 inputType 게이트는 좌표/guide 가 남아도 전송하지 않도록 하는 안전망이다.
 */
export const buildSchedulePlacePayload = ({
  moveType,
  departure,
  destination,
  place,
  departurePlaceGuide,
  arrivalPlaceGuide,
  departureInputType,
  destinationInputType,
  placeInputType,
  departurePlaceResolved,
  arrivalPlaceResolved,
  placeResolved,
}: SchedulePlacePayloadInput) => {
  const trimmedDeparture = departure.trim()
  const trimmedDestination = destination.trim()
  const trimmedPlace = place.trim()
  const trimmedDepartureGuide = departurePlaceGuide.trim()
  const trimmedArrivalGuide = arrivalPlaceGuide.trim()

  if (moveType) {
    return {
      departurePlaceName: trimmedDeparture,
      departureLatitude:
        departureInputType === 'map' && departurePlaceResolved
          ? departurePlaceResolved.latitude
          : 0,
      departureLongitude:
        departureInputType === 'map' && departurePlaceResolved
          ? departurePlaceResolved.longitude
          : 0,
      ...(trimmedDestination && { arrivalPlaceName: trimmedDestination }),
      ...(destinationInputType === 'map' &&
        arrivalPlaceResolved && {
          arrivalLatitude: arrivalPlaceResolved.latitude,
          arrivalLongitude: arrivalPlaceResolved.longitude,
        }),
      ...(departureInputType === 'map' &&
        trimmedDepartureGuide && { departurePlaceGuideText: trimmedDepartureGuide }),
      ...(destinationInputType === 'map' &&
        trimmedArrivalGuide && { arrivalPlaceGuideText: trimmedArrivalGuide }),
    }
  }

  // 비이동 일정: OAS상 출발지(`departurePlaceName`)로만 보낸다
  return {
    departurePlaceName: trimmedPlace,
    departureLatitude: placeInputType === 'map' && placeResolved ? placeResolved.latitude : 0,
    departureLongitude: placeInputType === 'map' && placeResolved ? placeResolved.longitude : 0,
    ...(placeInputType === 'map' &&
      trimmedDepartureGuide && {
        departurePlaceGuideText: trimmedDepartureGuide,
      }),
  }
}
