import { parseGooglePlaceRegion } from './parseGooglePlaceRegion'

const component = (
  longName: string,
  types: string[],
): google.maps.GeocoderAddressComponent => ({
  long_name: longName,
  short_name: longName,
  types,
})

describe('parseGooglePlaceRegion', () => {
  it('한국 주소 — country + administrative_area_level_1', () => {
    const result = parseGooglePlaceRegion([
      component('대한민국', ['country', 'political']),
      component('서울특별시', ['administrative_area_level_1', 'political']),
    ])
    expect(result).toEqual({ country: '대한민국', areaLevel1: '서울특별시' })
  })

  it('level_1 없으면 locality fallback', () => {
    const result = parseGooglePlaceRegion([
      component('Singapore', ['country', 'political']),
      component('Singapore', ['locality', 'political']),
    ])
    expect(result).toEqual({ country: 'Singapore', areaLevel1: 'Singapore' })
  })

  it('components 없으면 빈 문자열', () => {
    expect(parseGooglePlaceRegion(undefined)).toEqual({ country: '', areaLevel1: '' })
    expect(parseGooglePlaceRegion([])).toEqual({ country: '', areaLevel1: '' })
  })
})
