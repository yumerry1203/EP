/**
 * Maps JavaScript API 로더 이후 `window.google` 주입.
 * 전역 `google` 네임스페이스 타입은 `compilerOptions.types` 의 `google.maps` (`@types/google.maps`)가 제공.
 */
declare global {
  interface Window {
    google?: typeof google
  }
}

export {}
