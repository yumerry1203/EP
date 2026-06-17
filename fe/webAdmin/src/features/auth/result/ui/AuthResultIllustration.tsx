import type { LottieRefCurrentProps } from 'lottie-react'
import type { CSSProperties } from 'react'
import { useCallback, useEffect, useRef } from 'react'

import { getParticleBurstAtHeroProgressForSrc } from '../authLottieParticleSync'
import type { ResultVariant, ResultVariantMedia } from '../resultVariants'
import { resultParticleBackdropPx } from '../resultVariants'
import { ResultAuthMedia } from './ResultAuthMedia'
import { ResultAuthParticles } from './ResultAuthParticles'

/** 파티클 박스 고정 크기 — 상수이므로 모듈 스코프에 고정해 매 렌더 객체 재생성 방지 */
const PARTICLE_BACKDROP_STYLE: CSSProperties = {
  height: resultParticleBackdropPx.h,
  width: resultParticleBackdropPx.w,
}

type Props = {
  /** R·A·P처럼 동일 `media` 객체를 쓰는 variant 구분용 — 파티클 버스트 리셋 */
  illustrationKey: ResultVariant
  media: ResultVariantMedia
}

/**
 * 히어로 Lottie + Confetti — 히어로 진행률에 맞춰 Confetti 1회 재생.
 */
export const AuthResultIllustration = ({ illustrationKey, media }: Props) => {
  const particleRef = useRef<LottieRefCurrentProps | null>(null)
  const heroLottieRef = useRef<LottieRefCurrentProps | null>(null)
  const burstFired = useRef(false)

  const burstAtProgress = getParticleBurstAtHeroProgressForSrc(media.src)

  const burstResetKey = `${illustrationKey}:${media.src}`

  useEffect(() => {
    burstFired.current = false
    /** 이전 버스트 잔여 재생 중단 후 frame 0 대기 */
    particleRef.current?.goToAndStop(0, true)
  }, [burstResetKey])

  const handleHeroFrameProgress = useCallback(
    (progress: number) => {
      if (burstFired.current) return
      if (progress >= burstAtProgress) {
        burstFired.current = true
        particleRef.current?.goToAndPlay(0, true)
      }
    },
    [burstAtProgress],
  )

  return (
    <div className="relative mx-auto flex w-full shrink-0 justify-center">
      <div className="relative inline-flex shrink-0">
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2 overflow-visible"
          style={PARTICLE_BACKDROP_STYLE}
        >
          <ResultAuthParticles autoplay={false} loop={false} lottieRef={particleRef} />
        </div>
        <div className="relative z-10 flex items-center justify-center">
          {/* key=burstResetKey: 동일 src(R·A·P·U 공유 Frecracker)라도 variant 전환 시 강제 re-mount → 애니메이션 재시작 */}
          <ResultAuthMedia
            key={burstResetKey}
            heroLottieRef={heroLottieRef}
            media={media}
            onHeroFrameProgress={handleHeroFrameProgress}
          />
        </div>
      </div>
    </div>
  )
}

AuthResultIllustration.displayName = 'AuthResultIllustration'
