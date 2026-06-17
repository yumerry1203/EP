import type { LottieRefCurrentProps } from 'lottie-react'
import Lottie from 'lottie-react'
import type { MutableRefObject } from 'react'
import { useEffect, useState } from 'react'

import { loadPublicLottieJson } from '../loadPublicLottieJson'
import type { ResultVariantMedia } from '../resultVariants'

type Props = {
  heroLottieRef?: MutableRefObject<LottieRefCurrentProps | null>
  media: ResultVariantMedia
  /** 히어로 Lottie 재생 중 매 프레임 진행률(0~1) — `lottieRef.animationItem` 스냅샷 대신 실제 인스턴스에서 계산 */
  onHeroFrameProgress?: (progress01: number) => void
}

/**
 * 인증 결과 상단 Lottie — `contentFramePx`로 레이아웃 박스 고정. 파티클은 `AuthResultIllustration`에서 겹침.
 */
export const ResultAuthMedia = ({
  heroLottieRef,
  media,
  onHeroFrameProgress,
}: Props) => (
  <LottieFromPublicJson
    contentFramePx={media.contentFramePx}
    heroLottieRef={heroLottieRef}
    onHeroFrameProgress={onHeroFrameProgress}
    src={media.src}
  />
)

const LottieFromPublicJson = ({
  contentFramePx,
  heroLottieRef,
  onHeroFrameProgress,
  src,
}: {
  contentFramePx?: { h: number; w: number }
  heroLottieRef?: MutableRefObject<LottieRefCurrentProps | null>
  onHeroFrameProgress?: (progress01: number) => void
  src: string
}) => {  
  const [animationData, setAnimationData] = useState<unknown>(null)
  /**
   * `animationData` 가 어느 src 에 대한 데이터인지 추적.
   * src 전환 중(`readyForSrc !== src`)에는 구 animation 인스턴스에 enterFrame 을 붙이지 않아
   * 이전 threshold 로 파티클 버스트가 잘못 발동하는 경쟁 조건을 방지한다.
   */
  const [readyForSrc, setReadyForSrc] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void loadPublicLottieJson(src)
      .then((data) => {
        if (!cancelled) {
          setAnimationData(data)
          setReadyForSrc(src)
        }
      })
      .catch(() => {
        if (!cancelled) setAnimationData(null)
      })
    return () => {
      cancelled = true
    }
  }, [src])

  /**
   * `lottie-react`가 ref에 넣는 `animationItem`은 초기에 없을 수 있어,
   * 인스턴스가 잡힐 때까지 rAF로 폴링한 뒤 `enterFrame`에서 진행률만 넘긴다.
   *
   * `readyForSrc !== src` 가드: src 가 바뀌었지만 새 animationData 가 아직 로드 전인
   * 짧은 윈도우 동안 구 animation 에 새 threshold 리스너가 붙는 것을 차단한다.
   */
  useEffect(() => {
    if (!onHeroFrameProgress || !heroLottieRef || animationData == null || readyForSrc !== src) {
      return
    }
    let alive = true
    let raf = 0
    let detach: (() => void) | undefined

    const tryAttach = () => {
      if (!alive) return
      const ref = heroLottieRef.current
      /** 인스턴스가 아직이면 `animationItem`만 있고 내부 콜백 맵이 비어 `enterFrame` 접근 시 터질 수 있음 */
      if (!ref?.animationLoaded) {
        raf = requestAnimationFrame(tryAttach)
        return
      }
      const item = ref.animationItem
      const total = item?.totalFrames
      if (!item || total == null || total <= 0) {
        raf = requestAnimationFrame(tryAttach)
        return
      }
      const onFrame = () => {
        if (!alive) return
        const t = item.totalFrames
        if (t <= 0) return
        onHeroFrameProgress(item.currentFrame / t)
      }
      try {
        item.addEventListener('enterFrame', onFrame)
      } catch {
        if (!alive) return
        raf = requestAnimationFrame(tryAttach)
        return
      }
      detach = () => {
        try {
          item.removeEventListener('enterFrame', onFrame)
        } catch {
          /* destroy 레이스 */
        }
      }
      /**
       * loop=false 시 threshold 이전에 listener 부착이 완료돼도 이미 지나쳤거나
       * animation이 종료된 경우를 대비해 현재 프레임으로 즉시 1회 체크.
       */
      onFrame()
    }

    tryAttach()

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      detach?.()
    }
  }, [animationData, heroLottieRef, onHeroFrameProgress, readyForSrc, src])

  if (animationData == null) {
    if (contentFramePx) {
      return (
        <div
          aria-hidden
          className="shrink-0"
          style={{ height: contentFramePx.h, width: contentFramePx.w }}
        />
      )
    }
    return <div aria-hidden className="h-full w-full min-h-0" />
  }

  const lottie = (
    <Lottie
      animationData={animationData}
      loop={false}
      className={
        contentFramePx
          ? 'h-full w-full max-h-full object-contain'
          : 'h-full w-full object-contain'
      }
      lottieRef={heroLottieRef}
      role="presentation"
    />
  )

  if (contentFramePx) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div
          className="flex shrink-0 items-center justify-center overflow-hidden"
          style={{ height: contentFramePx.h, width: contentFramePx.w }}
        >
          {lottie}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full items-center justify-center">
      {lottie}
    </div>
  )
}

LottieFromPublicJson.displayName = 'LottieFromPublicJson'

ResultAuthMedia.displayName = 'ResultAuthMedia'
