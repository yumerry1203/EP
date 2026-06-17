import Constants from 'expo-constants'
import { z } from 'zod'

const envSchema = z.object({
  API_BASE_URL: z.string().url().default('https://eventflow-gw-dev.fingate.kr'),
  SYSTEM_CODE: z.string().min(1).default('MOGGOJI'),
  APP_PLATFORM: z
    .string()
    .transform((v) => v.trim().toLowerCase())
    .pipe(z.enum(['app', 'web']))
    .default('app'),
  GOOGLE_MAPS_GEOCODING_API_KEY: z.string().default(''),
})

const extra = Constants.expoConfig?.extra ?? {}

const parsed = envSchema.safeParse({
  API_BASE_URL: extra.API_BASE_URL,
  SYSTEM_CODE: extra.SYSTEM_CODE,
  APP_PLATFORM: extra.APP_PLATFORM,
  GOOGLE_MAPS_GEOCODING_API_KEY: extra.GOOGLE_MAPS_GEOCODING_API_KEY,
})

if (!parsed.success && __DEV__) {
  console.warn('[ENV] 환경변수 검증 실패:', parsed.error.flatten().fieldErrors)
}

const env = parsed.success ? parsed.data : envSchema.parse({})

interface Env {
  API_BASE_URL: string
  SYSTEM_CODE: string
  APP_VERSION: string
  APP_PLATFORM: 'app' | 'web'
  GOOGLE_MAPS_GEOCODING_API_KEY: string
  IS_DEV: boolean
}

export const ENV: Env = {
  API_BASE_URL: env.API_BASE_URL,
  SYSTEM_CODE: env.SYSTEM_CODE,
  APP_VERSION: Constants.expoConfig?.version || '0.0.1',
  /**
   * Gateway `clientType` — API 경로 `/app/v1` vs `/web/v1`.
   * **Expo에서 브라우저로 띄웠는지 / 실제 기기인지는 `Platform.OS`로 판별** (`src/core/deviceId.ts`).
   * - `app`: moggoji 기본 — 로그인 Step UI·`deviceId` 전송(런타임에 웹이면 UUID, 네이티브면 기기 기반).
   * - `web`: 웹 클라이언트 스펙 — Step 3~5 전용 화면 없음, `login`에 `deviceId` 미전송.
   */
  APP_PLATFORM: env.APP_PLATFORM,
  GOOGLE_MAPS_GEOCODING_API_KEY: env.GOOGLE_MAPS_GEOCODING_API_KEY,
  IS_DEV: __DEV__,
}
