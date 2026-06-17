/** Google Places / Geocoder `address_components` → 서버 insertEvent region 필드 */
export type GooglePlaceRegion = {
  country: string
  areaLevel1: string
}

type AddressComponent = google.maps.GeocoderAddressComponent

const findLongName = (components: AddressComponent[], type: string): string =>
  components.find((c) => c.types.includes(type))?.long_name?.trim() ?? ''

/**
 * 서버 `EventCreateRequestV1.country` / `areaLevel1` 매핑.
 * - country: `country` type
 * - areaLevel1: `administrative_area_level_1` (없으면 locality → level_2 순 fallback)
 */
export const parseGooglePlaceRegion = (
  components: AddressComponent[] | undefined,
): GooglePlaceRegion => {
  if (!components?.length) {
    return { country: '', areaLevel1: '' }
  }

  const country = findLongName(components, 'country')
  const areaLevel1 =
    findLongName(components, 'administrative_area_level_1') ||
    findLongName(components, 'locality') ||
    findLongName(components, 'administrative_area_level_2')

  return { country, areaLevel1 }
}
