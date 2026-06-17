import type { LottieRefCurrentProps } from 'lottie-react'
import Lottie from 'lottie-react'
import type { MutableRefObject } from 'react'
import { useEffect, useState } from 'react'

import { loadPublicLottieJson } from '../loadPublicLottieJson'
import { resultScreenParticleLottieSrcs } from '../resultVariants'

/** 히어로 일러스트 영역 기준 파티클 표시 배율(디자인 스케일업) */
const PARTICLE_LOTTIE_SCALE = 4
/** 매 렌더마다 객체 재생성 방지 — 상수이므로 모듈 스코프에 고정 */
const PARTICLE_SCALE_STYLE = { transform: `scale(${PARTICLE_LOTTIE_SCALE})` } as const

type ResultAuthParticlesProps = {
  /** false: 히어로 동기 시 버스트 전까지 정지 프레임 0 */
  autoplay?: boolean
  lottieRef?: MutableRefObject<LottieRefCurrentProps | null>
  /** false: 버스트 1회(히어로 Lottie 사용 시) */
  loop?: boolean
}

/**
 * 히어로 슬롯(부모 relative 박스) 안에 깔리는 파티클 — Moggoji_Confetti
 */
export const ResultAuthParticles = ({
  autoplay = true,
  loop = true,
  lottieRef,
}: ResultAuthParticlesProps) => {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-visible">
      {resultScreenParticleLottieSrcs.map((src, i) => (
        <ParticleLayer
          key={src}
          lottieRef={i === 0 ? lottieRef : undefined}
          src={src}
          autoplay={autoplay}
          loop={loop}
        />
      ))}
    </div>
  )
}

ResultAuthParticles.displayName = 'ResultAuthParticles'

const ParticleLayer = ({
  autoplay,
  loop,
  lottieRef,
  src,
}: {
  autoplay: boolean
  loop: boolean
  lottieRef?: MutableRefObject<LottieRefCurrentProps | null>
  src: string
}) => {
  const [animationData, setAnimationData] = useState<unknown>(null)

  useEffect(() => {
    let cancelled = false
    void loadPublicLottieJson(src)
      .then((data) => {
        if (!cancelled) setAnimationData(data)
      })
      .catch(() => {
        if (!cancelled) setAnimationData(null)
      })
    return () => {
      cancelled = true
    }
  }, [src])

  if (animationData == null) return null

  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-visible">
      <Lottie
        animationData={animationData}
        autoplay={autoplay}
        loop={loop}
        className="h-full w-full max-h-full origin-center object-contain opacity-90"
        lottieRef={lottieRef}
        style={PARTICLE_SCALE_STYLE}
        role="presentation"
      />
    </div>
  )
}

ParticleLayer.displayName = 'ParticleLayer'
