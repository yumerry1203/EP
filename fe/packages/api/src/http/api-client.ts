import {
  buildApiUrl as _buildApiUrl,
  buildSysApiUrl as _buildSysApiUrl,
  type ApiVersion,
} from '../config'
import { getApiConfig } from '../setup'
import type { ServerResponse } from '../types/api'
import { getHttpClient } from './client'
import { postExcelBlob, uploadExcelMultipart } from './excel-file'

// ─── URL 빌더 (전역 설정 자동 읽기) ──────────────────────────────────────────

/**
 * Gateway 패턴 URL 생성 — 전역 설정(clientType, version) 자동 읽기
 *
 * @example buildApiUrl('/login')                         // => '/web/v1/login'
 * @example buildApiUrl('/newFeature', { version: 'v2' }) // => '/web/v2/newFeature'
 */
export const buildApiUrl = (endpoint: string, override?: { version?: ApiVersion }): string => {
  const { clientType, version } = getApiConfig()
  return _buildApiUrl(endpoint, { clientType, version: override?.version ?? version })
}

/**
 * System Gateway 패턴 URL 생성 — 전역 설정 자동 읽기
 *
 * @example buildSysApiUrl('/commonCode/getCommonCodeGroupedList') // => '/sys/v1/...'
 * @example buildSysApiUrl('/sse/connect') // => '/sys/v1/sse/connect' (SSE — webAdmin `fetch-event-source`)
 */
export const buildSysApiUrl = (endpoint: string, version?: ApiVersion): string => {
  const { version: defaultVersion } = getApiConfig()
  return _buildSysApiUrl(endpoint, version ?? defaultVersion)
}

// ─── API 헬퍼 ────────────────────────────────────────────────────────────────

/**
 * Gateway POST 헬퍼 — 전역 설정(clientType, version) 자동 읽기
 *
 * 사용 패턴:
 *   apiPost<T>('/path', body)    // 조회/등록 — T 반환
 *   apiPost<T>('/path')          // body 없는 조회 — T 반환
 *   apiPost('/path', body)       // 수정/삭제 — void (서버 OK = data:null 정상)
 *   apiPost('/path')             // body 없는 액션 — void
 *
 * 주의: 서버가 success:true 이면서 data:null 을 반환하는 경우
 *   - void 엔드포인트(OK 응답): 정상 — undefined 반환
 *   - 데이터 엔드포인트: 서버 버그 — undefined 가 T 로 단언돼 소비처에서 런타임 오류
 *     → 각 소비 훅의 select/defaultValue 로 방어하거나 서버측 수정 필요
 */
export const apiPost = async <T = void>(
  endpoint: string,
  body?: unknown,
  opts?: { version?: ApiVersion }
): Promise<T> => {
  const response = await getHttpClient().post<ServerResponse<T>>(
    buildApiUrl(endpoint, opts),
    body ?? {}
  )
  const data = response.data.data
  // void(OK) 엔드포인트는 data:null 정상. 데이터 엔드포인트는 서버가 non-null 보장해야 함.
  if (data == null) return undefined as T
  return data
}

/**
 * System Gateway POST 헬퍼 (/sys/v1/...)
 * 대상: commonCode, 시스템 공통 API
 */
export const apiPostSys = async <T = void>(
  endpoint: string,
  body?: unknown,
  version?: ApiVersion
): Promise<T> => {
  const response = await getHttpClient().post<ServerResponse<T>>(
    buildSysApiUrl(endpoint, version),
    body ?? {}
  )
  const data = response.data.data
  if (data == null) return undefined as T
  return data
}

/**
 * Blob 다운로드 POST 헬퍼 (엑셀·파일 다운로드용)
 *
 * 사용 패턴:
 *   apiPostBlob('/path', body)   // body 있는 다운로드 (JSON 직렬화 대상 객체)
 *   apiPostBlob('/path')         // body 없는 다운로드
 */
export const apiPostBlob = (
  endpoint: string,
  body?: object,
  opts?: { version?: ApiVersion }
): Promise<Blob> =>
  postExcelBlob(getHttpClient(), buildApiUrl(endpoint, opts), body)

/**
 * Multipart FormData 업로드 POST 헬퍼 (엑셀·파일 업로드용)
 *
 * 서버 규약: `file` part + requestBody 각 키를 개별 FormData 항목으로 전송 (@ModelAttribute)
 *
 * 사용 패턴:
 *   apiPostFormData<T>('/path', file, { key: value })
 *   apiPostFormData<T>('/path', file)                   // requestBody 없음
 */
export const apiPostFormData = <T>(
  endpoint: string,
  file: File,
  requestBody?: Record<string, unknown>,
  opts?: { version?: ApiVersion }
): Promise<T> =>
  uploadExcelMultipart<T>(getHttpClient(), buildApiUrl(endpoint, opts), file, requestBody)
