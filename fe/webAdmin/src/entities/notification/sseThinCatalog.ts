/**
 * SSE thin-event 카탈로그 (서버 발행 type = SSE `event:` 이름과 동일)
 *
 * @see `server-docs/docs-spec/plans/done/sse-thin-event-redesign.md` §5
 * @see `server-docs/docs-api/system/notification/notificationSseController.html`
 */
export const SSE_THIN_EVENT = {
  NOTIFICATION_ARRIVED: 'notification-arrived',
  CLIENT_NOTIFICATION_ARRIVED: 'client-notification-arrived',
  NOTIFICATION_READ: 'notification-read',
  COMMON_CODE_CHANGED: 'common-code-changed',
  CODE_MAPPING_CHANGED: 'code-mapping-changed',
  FORCE_LOGOUT: 'force-logout',
  SYSTEM_BROADCAST: 'system-broadcast',
  CONNECTED: 'connected',
  HEARTBEAT: 'heartbeat',
  SUPERSEDED: 'superseded',
} as const
