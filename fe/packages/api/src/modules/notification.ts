import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'

// ─── 타입 ─────────────────────────────────────────────────────────────────────

/** 알림 목록 1행 */
export interface NotificationListItemDto {
  notificationNo: number
  notificationType: string
  title: string
  content: string
  link: string | null
  /** YYYYMMDDHH24MISS */
  regAt: string
  readYn: 'Y' | 'N'
}

/** POST /notifications/getNotificationList 응답 data */
export interface NotificationListData {
  list: NotificationListItemDto[]
  overLimitYn: 'Y' | 'N'
  unreadCountCurrentClient: number
  unreadCountOtherClient: number
}

/** 읽음 처리 공통 응답 data */
export interface NotificationReadResponse {
  readCount: number
  unreadCountCurrentClient: number
  unreadCountOtherClient: number
}

// ─── API ─────────────────────────────────────────────────────────────────────

/**
 * 웹알림 목록 (현재 접속 client 기준, 최대 99건)
 * POST /web/v1/notifications/getNotificationList
 */
export const getNotificationList = (): Promise<NotificationListData> =>
  apiPost('/notifications/getNotificationList', {})

/**
 * 웹알림 단건 읽음 처리
 * POST /web/v1/notifications/updateNotificationRead
 */
export const updateNotificationRead = (notificationNo: number): Promise<NotificationReadResponse> =>
  apiPost('/notifications/updateNotificationRead', { notificationNo })

/**
 * 웹알림 전체 읽음 처리 (현재 접속 client USER+CLIENT+ALL 미읽음 일괄)
 * POST /web/v1/notifications/updateAllNotificationRead
 */
export const updateAllNotificationRead = (): Promise<NotificationReadResponse> =>
  apiPost('/notifications/updateAllNotificationRead', {})

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────

export type NotificationOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<NotificationListItemDto, components['schemas']['NotificationItemDtoV1']>>,
  ExpectTrue<KeysMatchServer<NotificationListData, components['schemas']['NotificationListResponseV1']>>,
  ExpectTrue<KeysMatchServer<NotificationReadResponse, components['schemas']['NotificationReadResponseV1']>>,
]
