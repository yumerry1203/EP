import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, View } from 'react-native'
import type { SvgProps } from 'react-native-svg'

import {
  type FrameLoop,
  type FrameState,
  getNextFrameState,
} from './frame-sequence.logic'

interface FrameSequenceProps {
  /** 재생 순서대로의 SVG 프레임 컴포넌트 배열 (참조 안정 필요 — 모듈 상수 권장) */
  frames: React.FC<SvgProps>[]
  width: number
  height: number
  /** 프레임당 노출 시간(ms) */
  frameDurationMs?: number
  /** 반복 정책 (기본 false = 1회) */
  loop?: FrameLoop
  /** 마운트 시 자동 재생 (기본 true) */
  autoPlay?: boolean
  /** 비루프 시퀀스 종료 시 1회 호출 */
  onComplete?: () => void
}

const DEFAULT_FRAME_DURATION_MS = 120

/**
 * SVG 프레임 배열을 타이머로 순차 재생하는 순수 UI 프리미티브.
 *
 * - reduce motion(접근성): 타이머 없이 마지막(완료) 프레임을 정적 렌더
 * - 비루프 종료 시 마지막 프레임 유지
 * - 진행 로직은 {@link getNextFrameState} (순수, `frame-sequence.logic`) 위임
 */
export const FrameSequence = ({
  frames,
  width,
  height,
  frameDurationMs = DEFAULT_FRAME_DURATION_MS,
  loop = false,
  autoPlay = true,
  onComplete,
}: FrameSequenceProps) => {
  const frameCount = frames.length
  const [index, setIndex] = useState(0)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setInterval> | null = null

    const start = (reduceMotion: boolean) => {
      if (!active) return
      if (reduceMotion || !autoPlay || frameCount <= 1) {
        // 정적: reduce motion 이면 완료(마지막) 프레임, 아니면 첫 프레임만 노출
        setIndex(reduceMotion ? frameCount - 1 : 0)
        return
      }
      setIndex(0)
      const state: FrameState = { index: 0, cycles: 0 }
      timer = setInterval(() => {
        const nextState = getNextFrameState(state, frameCount, loop)
        state.index = nextState.index
        state.cycles = nextState.cycles
        setIndex(nextState.index)
        if (nextState.done && timer) {
          clearInterval(timer)
          timer = null
          onCompleteRef.current?.()
        }
      }, frameDurationMs)
    }

    AccessibilityInfo.isReduceMotionEnabled()
      .then(start)
      .catch(() => start(false))

    return () => {
      active = false
      if (timer) clearInterval(timer)
    }
  }, [frameCount, frameDurationMs, loop, autoPlay])

  const Frame = frames[Math.min(index, frameCount - 1)]
  if (!Frame) return null

  return (
    <View style={{ width, height }}>
      <Frame width={width} height={height} />
    </View>
  )
}
FrameSequence.displayName = 'FrameSequence'
