/** 객실 배정 feature 공통 타입 */

import type { EventRoomAssignmentListDtoV1 } from '@repo/api/event-room'

import type { EventRoomAssignmentListPage } from '@/entities/event/room/useGetEventRoomAssignmentList'
import type { MemberListFilterValues } from '@/features/event/participantFilter'
import type { DataGridPageChangeEvent } from '@/shared/components/data-grid'

/**
 * 참가자 목록 키워드 검색 필드
 * - 서버 `searchKey` 매핑은 `participantFilter.utils` 의 `buildParticipantSearchList` 참조
 *
 * root types.ts 에 정의 — ARCHITECTURE §2.B 룰 1 준수 (root → sub-folder 역방향 import 금지)
 */
export type ParticipantSearchField = 'participantName' | 'roomNumber' | 'roomName'

/**
 * 객실 현황 배너
 * - 전체: 객실 리스트 등록 건수
 * - 배정완료: 배정 인원 ≥ 정원(만실)인 객실 수
 * - 잔여객실: 정원보다 배정 인원이 적은 객실 수
 */
export type RoomAssignmentRoomStatusCounts = {
  totalRegistered: number
  assignmentCompleted: number
  remainingRooms: number
}

/**
 * 인원 배정 현황 배너
 * - 전체: 해당 행사 참가 인원 전체
 * - 미배정: 객실 미배정 인원
 * - 임시배정: 자동·수동 배정 후 확정 전
 * - 배정완료: 배정 확정 인원
 */
export type RoomAssignmentParticipantStatusCounts = {
  totalParticipant: number
  unassigned: number
  tempAssigned: number
  confirmed: number
}

export type RoomAssignmentScheduleProps = {
  scheduleDate: Date
  onScheduleDateChange: (date: Date) => void
  /** 행사 기간이 있으면 달력에서 이 범위 밖 날짜 선택 불가 */
  scheduleDateMin?: Date
  scheduleDateMax?: Date
}

/** 선택된 객실 헤더 요약 */
export type RoomAssignmentSelectedRoomSummary = {
  hotel: string
  roomType: string
  roomNum: string
}

export type RoomCardItem = {
  id: number
  hotel: string
  roomNum: string
  roomType: string
  genderLabel: string
  assigned: number
  capacity: number
}

/** 기배정 인원 보기 팝업 — 그리드 행 */
export type RoomPreAssignedParticipantRow = {
  id: string
  name: string
  rankDuty: string
  subOrgName: string
}

/** ParticipantListColumn 컴포넌트 Props */
export type RoomAssignmentParticipantListColumnProps = {
  eventCode: string | null
  eventRoomStayNo: number | null
  /** 서버 한 페이지 응답 (`PageResponse`) — undefined 동안 빈 그리드 표시 */
  participantPage: EventRoomAssignmentListPage | undefined
  /** 객실별 배정 목록 API 로딩 */
  isParticipantListLoading?: boolean
  /** 인원 배정 현황 배너(기획 5-2) — getEventRoomDashboard. 없으면 0 */
  participantStatusCounts: RoomAssignmentParticipantStatusCounts | undefined
  selectedRoomSummary: RoomAssignmentSelectedRoomSummary | null
  onClearRoomSelection: () => void
  /** 서버사이드 필터 적용값 — MainLayout에서 관리 */
  appliedFilter: MemberListFilterValues
  /** 필터 적용 콜백 — MainLayout으로 전달 후 쿼리 재조회 */
  onFilterApply: (filter: MemberListFilterValues) => void
  /** 페이지네이션 (부모 lift-up) */
  pageNum: number
  pageSize: number
  /** (pageNum-1)*pageSize 파생값 — DataGrid skip prop 용 */
  skip: number
  /** DataGrid 내장 페이지네이션 콜백 */
  onPageChange: (event: DataGridPageChangeEvent) => void
  /** N개씩 보기 SelectBox 콜백 — value 는 string */
  onPageSizeChange: (value: string | number) => void
  /** 커스텀 Pagination 컴포넌트용 — 1-based 페이지 번호 */
  onGoToPage: (page: number) => void
  /** 키워드 검색 (부모 lift-up) */
  searchField: ParticipantSearchField
  onSearchFieldChange: (field: ParticipantSearchField) => void
  keyword: string
  onKeywordChange: (keyword: string) => void
  manualAssignSelection: EventRoomAssignmentListDtoV1[]
  manualAssignGridResetKey: number
  onManualAssignSelectionChange: (rows: EventRoomAssignmentListDtoV1[]) => void
  onOpenManualAssignModal: () => void
  onRequestCancelAssignment: (rows: EventRoomAssignmentListDtoV1[]) => void
  isCancelAssignmentPending: boolean
}
