import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet'
import React, { Children, useCallback, useEffect, useMemo, useState } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'
import { Platform, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors, shadows } from '@/shared/config/theme'

const SHEET_CONTENT_BOTTOM_PAD = 24

/**
 * 최저 스냅 높이 = 시트 **맨 아래에서 위로 살짝 올라온 영역의 px**.
 * 탭 네비 위 스택 영역 기준 핸들 띠만: **네비 바로 위 28px**만 보이게 맞춤.
 */
const PEEK_HEIGHT_PX = 28

/** `snapPoints` 미지정 시 두 번째 스냅 — 미지정이면 여기값 사용 (`undefined`면 gorhom 이 `.replace` 에서 크래시) */
const DEFAULT_OPEN_SNAP_POINT: string | number = '44%'

export type ScreenBottomSheetProps = {
  children: React.ReactNode
  snapPoints?: (string | number)[]
  /**
   * `snapPoints`를 안 넘길 때만 사용. **첫 진입 시 열려 있는 높이**이면서 **최대 확장**까지 동일 (% 또는 px).
   * 더 높은 3단 스냅이 필요하면 `snapPoints` 배열을 직접 넘기면 됨.
   */
  openSnapPoint?: string | number
  /**
   * true면 열림 스냅을 **콘텐츠 높이에 정확히 맞춤**(gorhom dynamicSizing). 피크(핸들)는 유지.
   * `snapPoints`를 직접 넘기면 무시됨. 콘텐츠가 짧은 상세 시트(지도 등)용.
   */
  fitContent?: boolean
  /**
   * 초기 스냅 인덱스.
   * 기본 `[28, openSnap]`에서 **1** = 진입 시 `openSnap` 높이. **0** = 피크만 노출 상태로 시작.
   * `enablePanDownToClose`로 완전 닫기를 켠 경우 `-1`도 가능.
   */
  initialIndex?: number
  /**
   * `true`면 아래로 당겨 시트를 화면에서 없앰 (`index` -1).
   * 지도 화면 기본은 `false` — 최저 스냅(핸들만)까지만 내려감.
   */
  enablePanDownToClose?: boolean
  /** 시트 스냅 인덱스 변경 (`enablePanDownToClose` 시 `-1` = 완전 닫힘) */
  onChange?: (index: number) => void
  /** `BottomSheet` 루트에 전달 (예: `zIndex`) */
  style?: StyleProp<ViewStyle>
  bottomInset?: number
}

/**
 * 화면 하단에 고정되는 **비모달** 바텀시트(핸들 드래그로 스냅 이동).
 * 지도 등 풀스크린 콘텐츠 위에 얹을 때 사용합니다.
 */
export const ScreenBottomSheet = ({
  children,
  snapPoints: snapPointsProp,
  openSnapPoint,
  fitContent = false,
  initialIndex = 1,
  enablePanDownToClose = false,
  onChange,
  style,
  bottomInset: bottomInsetProp,
}: ScreenBottomSheetProps) => {
  const insets = useSafeAreaInsets()

  const [sheetIndex, setSheetIndex] = useState(initialIndex)
  useEffect(() => {
    setSheetIndex(initialIndex)
  }, [initialIndex])
  // fitContent: 피크만 명시하고 열림 스냅은 dynamicSizing 이 콘텐츠 높이로 자동 추가
  const isDynamic = fitContent && snapPointsProp == null
  const snapPoints = useMemo(
    (): (string | number)[] =>
      snapPointsProp ??
      (isDynamic ? [PEEK_HEIGHT_PX] : [PEEK_HEIGHT_PX, openSnapPoint ?? DEFAULT_OPEN_SNAP_POINT]),
    [snapPointsProp, openSnapPoint, isDynamic]
  )

  const bottomInset = bottomInsetProp ?? 0

  const scrollChildren = useMemo(
    () =>
      Children.toArray(children).filter((child) => {
        if (typeof child === 'number' || typeof child === 'bigint') return false
        if (typeof child === 'string' && child.replace(/\u00a0/g, ' ').trim() === '') {
          return false
        }
        return true
      }),
    [children]
  )

  /** 시트 루트에 `flex:1`을 주면 스냅 높이·콘텐츠 패닝 제스처가 꼬일 수 있음 — 부모 `flex:1` 래퍼만 채우기 */
  const sheetStyle = useMemo(
    () =>
      [
        {
          marginBottom: Platform.OS === 'ios' ? 8 : 6,
        },
        style,
      ] as StyleProp<ViewStyle>,
    [style]
  )

  const handleChange = useCallback(
    (index: number) => {
      setSheetIndex(index)
      onChange?.(index)
    },
    [onChange]
  )

  /** 첫 스냅이 px(피크)일 때만 최저에서 본문 접어 핸들만 보이게 */
  const collapseContentAtMinSnap = typeof snapPoints[0] === 'number'
  const hideSheetBody = collapseContentAtMinSnap && sheetIndex === 0

  return (
    <BottomSheet
      index={sheetIndex}
      onChange={handleChange}
      snapPoints={snapPoints}
      enablePanDownToClose={enablePanDownToClose}
      enableDynamicSizing={isDynamic}
      /** 본문 영역에서도 아래로 드래그 시 낮은 스냅으로 이동 (핸들만이 아님) */
      enableContentPanningGesture
      enableHandlePanningGesture
      bottomInset={bottomInset}
      style={sheetStyle}
      handleIndicatorStyle={{
        backgroundColor: colors.gray1,
        width: 40,
        height: 4,
        borderRadius: 2,
      }}
      backgroundStyle={{
        backgroundColor: colors.background,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: colors.border,
        ...shadows.md,
      }}
    >
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        {...(Platform.OS === 'android' ? { overScrollMode: 'never' as const } : {})}
        scrollEnabled={!hideSheetBody}
        contentContainerStyle={{
          // fitContent: 탭바 위에 뜨는 시트(코스 등) — 탭바가 safe-area 처리하므로 insets 미가산, 버튼↔탭바 간격 최소화
          paddingBottom: isDynamic ? 12 : SHEET_CONTENT_BOTTOM_PAD + Math.max(insets.bottom, 8),
        }}
      >
        <View
          className="px-6 pb-1 pt-3"
          style={
            hideSheetBody
              ? { height: 0, overflow: 'hidden', opacity: 0, paddingTop: 0, paddingBottom: 0 }
              : undefined
          }
          pointerEvents={hideSheetBody ? 'none' : 'auto'}
        >
          {scrollChildren}
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  )
}

ScreenBottomSheet.displayName = 'ScreenBottomSheet'
