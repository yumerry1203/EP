import { useRef, useState } from 'react'
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView } from 'react-native'

/** 맨 위 근처만 플로팅 버튼 노출 (약간의 바운스·서브픽셀 허용) */
const SCROLL_TOP_VISIBILITY_PX = 32

/**
 * FloatingAnchorButton과 함께 사용하는 스크롤 앵커 훅 (RN)
 *
 * - scrollViewRef: ScrollView에 연결
 * - anchorYRef: 타깃 섹션의 onLayout에서 Y 좌표 저장
 * - visible: 세로 스크롤이 맨 위에 있을 때만 true
 * - handleScroll: ScrollView onScroll에 연결
 * - setAnchorY: 타깃 View onLayout에서 호출
 * - scrollToAnchor: 버튼 onPress에 연결
 */
export const useFloatingAnchor = () => {
  const scrollViewRef = useRef<ScrollView>(null)
  const anchorYRef = useRef<number>(0)
  const [visible, setVisible] = useState(true)

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrollY = event.nativeEvent.contentOffset.y
    setVisible(scrollY <= SCROLL_TOP_VISIBILITY_PX)
  }

  const setAnchorY = (y: number) => {
    anchorYRef.current = y
  }

  const scrollToAnchor = () => {
    scrollViewRef.current?.scrollTo({ y: anchorYRef.current, animated: true })
  }

  return {
    scrollViewRef,
    visible,
    handleScroll,
    setAnchorY,
    scrollToAnchor,
  }
}
