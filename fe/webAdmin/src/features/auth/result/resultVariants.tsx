import type { ReactNode } from 'react'

import type { UserRole } from '@/entities/auth/types'
import { env } from '@/shared/config/env'

/**
 * 결과 화면 Variant — 서버 역할 코드(O/R/A/U/P) + 'access' 그대로 사용
 * - access: 참가자 접근 제한 → 앱 안내 (로그인/조직 선택 후)
 * - O: 서비스 신청 완료 (접수→검토→권한 부여 단계 표시)
 * - R·A·P: 가입 완료 → 어드민 이용 안내
 * - U: 일반 회원 가입 완료 → 앱 안내
 */
export type ResultVariant = 'access' | UserRole

/** 상단 일러스트 — Lottie + 선택적 `contentFramePx` 레이아웃 박스(px, 예: Frecracker 63×64·Letter 113×114) */
export type ResultVariantMedia = {
  contentFramePx?: { h: number; w: number }
  src: string
}

/**
 * Variant 콘텐츠 타입
 */
type VariantContent = {
  title: ReactNode
  description: ReactNode
  buttonText?: string
  media: ResultVariantMedia
  qrText?: ReactNode
  qrUrl?: string
}

const qrUrl: string | undefined = env.VITE_APP_QR_URL || undefined



/** `public/lottie/*.json` — 포그라운드 */
const lottieLetter = '/lottie/Moggoji_Letter.json'
const lottieFrecracker = '/lottie/Moggoji_Frecracker.json'
const lottieHand = '/lottie/Moggoji_hand.json'
export const resultScreenParticleLottieSrcs = ['/lottie/Moggoji_Confetti.json'] as const

/** Hand(access) 히어로 — Figma 80×87 ×1.25 → 반올림 */
const handContentFramePx = { h: 148, w: 161 } as const
/** Frecracker 히어로 — Figma 기준 ×1.25 → 반올림 */
const frecrackerContentFramePx = { h: 64, w: 63 } as const
/** Letter(O) 히어로 — Figma 90×91 ×1.25 → 반올림 */
const letterContentFramePx = { h: 114, w: 113 } as const
/** 파티클(Confetti) 전용 박스 — 90×91 고정, 플로우 높이와 무관하게 히어로 그래픽 중앙에 겹침 */
export const resultParticleBackdropPx = { w: 120, h: 130 } as const
/** 모든 결과 화면 배경 파티클 — Moggoji_Confetti (`resultParticleBackdropPx` 영역에 렌더) */


/** R·A·P 공통 콘텐츠 (관리자/파트너) */
const adminPartnerContent: VariantContent = {
  title: '회원가입 완료',
  description: (
    <>
      관리자 권한으로 가입되었습니다.
      <br />
      이제 어드민에서 행사 관리 서비스를 이용할 수 있습니다.
    </>
  ),
  buttonText: '로그인하러 가기',
  media: {
    contentFramePx: frecrackerContentFramePx,
    src: lottieFrecracker,
  },
  qrText: (
    <>
      모바일 앱에서는 현장대응과 알림기능을<br />
      편리하게 이용하실 수 있습니다.
    </>
  ),
  qrUrl,
}

/**
 * 결과 화면 Variant 데이터
 * FSD 원칙: model에 상수 데이터 정의
 */
export const resultVariants: Record<ResultVariant, VariantContent> = {
  /** 참가자 접근 제한 → 앱 안내 */
  access: {
    title: '앱에서 만나요!',
    description: '행사 참가자를 위한 서비스는 모바일 앱에서 제공하고 있습니다.',
    buttonText: '로그아웃',
    media: {
      contentFramePx: handContentFramePx,
      src: lottieHand,
    },
    qrText: (
      <>
        모바일 앱에서 행사 확인과 알림기능을<br />
        편리하게 이용해보세요.
      </>
    ),
    qrUrl,
  },
  /** O: 서비스 신청 완료 → 접수/검토/권한부여 단계 표시 */
  O: {
    title: (
      <>
        <span className="text-primary-gradient">서비스 신청완료!</span>
        <br />
        신청해 주셔서 감사합니다.
      </>
    ),
    description: '운영자 확인 후 이용 권한이 부여됩니다.',
    media: {
      contentFramePx: letterContentFramePx,
      src: lottieLetter,
    },
  },
  /** R: 대표관리자 가입 완료 */
  R: adminPartnerContent,
  /** A: 관리자 가입 완료 */
  A: adminPartnerContent,
  /** P: 운영파트너 가입 완료 */
  P: adminPartnerContent,
  /** U: 일반(참가자) 가입 완료 */
  U: {
    title: '회원가입 완료',
    description: (
      <>
        <span>일반(참가자) 권한으로 가입되었습니다.</span>
        <br />
        행사 참가자를 위한 서비스는 모바일 앱에서 제공하고 있습니다.
      </>
    ),
    media: {
      contentFramePx: frecrackerContentFramePx,
      src: lottieFrecracker,
    },
    qrText: (
      <>
        모바일 앱에서 행사 확인과 알림기능을<br />
        편리하게 이용해보세요.
      </>
    ),
    qrUrl,
  },
}

