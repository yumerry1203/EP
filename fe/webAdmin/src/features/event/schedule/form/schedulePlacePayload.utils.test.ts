import {
  buildSchedulePlacePayload,
  type SchedulePlacePayloadInput,
} from './schedulePlacePayload.utils'

const resolved = (latitude: number, longitude: number) => ({ placeId: 'p', latitude, longitude })

const base: SchedulePlacePayloadInput = {
  moveType: false,
  departure: '',
  destination: '',
  place: '',
  departurePlaceGuide: '',
  arrivalPlaceGuide: '',
  departureInputType: 'map',
  destinationInputType: 'map',
  placeInputType: 'map',
  departurePlaceResolved: null,
  arrivalPlaceResolved: null,
  placeResolved: null,
}

describe('buildSchedulePlacePayload', () => {
  describe('비이동 일정', () => {
    it('map 모드 + placeResolved → departure* 좌표를 채우고 place 명을 trim 한다', () => {
      const result = buildSchedulePlacePayload({
        ...base,
        place: '  회의실 A  ',
        placeInputType: 'map',
        placeResolved: resolved(37.5, 127.0),
      })
      // map + resolved + guide 없음 → 정확히 3개 키만
      expect(result).toEqual({
        departurePlaceName: '회의실 A',
        departureLatitude: 37.5,
        departureLongitude: 127.0,
      })
    })

    it('text 모드면 placeResolved 가 남아있어도 좌표 0 (게이트 안전망)', () => {
      const result = buildSchedulePlacePayload({
        ...base,
        place: '회의실 A',
        placeInputType: 'text',
        placeResolved: resolved(37.5, 127.0),
      })
      expect(result.departureLatitude).toBe(0)
      expect(result.departureLongitude).toBe(0)
    })

    it('placeResolved 가 null 이면 좌표 0', () => {
      const result = buildSchedulePlacePayload({ ...base, place: '회의실 A', placeResolved: null })
      expect(result.departureLatitude).toBe(0)
      expect(result.departureLongitude).toBe(0)
    })

    it('map 모드 + guide → departurePlaceGuideText 를 trim 해서 포함', () => {
      const result = buildSchedulePlacePayload({
        ...base,
        place: '회의실 A',
        departurePlaceGuide: '  3층 라운지  ',
        placeInputType: 'map',
        placeResolved: resolved(1, 2),
      })
      expect(result).toMatchObject({ departurePlaceGuideText: '3층 라운지' })
    })

    it('text 모드면 guide 가 있어도 departurePlaceGuideText 미포함', () => {
      const result = buildSchedulePlacePayload({
        ...base,
        place: '회의실 A',
        departurePlaceGuide: '3층',
        placeInputType: 'text',
      })
      expect(result).not.toHaveProperty('departurePlaceGuideText')
    })

    it('비이동 게이트는 destinationInputType 과 무관하게 placeInputType 만 따른다 (옵션 C 핵심)', () => {
      // destinationInputType='text' 여도 placeInputType='map' 이면 좌표를 채워야 한다
      const result = buildSchedulePlacePayload({
        ...base,
        place: '회의실 A',
        destinationInputType: 'text',
        placeInputType: 'map',
        placeResolved: resolved(10, 20),
      })
      expect(result).toMatchObject({ departureLatitude: 10, departureLongitude: 20 })
    })

    it('비이동은 arrival* 필드를 절대 포함하지 않는다', () => {
      const result = buildSchedulePlacePayload({
        ...base,
        place: '회의실 A',
        destination: '무시될 도착지',
        arrivalPlaceResolved: resolved(99, 99),
        placeResolved: resolved(1, 2),
      })
      expect(result).not.toHaveProperty('arrivalPlaceName')
      expect(result).not.toHaveProperty('arrivalLatitude')
      expect(result).not.toHaveProperty('arrivalLongitude')
    })
  })

  describe('이동 일정', () => {
    const move: SchedulePlacePayloadInput = { ...base, moveType: true }

    it('출발지 map + departurePlaceResolved → departure* 좌표', () => {
      const result = buildSchedulePlacePayload({
        ...move,
        departure: '  서울역  ',
        departureInputType: 'map',
        departurePlaceResolved: resolved(37.55, 126.97),
      })
      expect(result).toMatchObject({
        departurePlaceName: '서울역',
        departureLatitude: 37.55,
        departureLongitude: 126.97,
      })
    })

    it('출발지 text 면 좌표 0', () => {
      const result = buildSchedulePlacePayload({
        ...move,
        departure: '서울역',
        departureInputType: 'text',
        departurePlaceResolved: resolved(1, 2),
      })
      expect(result.departureLatitude).toBe(0)
      expect(result.departureLongitude).toBe(0)
    })

    it('도착지 map + arrivalPlaceResolved → arrivalPlaceName + arrival 좌표', () => {
      const result = buildSchedulePlacePayload({
        ...move,
        departure: '서울역',
        destination: '  부산역  ',
        destinationInputType: 'map',
        arrivalPlaceResolved: resolved(35.11, 129.04),
      })
      expect(result).toMatchObject({
        arrivalPlaceName: '부산역',
        arrivalLatitude: 35.11,
        arrivalLongitude: 129.04,
      })
    })

    it('도착지 text 면 arrivalPlaceName 만 (arrival 좌표 미포함)', () => {
      const result = buildSchedulePlacePayload({
        ...move,
        departure: '서울역',
        destination: '부산역',
        destinationInputType: 'text',
        arrivalPlaceResolved: resolved(1, 2),
      })
      expect(result).toMatchObject({ arrivalPlaceName: '부산역' })
      expect(result).not.toHaveProperty('arrivalLatitude')
      expect(result).not.toHaveProperty('arrivalLongitude')
    })

    it('도착지가 비어있으면 arrivalPlaceName 미포함', () => {
      const result = buildSchedulePlacePayload({ ...move, departure: '서울역', destination: '   ' })
      expect(result).not.toHaveProperty('arrivalPlaceName')
    })

    it('출발 guide 는 departureInputType=map 일 때만 departurePlaceGuideText 포함', () => {
      const result = buildSchedulePlacePayload({
        ...move,
        departure: '서울역',
        departureInputType: 'map',
        departurePlaceGuide: '  2번 출구  ',
      })
      expect(result).toMatchObject({ departurePlaceGuideText: '2번 출구' })
    })

    it('출발 text 모드면 departure guide 미포함', () => {
      const result = buildSchedulePlacePayload({
        ...move,
        departure: '서울역',
        departureInputType: 'text',
        departurePlaceGuide: '2번 출구',
      })
      expect(result).not.toHaveProperty('departurePlaceGuideText')
    })

    it('도착 guide 는 destinationInputType=map 일 때만 arrivalPlaceGuideText 포함', () => {
      const result = buildSchedulePlacePayload({
        ...move,
        departure: '서울역',
        destination: '부산역',
        destinationInputType: 'map',
        arrivalPlaceGuide: '  서쪽 출구  ',
      })
      expect(result).toMatchObject({ arrivalPlaceGuideText: '서쪽 출구' })
    })

    it('출발/도착 게이트는 각각 departureInputType·destinationInputType 으로 독립 동작', () => {
      const result = buildSchedulePlacePayload({
        ...move,
        departure: '서울역',
        destination: '부산역',
        departureInputType: 'map',
        destinationInputType: 'text',
        departurePlaceResolved: resolved(1, 2),
        arrivalPlaceResolved: resolved(3, 4),
      })
      expect(result.departureLatitude).toBe(1) // 출발 map → 채움
      expect(result).not.toHaveProperty('arrivalLatitude') // 도착 text → 미포함
    })
  })
})
