/**
 * FrameSequence 진행 로직 (순수 — JSX/RN 의존 없음, 단위 테스트 대상)
 */

/** false=1회 재생 후 마지막 프레임 유지 / true=무한 반복 / N=N 사이클 후 정지 */
export type FrameLoop = boolean | number

export interface FrameState {
  index: number
  cycles: number
}

export interface FrameStepResult extends FrameState {
  done: boolean
}

/**
 * 프레임 시퀀스의 다음 상태를 계산하는 순수 함수 (타이머/effect 와 분리).
 *
 * @param state 현재 `{ index, cycles }`
 * @param frameCount 전체 프레임 수
 * @param loop `false`=1회 / `true`=무한 / `N`=N 사이클
 * @returns 다음 `{ index, cycles, done }` — `done` 은 비루프/마지막 사이클 종료 시 true
 */
export const getNextFrameState = (
  state: FrameState,
  frameCount: number,
  loop: FrameLoop,
): FrameStepResult => {
  const maxCycles = loop === true ? Infinity : typeof loop === 'number' ? loop : 1
  const next = state.index + 1
  if (next < frameCount) {
    return { index: next, cycles: state.cycles, done: false }
  }
  const cycles = state.cycles + 1
  if (cycles >= maxCycles) {
    return { index: frameCount - 1, cycles, done: true }
  }
  return { index: 0, cycles, done: false }
}
