import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

export interface IStorage {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  removeItem(key: string): Promise<void>
  clear(): Promise<void>
}

const TOKEN_KEYS = ['auth-token', 'refresh-token'] as const

class RNStorage implements IStorage {
  async getItem(key: string): Promise<string | null> {
    return AsyncStorage.getItem(key)
  }
  async setItem(key: string, value: string): Promise<void> {
    await AsyncStorage.setItem(key, value)
  }
  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key)
  }
  async clear(): Promise<void> {
    await AsyncStorage.clear()
  }
}

class SecureStorage implements IStorage {
  async getItem(key: string): Promise<string | null> {
    return SecureStore.getItemAsync(key)
  }
  async setItem(key: string, value: string): Promise<void> {
    // keychainAccessible 명시(iOS) — 첫 잠금해제 후 접근 + THIS_DEVICE_ONLY 로 iCloud/iTunes
    // 백업·복원을 통한 타기기 토큰 유출 차단. 토큰은 앱 active(잠금해제) 상태에서만 읽으므로
    // AFTER_FIRST_UNLOCK 로 충분(콜드스타트·백그라운드 갱신 무영향). Android(Keystore)는 무시됨.
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    })
  }
  async removeItem(key: string): Promise<void> {
    await SecureStore.deleteItemAsync(key)
  }
  async clear(): Promise<void> {
    await Promise.all(TOKEN_KEYS.map((k) => SecureStore.deleteItemAsync(k)))
  }
}

export const storage: IStorage = new RNStorage()

/**
 * Expo Go / Web에서 AsyncStorage fallback 사용
 * - isExpoGo: appOwnership === 'expo' (Expo Go 앱)
 * - isWeb: expo-secure-store v15는 web exports 없음 → SecureStore.getItemAsync() throws
 */
const isExpoGo = Constants.appOwnership === 'expo'
const isWeb = Platform.OS === 'web'
export const secureStorage: IStorage = isExpoGo || isWeb ? new RNStorage() : new SecureStorage()

const ACCESS_KEY = 'auth-token'
const REFRESH_KEY = 'refresh-token'

/**
 * 토큰 보관 (자동로그인 ON=영구 / OFF=메모리만)
 * - `persistMode`: 마지막 `setSession`의 persist 여부. refresh(`setToken`/`setRefreshToken`)가 같은 모드를 유지.
 * - 메모리 변수는 앱 종료 시 소실 → OFF 세션은 재시작 시 자동 소멸(로그인 화면).
 * - SecureStore에 토큰이 있다 = 자동로그인 ON으로 로그인했다 (별도 플래그 불필요).
 * - `authEpoch`: 세션 세대 번호. 세션 식별이 바뀔 때(`setSession`=로그인·회사전환, `clearAll`=로그아웃)
 *   +1. `@repo/api`가 요청 시 스냅샷 → 응답 시 번호가 바뀌었으면 폐기(SESSION_SUPERSEDED).
 *   회사 전환 시 이전 회사 요청의 늦은 응답이 새 회사 캐시에 섞이는 것을 막는다(abort 미사용, epoch만).
 *   refresh(`setToken`/`setRefreshToken`)는 같은 세션이라 bump 하지 않는다.
 */
let memoryAccessToken: string | null = null
let memoryRefreshToken: string | null = null
let persistMode = false
let authEpoch = 0

export const authStorage = {
  /** AT 조회 — 메모리 우선, 없으면 SecureStore(Cold Start fallback) */
  getToken: async (): Promise<string | null> =>
    memoryAccessToken ?? (await secureStorage.getItem(ACCESS_KEY)),
  /** RT 조회 — 메모리 우선, 없으면 SecureStore */
  getRefreshToken: async (): Promise<string | null> =>
    memoryRefreshToken ?? (await secureStorage.getItem(REFRESH_KEY)),

  /**
   * 로그인 세션 토큰 저장.
   * @param persist true(자동로그인 ON) → SecureStore 영구 + 메모리 / false(OFF) → 메모리만(SecureStore 비움)
   */
  setSession: async (
    accessToken: string,
    refreshToken: string,
    persist: boolean
  ): Promise<void> => {
    memoryAccessToken = accessToken
    memoryRefreshToken = refreshToken
    persistMode = persist
    authEpoch += 1
    if (persist) {
      await Promise.all([
        secureStorage.setItem(ACCESS_KEY, accessToken),
        secureStorage.setItem(REFRESH_KEY, refreshToken),
      ])
    } else {
      await Promise.all([
        secureStorage.removeItem(ACCESS_KEY),
        secureStorage.removeItem(REFRESH_KEY),
      ])
    }
  },

  /**
   * 전이(Step2 회사선택) TEMP 토큰 — **메모리만** 저장(SecureStore 미기록).
   * 회사선택 한 단계용 전이 토큰이라 디스크 영속 이유가 없다(네이티브는 웹의 새로고침이 없음).
   * 영속 시 ①keychain 잔류 ②콜드스타트가 TEMP 를 Bearer 로 재시도하는 부작용 발생.
   * persistMode 는 사용자 자동로그인 선택값을 보존(이후 Step99 실제 토큰 stickiness 유지),
   * 진입 시 직전 영구 토큰은 제거한다.
   */
  setTempSession: async (tempToken: string, persist: boolean): Promise<void> => {
    memoryAccessToken = tempToken
    memoryRefreshToken = ''
    persistMode = persist
    await Promise.all([secureStorage.removeItem(ACCESS_KEY), secureStorage.removeItem(REFRESH_KEY)])
  },

  /** AT 단독 갱신(refresh 인터셉터) — 기억된 persist 모드 유지 */
  setToken: async (token: string): Promise<void> => {
    memoryAccessToken = token
    if (persistMode) await secureStorage.setItem(ACCESS_KEY, token)
  },
  /** RT 단독 갱신(refresh 인터셉터) — 기억된 persist 모드 유지 */
  setRefreshToken: async (token: string): Promise<void> => {
    memoryRefreshToken = token
    if (persistMode) await secureStorage.setItem(REFRESH_KEY, token)
  },

  /** 현재 영구보관(자동로그인 ON) 모드 여부 */
  isPersistMode: (): boolean => persistMode,

  /** 세션 세대 번호 (setup.ts `getAuthEpoch` 가 소비 — 회사 전환 시 늦은 응답 폐기용) */
  getAuthEpoch: (): number => authEpoch,

  /**
   * Cold Start: SecureStore에 저장된(=자동로그인 ON) 토큰을 메모리로 로드 + persist 모드 on.
   * @returns 영구 저장된 AT 존재 여부 (true면 자동로그인 재인증 대상)
   */
  hydrateFromSecureStore: async (): Promise<boolean> => {
    const [at, rt] = await Promise.all([
      secureStorage.getItem(ACCESS_KEY),
      secureStorage.getItem(REFRESH_KEY),
    ])
    if (!at) return false
    memoryAccessToken = at
    memoryRefreshToken = rt
    persistMode = true
    return true
  },

  /** 전체 초기화 (로그아웃·세션 종료) — 메모리·SecureStore·모드 모두 리셋 */
  clearAll: async (): Promise<void> => {
    memoryAccessToken = null
    memoryRefreshToken = null
    persistMode = false
    authEpoch += 1
    await Promise.all(TOKEN_KEYS.map((k) => secureStorage.removeItem(k)))
  },
}
