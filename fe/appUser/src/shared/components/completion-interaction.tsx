import Applause0 from '@assets/images/common/completion/applause_0.svg'
import Applause1 from '@assets/images/common/completion/applause_1.svg'
import Applause2 from '@assets/images/common/completion/applause_2.svg'
import Applause3 from '@assets/images/common/completion/applause_3.svg'
import Applause4 from '@assets/images/common/completion/applause_4.svg'
import Applause5 from '@assets/images/common/completion/applause_5.svg'
import Applause6 from '@assets/images/common/completion/applause_6.svg'
import Letter0 from '@assets/images/common/completion/letter_0.svg'
import Letter1 from '@assets/images/common/completion/letter_1.svg'
import Letter2 from '@assets/images/common/completion/letter_2.svg'
import Letter3 from '@assets/images/common/completion/letter_3.svg'
import Particles from '@assets/images/common/completion/particles.svg'
import Smile0 from '@assets/images/common/completion/smile_0.svg'
import Smile1 from '@assets/images/common/completion/smile_1.svg'
import Smile2 from '@assets/images/common/completion/smile_2.svg'
import Whistle0 from '@assets/images/common/completion/whistle_0.svg'
import Whistle1 from '@assets/images/common/completion/whistle_1.svg'
import Whistle2 from '@assets/images/common/completion/whistle_2.svg'
import { View } from 'react-native'
import type { SvgProps } from 'react-native-svg'

import { cn } from '@/shared/lib/utils'
import { FrameSequence } from '@/shared/ui/frame-sequence'
import type { FrameLoop } from '@/shared/ui/frame-sequence.logic'

export type CompletionVariant = 'smile' | 'applause' | 'whistle' | 'letter'

/**
 * 모션 튜닝 파라미터 — 프로토타입 대조/디바이스 확인 후 값만 조정 (구조 변경 불필요).
 * - frameDurationMs: 프레임당 노출 시간
 * - loop: false=1회 후 정지 / N=N 사이클 반복
 */
const SMILE_DURATION_MS = 200
const APPLAUSE_DURATION_MS = 70
const WHISTLE_DURATION_MS = 200
const LETTER_DURATION_MS = 200

const FACE_SIZE = 94
const PARTICLE_WIDTH = 140
/** 140 폭 파티클 레이어 안에서 94 일러스트의 중앙 정렬 오프셋 (시안 동일) */
const FACE_LEFT_IN_PARTICLE = (PARTICLE_WIDTH - FACE_SIZE) / 2

interface VariantConfig {
  frames: React.FC<SvgProps>[]
  frameWidth: number
  frameHeight: number
  frameLeft: number
  outerWidth: number
  outerHeight: number
  frameDurationMs: number
  loop: FrameLoop
  particles: boolean
}

const SMILE_FRAMES = [Smile0, Smile1, Smile2]
const APPLAUSE_FRAMES = [
  Applause0,
  Applause1,
  Applause2,
  Applause3,
  Applause4,
  Applause5,
  Applause6,
]
const WHISTLE_FRAMES = [Whistle0, Whistle1, Whistle2]
const LETTER_FRAMES = [Letter0, Letter1, Letter2, Letter3]

const VARIANTS: Record<CompletionVariant, VariantConfig> = {
  // 웃음 — 얼굴(94)만 프레임, 컬러 파티클 레이어(140) 합성
  smile: {
    frames: SMILE_FRAMES,
    frameWidth: FACE_SIZE,
    frameHeight: FACE_SIZE,
    frameLeft: FACE_LEFT_IN_PARTICLE,
    outerWidth: PARTICLE_WIDTH,
    outerHeight: FACE_SIZE,
    frameDurationMs: SMILE_DURATION_MS,
    loop: false,
    particles: true,
  },
  // 박수 — 손(94)만 프레임, 컬러 파티클 레이어(140) 합성, 1회 재생
  applause: {
    frames: APPLAUSE_FRAMES,
    frameWidth: FACE_SIZE,
    frameHeight: FACE_SIZE,
    frameLeft: FACE_LEFT_IN_PARTICLE,
    outerWidth: PARTICLE_WIDTH,
    outerHeight: FACE_SIZE,
    frameDurationMs: APPLAUSE_DURATION_MS,
    loop: false,
    particles: true,
  },
  // 휘파람 — 프레임(140)에 좌우 Point 점이 이미 포함 (별도 파티클 없음)
  whistle: {
    frames: WHISTLE_FRAMES,
    frameWidth: PARTICLE_WIDTH,
    frameHeight: FACE_SIZE,
    frameLeft: 0,
    outerWidth: PARTICLE_WIDTH,
    outerHeight: FACE_SIZE,
    frameDurationMs: WHISTLE_DURATION_MS,
    loop: false,
    particles: false,
  },
  // 봉투 — 94 단독 (파티클 없음)
  letter: {
    frames: LETTER_FRAMES,
    frameWidth: FACE_SIZE,
    frameHeight: FACE_SIZE,
    frameLeft: 0,
    outerWidth: FACE_SIZE,
    outerHeight: FACE_SIZE,
    frameDurationMs: LETTER_DURATION_MS,
    loop: false,
    particles: false,
  },
}

interface CompletionInteractionProps {
  variant: CompletionVariant
  /** 비루프(웃음·휘파람·봉투) 시퀀스 종료 시 1회 호출 */
  onComplete?: () => void
  className?: string
}

/**
 * 완료/도착 화면 캐릭터 인터랙션 (프레임 시퀀스 sprite).
 *
 * variant 별로 SVG 프레임 배열 + (필요 시) 컬러 파티클 레이어를 합성해 {@link FrameSequence} 로 재생한다.
 * 기존 정적 일러스트(`ImgSmile`·`ImgApplause`·`ImgSad`·`IconLatter`)를 대체한다.
 */
export const CompletionInteraction = ({
  variant,
  onComplete,
  className,
}: CompletionInteractionProps) => {
  const config = VARIANTS[variant]

  return (
    <View
      className={cn(className)}
      style={{ width: config.outerWidth, height: config.outerHeight }}
    >
      {config.particles ? (
        <Particles
          width={config.outerWidth}
          height={config.outerHeight}
          style={{ position: 'absolute', left: 0, top: 0 }}
        />
      ) : null}
      <View style={{ position: 'absolute', left: config.frameLeft, top: 0 }}>
        <FrameSequence
          frames={config.frames}
          width={config.frameWidth}
          height={config.frameHeight}
          frameDurationMs={config.frameDurationMs}
          loop={config.loop}
          onComplete={onComplete}
        />
      </View>
    </View>
  )
}
CompletionInteraction.displayName = 'CompletionInteraction'
