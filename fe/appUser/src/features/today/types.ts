/**
 * TODAY 탭 상태 유형
 *
 * - EMPTY: 오늘 일정·예정된 일정 없음
 * - ONGOING_SINGLE: 진행중 행사 1개
 * - ONGOING_MULTI: 진행중 행사 여러 개
 * - UPCOMING: 예정된 행사만 있음
 */
export type TodayStatus = 'EMPTY' | 'ONGOING_SINGLE' | 'ONGOING_MULTI' | 'UPCOMING'

/** Weather 위젯 표시용 — getToday weatherInfo 매핑 결과 */
export interface WeatherData {
  /** 서버 weatherCategoryCode → 아이콘·한글 라벨 결정 (미매칭 시 생략) */
  categoryCode?: string | null
  /** 최고기온 표기 (예: 19°) */
  highTempLabel?: string | null
  /** 최저기온 표기 (예: 0°) */
  lowTempLabel?: string | null
  /** 지역명 (서버 추가 예정 — 값 있을 때만 표시) */
  regionName?: string | null
  /** 국가명 (서버 추가 예정 — 값 있을 때만 표시) */
  countryName?: string | null
}
