/**
 * Google Maps JavaScript API 동적 로더
 *
 * - Places(자동완성)·Geocoder 둘 다 사용 가능하게 `libraries=places` 로드.
 * - 모듈 레벨 싱글톤 Promise 로 중복 로드 방지(여러 컴포넌트가 동시에 호출해도 1회만).
 * - 실패 시 Promise 를 비워 다음 호출에서 재시도 가능.
 *
 * 호출자는 자신만의 alert·fallback 정책을 가지므로 이 유틸은 실패 시 throw 만 한다.
 */
let loadPromise: Promise<void> | null = null

export const ensureGooglePlacesLoaded = async (apiKey: string): Promise<void> => {
  if (window.google?.maps?.places) return
  if (loadPromise) return loadPromise

  loadPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&libraries=places,marker&region=KR`
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Google Maps Places script load failed'))
    document.head.appendChild(script)
  })

  try {
    await loadPromise
  } catch (error) {
    loadPromise = null
    throw error
  }
}

type GooglePlacesServices = {
  autocomplete: google.maps.places.AutocompleteService
  placeDetail: google.maps.places.PlacesService
  geocoder: google.maps.Geocoder
}

let _services: GooglePlacesServices | null = null

/**
 * AutocompleteService + PlacesService + Geocoder 모듈 싱글톤.
 * 팝업 open/close·주소 지오코딩 호출마다 새 인스턴스·orphan <div> 생성을 방지한다.
 */
export const getGooglePlacesServices = async (apiKey: string): Promise<GooglePlacesServices | null> => {
  if (!apiKey) return null
  try {
    await ensureGooglePlacesLoaded(apiKey)
    const places = window.google?.maps?.places
    if (!places || !window.google?.maps) return null
    if (!_services) {
      _services = {
        autocomplete: new places.AutocompleteService(),
        placeDetail: new places.PlacesService(document.createElement('div')),
        geocoder: new window.google.maps.Geocoder(),
      }
    }
    return _services
  } catch {
    return null
  }
}
