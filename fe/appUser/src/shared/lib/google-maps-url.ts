/** Google Maps 앱/웹 검색 딥링크 (일정 장소 검색) */
export const buildGoogleMapsSearchUrl = (query: string | null | undefined): string => {
  const q = typeof query === 'string' ? query.trim() : ''
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}
