/**
 * import.meta.env 대체 — Jest(CJS)·Vite(ESM) 모두 지원
 * process.env 사용 (Vite: define으로 주입, Jest: jest.setup에서 설정)
 */
export const env = {
  get DEV() {
    return process.env.NODE_ENV !== 'production'
  },
  get PROD() {
    return process.env.NODE_ENV === 'production'
  },
  get VITE_GOOGLE_MAPS_API_KEY() {
    return process.env.VITE_GOOGLE_MAPS_API_KEY ?? ''
  },
  get VITE_APP_QR_URL() {
    return process.env.VITE_APP_QR_URL ?? ''
  },
  get VITE_DISABLE_GUARDS() {
    return process.env.VITE_DISABLE_GUARDS === 'true'
  },
  get VITE_MOCK_AUTH() {
    return process.env.VITE_MOCK_AUTH === 'true'
  },
  get VITE_API_BASE_URL() {
    return process.env.VITE_API_BASE_URL ?? ''
  },
  /**
   * 주입 값(기본 `web`). **HTTP `clientType`/`setupApi`에는 쓰이지 않음** — `WEBADMIN_GATEWAY_CLIENT_TYPE`(`web`) 고정.
   * `app`으로 두면 개발 시 `warnIfWebAdminPlatformIsNotWeb`만 동작(호출 경로는 여전히 `/web/...`).
   * @see `@/app/config/authProductScope`
   */
  get VITE_APP_PLATFORM() {
    return (process.env.VITE_APP_PLATFORM ?? 'web') as 'web' | 'app'
  },
}

/** ENV: API URL 등 (기존 코드 호환) */
export const ENV = {
  get API_BASE_URL() {
    const base = env.VITE_API_BASE_URL || 'http://localhost:9999'
    return base.replace(/\/$/, '')
  },
  /**
   * `VITE_APP_PLATFORM`과 동일 — **진단·경고용**. API Gateway prefix는 `WEBADMIN_GATEWAY_CLIENT_TYPE`로 고정.
   */
  get APP_PLATFORM() {
    return env.VITE_APP_PLATFORM
  },
  get IS_DEV() {
    return env.DEV
  },
}
