/**
 * getNextFrameState — 프레임 시퀀스 진행 결정 로직 (순수 함수)
 *
 * 타이머/effect 와 분리된 순수 로직만 검증한다 (React 19 renderHook·nativewind 회피 정책).
 */
import { getNextFrameState } from './frame-sequence.logic'

describe('getNextFrameState', () => {
  it('시퀀스 중간에서는 다음 인덱스로 진행하고 done=false', () => {
    expect(getNextFrameState({ index: 0, cycles: 0 }, 3, false)).toEqual({
      index: 1,
      cycles: 0,
      done: false,
    })
    expect(getNextFrameState({ index: 1, cycles: 0 }, 3, false)).toEqual({
      index: 2,
      cycles: 0,
      done: false,
    })
  })

  it('loop=false 는 1회 재생 후 마지막 프레임을 유지하고 done=true', () => {
    expect(getNextFrameState({ index: 2, cycles: 0 }, 3, false)).toEqual({
      index: 2,
      cycles: 1,
      done: true,
    })
  })

  it('loop=N 은 N 사이클 동안 0으로 되돌아가며 반복', () => {
    // 1번째 사이클 종료 → 다시 0
    expect(getNextFrameState({ index: 2, cycles: 0 }, 3, 3)).toEqual({
      index: 0,
      cycles: 1,
      done: false,
    })
    // 2번째 사이클 종료 → 다시 0
    expect(getNextFrameState({ index: 2, cycles: 1 }, 3, 3)).toEqual({
      index: 0,
      cycles: 2,
      done: false,
    })
    // 3번째(마지막) 사이클 종료 → 마지막 프레임 유지 + done
    expect(getNextFrameState({ index: 2, cycles: 2 }, 3, 3)).toEqual({
      index: 2,
      cycles: 3,
      done: true,
    })
  })

  it('loop=true 는 무한 반복 (done 없음)', () => {
    expect(getNextFrameState({ index: 6, cycles: 99 }, 7, true)).toEqual({
      index: 0,
      cycles: 100,
      done: false,
    })
  })

  it('단일 프레임(count=1)은 즉시 완료', () => {
    expect(getNextFrameState({ index: 0, cycles: 0 }, 1, false)).toEqual({
      index: 0,
      cycles: 1,
      done: true,
    })
  })
})
