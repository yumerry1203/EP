import { apiPostBlob, apiPostFormData } from '../http/api-client'
import type { UserRoleCode } from './auth'
import type { MembershipStatus, UserSearchDto } from './member'
import type { UploadFailRow, UploadPayloadResponse } from '../types/excel-upload'

/** 일괄 초대 업로드 실패 항목 — OpenAPI `UploadFailRow` */
export type BulkInviteFailItem = UploadFailRow

/** 구성원 일괄 초대 업로드 응답 — OpenAPI `UploadPayloadResponse` */
export type BulkInviteUploadResponse = UploadPayloadResponse

/** OpenAPI `UserExcelDownloadRequestV1` — 구성원 목록 엑셀 다운로드 요청.
 * `orgnzNo`는 OAS 미명시(optional)이나 비즈니스 필수값으로 처리. */
export interface DownloadExcelMemberListRequest {
  orgnzNo: number
  /** 단일 역할 필터 — userRoleList 미지정(또는 빈 배열) 시 fallback으로 사용 */
  userRole?: UserRoleCode
  /** 역할 다중 필터 — non-empty이면 IN 절 우선, userRole 무시 */
  userRoleList?: UserRoleCode[]
  /** 단일 가입상태 필터 — membershipStatusList 미지정(또는 빈 배열) 시 fallback으로 사용 */
  membershipStatus?: MembershipStatus
  /** 가입 상태 다중 필터 — non-empty이면 OR 결합 우선, membershipStatus 무시 */
  membershipStatusList?: MembershipStatus[]
  /** 통합 검색 — getUserList 와 동일 searchList(USER_NAME/EMAIL/MOBILE_NO=E, USER_CODE=E/L) */
  searchList?: UserSearchDto[]
  pageNum?: number
  pageSize?: number
  /** OWNER(O) 전용 — 타 회사 구성원 조회 시 지정. 미지정 시 본인 회사로 fallback */
  targetClientNo?: number
  /** 소비처가 searchParams spread로 추가 필드를 전달할 수 있도록 허용 */
  [key: string]: unknown
}

/**
 * POST .../user/file/downloadInviteTemplate — 구성원 일괄초대 양식 다운로드
 * @param targetClientNo - OWNER(O) 전용. 타 회사 양식 다운로드 시 지정. 미지정 시 본인 회사
 * @returns Blob (엑셀 양식 파일)
 */
export const downloadInviteTemplate = (targetClientNo?: number): Promise<Blob> =>
  apiPostBlob('/user/file/downloadInviteTemplate', targetClientNo != null ? { targetClientNo } : undefined)

/**
 * POST .../user/file/uploadBulkInvite — 구성원 일괄초대 업로드 (multipart)
 * @param file - 업로드할 파일
 * @param targetClientNo - 대상 회사 clientNo. null/미전달이면 본인 회사로 fallback. OWNER 외 권한은 입력 무시
 * @returns 일괄초대 업로드 결과 응답
 */
export const uploadBulkInvite = (
  file: File,
  targetClientNo?: number
): Promise<BulkInviteUploadResponse> =>
  apiPostFormData<BulkInviteUploadResponse>(
    '/user/file/uploadBulkInvite',
    file,
    targetClientNo != null ? { targetClientNo } : undefined
  )

/**
 * POST .../user/file/downloadExcelMemberList — 구성원 목록 엑셀 다운로드.
 * `orgnzNo`는 OAS required.
 * @param data - 요청 데이터
 * @returns Blob (엑셀 파일)
 */
export const downloadExcelMemberList = (
  data: DownloadExcelMemberListRequest
): Promise<Blob> =>
  apiPostBlob('/user/file/downloadExcelMemberList', data)
