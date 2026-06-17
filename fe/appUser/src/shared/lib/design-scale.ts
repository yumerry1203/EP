/**
 * 피그마 기준 프레임(360×780) 대비 현재 창 폭 비율로 레이아웃 픽셀을 스케일합니다.
 * 가로·세로 간격 동일 계수 적용 (= width 비율).
 */
import { useWindowDimensions } from 'react-native'

/** 글로벌 디자인 아트보드 (피그마 글로벌 해상도) */
export const DESIGN_DIMENSIONS = {
  WIDTH: 360,
  HEIGHT: 780,
} as const

/** windowWidth / DESIGN_WIDTH */
export const getHorizontalScale = (screenWidth: number): number => screenWidth / DESIGN_DIMENSIONS.WIDTH

export interface UseDesignScaleResult {
  scale: number
  /** 디자인 좌표(px)·간격값 → 현재 화면 dp */
  sw: (designPx: number) => number
}

export const useDesignScale = (): UseDesignScaleResult => {
  const { width } = useWindowDimensions()
  const scale = getHorizontalScale(width)
  const sw = (designPx: number) => designPx * scale
  return { scale, sw }
}
