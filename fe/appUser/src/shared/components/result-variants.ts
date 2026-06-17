import ImgApplause from '@assets/images/common/img_applause.svg'
import ImgSad from '@assets/images/common/img_sad.svg'
import type React from 'react'

/**
 * 결과 화면 Variant 타입
 *
 * - 'signup': 회원가입 완료. 구조가 다른 두 종(참가/불참)과 달라
 *   ResultPopup 안에서 직접 구성 (config-driven 아님).
 * - 'participation' / 'absence': 동일한 구조 (제목 + 강조 + 안내 카드 2개)
 *   → RESULT_VARIANTS 로 데이터화.
 */
export type ResultVariant = 'signup' | 'participation' | 'absence'

/**
 * RESULT_VARIANTS 데이터에 매핑되는 variant (signup 제외).
 */
type ConfigDrivenVariant = Exclude<ResultVariant, 'signup'>

type VariantContent = {
  titleLine1: string
  titleHighlight: string
  buttonText: string
  ImageComponent: React.ComponentType<{ width?: number; height?: number }>
  text1Line1?: string
  text1Highlight?: string
  text2?: string
}

export const RESULT_VARIANTS: Record<ConfigDrivenVariant, VariantContent> = {
  participation: {
    titleLine1: '참가 등록이 완료되었어요\n행사에서 ',
    titleHighlight: '곧 만나요!',
    buttonText: '확인',
    ImageComponent: ImgApplause,
    text1Highlight: '1월 1일(월) 23:59 ',
    text1Line1: '까지 앱에서 참석 여부 변경 가능',
    text2: '행사 일정, 변경 사항은\n앱에서 실시간 확인 가능',
  },
  absence: {
    titleLine1: '불참 등록이 완료되었어요\n다음에 ',
    titleHighlight: '꼭 함께해요!',
    buttonText: '확인',
    ImageComponent: ImgSad,
    text1Highlight: '1월 1일(월) 23:59 ',
    text1Line1: '까지\n앱에서 참석 여부 변경 가능',
    text2: '이후 공지사항은 별도\n안내 예정',
  },
}
