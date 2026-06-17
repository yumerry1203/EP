import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Application from 'expo-application'
import * as Crypto from 'expo-crypto'
import { Platform } from 'react-native'

/**
 * - **Expo Web** (`Platform.OS === 'web'`): api-docs UUID v4 — 브라우저에 저장해 재사용.
 * - **iOS**: `expo-application` IDFV(벤더 단위 UUID).
 * - **Android**: `androidId`는 보통 UUID가 아니므로, 동일 기기에 대해 동일하게 유지되는 SHA-256 기반 UUID 형태로 정규화.
 *
 * `APP_PLATFORM`(Gateway `app`/`web`)과 무관 — **런타임이 브라우저인지 네이티브인지**는 `Platform.OS`로만 판별.
 */
const STORAGE_WEB = 'app-device-id'
const STORAGE_NATIVE_FALLBACK = 'app-device-id-native-fallback'

const UUID_V4_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const isUuidV4 = (value: string): boolean => UUID_V4_RE.test(value.trim())

const createUuidV4 = (): string => {
  const c = globalThis.crypto
  if (c?.randomUUID) {
    return c.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0
    const v = ch === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/** SHA-256 기반 16바이트 → RFC 4122 UUID v4 비트 규칙 적용(결정적) */
const uuidV4FromOpaqueId = async (opaque: string): Promise<string> => {
  const hex = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `app-device:${opaque}`
  )
  const raw = hex.padEnd(32, '0').slice(0, 32)
  const bytes = new Uint8Array(16)
  for (let i = 0; i < 16; i += 1) {
    bytes[i] = parseInt(raw.slice(i * 2, i * 2 + 2), 16)
  }
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  const toHex = (n: number) => n.toString(16).padStart(2, '0')
  let out = ''
  for (let i = 0; i < 16; i += 1) out += toHex(bytes[i]!)
  return `${out.slice(0, 8)}-${out.slice(8, 12)}-${out.slice(12, 16)}-${out.slice(16, 20)}-${out.slice(20, 32)}`
}

const getOrCreateNativeFallback = async (): Promise<string> => {
  const raw = await AsyncStorage.getItem(STORAGE_NATIVE_FALLBACK)
  if (raw && isUuidV4(raw)) {
    return raw.trim()
  }
  const id = createUuidV4()
  await AsyncStorage.setItem(STORAGE_NATIVE_FALLBACK, id)
  return id
}

export const getOrCreateDeviceId = async (): Promise<string> => {
  if (Platform.OS === 'web') {
    const raw = await AsyncStorage.getItem(STORAGE_WEB)
    if (raw && isUuidV4(raw)) {
      return raw.trim()
    }
    const id = createUuidV4()
    await AsyncStorage.setItem(STORAGE_WEB, id)
    return id
  }

  if (Platform.OS === 'ios') {
    const idfv = await Application.getIosIdForVendorAsync()
    if (idfv) {
      if (isUuidV4(idfv)) {
        return idfv
      }
      return uuidV4FromOpaqueId(idfv)
    }
    return getOrCreateNativeFallback()
  }

  if (Platform.OS === 'android') {
    try {
      const aid = Application.getAndroidId()
      if (aid) {
        if (isUuidV4(aid)) {
          return aid
        }
        return uuidV4FromOpaqueId(aid)
      }
    } catch {
      /* Expo Web 등 비-Android에서 호출 방지 */
    }
    return getOrCreateNativeFallback()
  }

  return getOrCreateNativeFallback()
}

/**
 * 로그인·회사 전환 등 API body용 — 서버는 UUID v4(소문자 hex)를 기대하는 경우가 많아 정규화한다.
 */
export const getDeviceIdForApiBody = async (): Promise<string> => {
  const id = await getOrCreateDeviceId()
  const lower = id.trim().toLowerCase()
  if (isUuidV4(lower)) {
    return lower
  }
  return uuidV4FromOpaqueId(id.trim())
}
