import { AxiosHeaders, type AxiosInstance } from 'axios'

import { requireData } from '../error-utils'
import type { ServerResponse } from '../types/api'

// ─── 엑셀 Blob 다운로드 (POST → Blob) ─────────────────────────────────────────

/**
 * POST 요청으로 엑셀 등 바이너리(Blob)를 받아 반환한다.
 *
 * 서버가 오류 시 JSON 응답을 반환해도 responseType:'blob'으로 인해
 * Blob으로 래핑되므로, Content-Type으로 분기해 에러를 재throw한다.
 *
 * @param client  Axios 인스턴스
 * @param url     요청 URL
 * @param body    요청 body (기본 `{}`)
 */
export const postExcelBlob = async (
  client: AxiosInstance,
  url: string,
  body: object = {}
): Promise<Blob> => {
  const response = await client.post<Blob>(url, body, { responseType: 'blob' })
  const blob = response.data

  const contentType = (response.headers['content-type'] as string | undefined) ?? ''
  if (contentType.includes('application/json')) {
    const text = await blob.text()
    const json = JSON.parse(text) as { message?: string; code?: number }
    throw new Error(json.message ?? '파일 다운로드에 실패했습니다.')
  }

  return blob
}

// ─── 엑셀 업로드 (multipart: file + @ModelAttribute 평탄 필드) ──────────────

/**
 * 엑셀 파일을 multipart/form-data로 업로드한다.
 *
 * 서버 규약: `file` part + requestBody의 각 키-값을 개별 FormData 항목으로 전송 (@ModelAttribute).
 * Axios에서 `Content-Type`을 직접 지정하면 boundary가 누락될 수 있으므로
 * FormData를 그대로 넘기고 Axios가 헤더를 자동 생성하게 한다.
 *
 * @param client       Axios 인스턴스
 * @param url          요청 URL
 * @param file         업로드할 파일
 * @param requestBody  추가 폼 필드 (기본 `{}`) — 각 키가 개별 FormData 항목으로 전송됨
 */
export const uploadExcelMultipart = async <T>(
  client: AxiosInstance,
  url: string,
  file: File,
  requestBody: Record<string, unknown> = {}
): Promise<T> => {
  const formData = new FormData()
  formData.append('file', file)
  // 서버 @ModelAttribute 규약: JSON blob 대신 각 필드를 개별 FormData 항목으로 전송
  Object.entries(requestBody).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, String(value))
    }
  })

  const response = await client.post<ServerResponse<T>>(url, formData, {
    transformRequest: [
      (data, headers) => {
        if (typeof FormData !== 'undefined' && data instanceof FormData && headers != null) {
          if (headers instanceof AxiosHeaders) {
            headers.delete('Content-Type')
          } else {
            const plain = headers as Record<string, unknown>
            delete plain['Content-Type']
            delete plain['content-type']
          }
        }
        return data
      },
    ],
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
  })
  return requireData<T>(response, url)
}
