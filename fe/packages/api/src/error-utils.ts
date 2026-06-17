import type { ApiError, ServerResponse } from './types/api'

/**
 * ServerResponse에서 data를 안전하게 추출.
 * HTTP 인터셉터가 success:false 시 이미 throw하므로,
 * 이 함수에 도달했을 때 data가 null이면 서버 버그임을 명시적으로 알린다.
 *
 * @throws {Error} 서버가 success:true임에도 data:null을 반환한 경우
 */
export const requireData = <T>(response: { data: ServerResponse<T> }, endpoint?: string): T => {
  const data = response.data.data
  if (data == null) {
    throw new Error(
      `[api] Server returned success:true but data is null${endpoint ? ` (${endpoint})` : ''}`
    )
  }
  return data
}

/**
 * API 에러를 파싱하여 에러 코드와 메시지를 반환
 * 메시지는 서버가 내려준 message를 그대로 사용한다.
 *
 * **API 에러 문구는 서버 담당 — FE 폴백 없음**(2026-06-13). `defaultMessage` 기본값은 빈 문자열이며,
 * 서버 message 가 없으면 빈 문자열을 그대로 반환한다(소비처가 `if(message)` 로 빈 표시를 가드).
 * 네트워크/404·5xx 등 "서버가 줄 수 없는" 케이스의 문구는 HTTP 클라이언트(`http/client.ts`)가 채운다.
 *
 * @param error - API 에러 (unknown 타입)
 * @param defaultMessage - 서버 message 부재 시 사용할 문구 (기본값 '' = 폴백 없음)
 * @returns 에러 코드와 메시지 객체
 */
export const parseApiError = (
  error: unknown,
  defaultMessage: string = ''
): { code: number | string; message: string } => {
  try {
    const apiError = error as unknown as ApiError
    const errorCode = apiError.code ?? 0
    const errorMessage = apiError.message || defaultMessage

    return {
      code: errorCode,
      message: errorMessage,
    }
  } catch {
    return {
      code: 0,
      message: defaultMessage,
    }
  }
}

/**
 * API 에러에서 에러 메시지만 추출 (서버 message 그대로 · FE 폴백 없음)
 *
 * @param error - API 에러 (unknown 타입)
 * @param defaultMessage - 서버 message 부재 시 사용할 문구 (기본값 '' = 폴백 없음)
 * @returns 에러 메시지 문자열 (서버 message 없으면 '')
 *
 * @example
 * ```tsx
 * const message = getApiErrorMessage(mutation.error, '') // 서버 message 만, 없으면 ''
 * if (message) alert.error(message)
 * ```
 */
export const getApiErrorMessage = (
  error: unknown,
  defaultMessage: string = ''
): string => {
  return parseApiError(error, defaultMessage).message
}

/** 시스템 에러 종류 — 양쪽 앱 `SystemErrorPage` 노출 조건 (web `systemErrorStore` · app `systemErrorStore` 공용) */
export type SystemErrorType = 'network' | 'temporary'

/**
 * 에러가 "시스템 에러"인지 분류 — webAdmin·appUser 공통 규칙 (단일 정의).
 *
 * - `network`: 응답 없음 (인터셉터가 `NETWORK_ERROR` 로 정규화)
 * - `temporary`: HTTP 5xx (서버 장애·일시 오류)
 * - 그 외 (4xx·비즈 코드·인증 등): `null` — 각 앱의 Alert/toast/inline 처리 유지
 */
export const classifySystemError = (error: unknown): SystemErrorType | null => {
  if (!error || typeof error !== 'object') return null

  if ((error as ApiError).code === 'NETWORK_ERROR') return 'network'

  const status = (error as ApiError).status
  if (typeof status === 'number' && status >= 500 && status < 600) return 'temporary'

  // 게이트웨이가 HTTP 5xx 를 비즈니스 code 필드(숫자/숫자문자열)로 노출하는 엣지케이스 방어.
  // 현재 알려진 BIZ_ERROR_CODES 엔 500~599 코드가 없으나, raw 5xx 폴스루 대비로 의도적으로 유지.
  const code = (error as ApiError).code
  const codeNum =
    typeof code === 'number'
      ? code
      : typeof code === 'string' && /^\d+$/.test(code)
        ? Number(code)
        : NaN
  if (!Number.isNaN(codeNum) && codeNum >= 500 && codeNum < 600) return 'temporary'

  return null
}
