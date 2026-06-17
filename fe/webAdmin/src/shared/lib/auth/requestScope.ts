/**
 * 로그아웃·세션 교체 시 진행 중인 Axios 요청을 취소하기 위한 AbortController 스코프.
 * `clearAllAuthStorage`·`clearAuth`에서 `abort()` 후 컨트롤러를 교체해 이후 요청은 정상 진행한다.
 */
let controller = new AbortController()

export const getApiRequestAbortSignal = (): AbortSignal => {
  return controller.signal
}

/** SSE·fetch 등: 훅 로컬 `AbortController`와 로그아웃 시 전역 abort를 한 signal로 합친다. */
export const mergeWithLogoutAbort = (userAbort: AbortSignal): AbortSignal =>
  AbortSignal.any([userAbort, getApiRequestAbortSignal()])

export const abortAllPendingApiRequests = (): void => {
  controller.abort()
  controller = new AbortController()
}
