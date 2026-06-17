/**
 * 공통 타입 정의 (@repo/api/types 재export 일부만 사용 중)
 */

// 주소
export interface Address {
  zipCode?: string
  address: string
  addressDetail?: string
  city?: string
  state?: string
  country?: string
}

// 좌표
export interface Coordinates {
  latitude: number
  longitude: number
}

// 위치 (주소 + 좌표)
export interface Location extends Address {
  coordinates?: Coordinates
}

/**
 * 서버 BaseVO.searchList 항목 공통 베이스 제네릭.
 * 각 도메인 인터페이스는 searchKey 유니온을 좁혀 선언한다.
 *
 * 사용 예:
 *   export interface EventRoomListSearchDto extends BaseSearchDto<'ROOM_NUMBER' | 'ROOM_TYPE'> {}
 *
 * searchType이 필수인 경우(client-manage 등)는 별도 인터페이스로 정의한다.
 */
export interface BaseSearchDto<K extends string = string> {
  searchKey: K
  searchValue: string
  searchType?: 'L' | 'E'
}
