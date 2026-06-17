import ImgScheduleList from '@assets/images/onboarding/onboarding-list-icons.png'
import ImgScheduleAvatar from '@assets/images/onboarding/onboarding-schedule-avatar.png'
import ImgSchedulePhone from '@assets/images/onboarding/onboarding-schedule-phone.png'
import { useEffect, useRef } from 'react'
import { Animated, Easing, Image, View } from 'react-native'

import { shadows } from '@/shared/config/theme'
import { useDesignScale } from '@/shared/lib/design-scale'

interface ScheduleOnboardingVisualProps {
  /** 현재 보이는 슬라이드인지 — true 진입 시 시퀀스 재생, 이탈 시 초기화 */
  isActive: boolean
  imageAlt: string
}

// Figma 프레임(APP_CM_0202_G, 360×780) 좌표 기준. 컨테이너 = Phone 프레임(x58 y274 244×302)
const PHONE_W = 244
const PHONE_H = 302
// pill: Figma 초기 x170/w20 → 최종 x44/w272, y318/h48, 중심 x180(프레임 중앙) 고정.
// 컨테이너(=phone frame) 기준 top = 318-274 = 44. 가운데 정렬 + width 만 키워 중앙에서 커짐.
const PILL_TOP = 44
const PILL_H = 48
const PILL_START_W = 50
const PILL_END_W = 272
// 콘텐츠(아바타+문구 통합 이미지) — onboarding-schedule-avatar.png 494×80 = 247×40, 흰 텍스트 포함.
// pill(x44) 좌측 5px 안쪽(x49)부터, 세로 중앙
const AVATAR_INSET_LEFT = 5
const CONTENT_W = 247
const CONTENT_H = 40
// 아이콘 리스트(onboarding-list-icons.png) — PNG 720×120, 칩 7개 / period 100 / 첫칩 중심 58(여백14+반지름44).
const LIST_PNG_W = 720
const LIST_PNG_H = 120
const LIST_CHIP_COUNT = 7
const LIST_CHIP_PERIOD = 100
const LIST_FIRST_CHIP_CENTER = 58
// 화면 전체 폭에 "풀 3개 + 좌우 반원" = 4 period 가 들어가도록 칩 크기를 derive(높이 고정 X).
const LIST_VISIBLE_FULL = 3
const LIST_DESIGN_WINDOW = 360 // 디자인 프레임(=디바이스) 폭
const LIST_PERIOD = LIST_DESIGN_WINDOW / (LIST_VISIBLE_FULL + 1) // 90 (표시 period)
const LIST_RENDER_SCALE = LIST_PERIOD / LIST_CHIP_PERIOD // 0.9
const LIST_W = LIST_PNG_W * LIST_RENDER_SCALE // 한 장 표시 너비
const LIST_H = LIST_PNG_H * LIST_RENDER_SCALE // 표시 높이(derive)
const LIST_STEP = LIST_PERIOD // 한 칸
const LIST_LOOP = LIST_CHIP_COUNT * LIST_STEP // 한 바퀴(7칸) = seamless 주기
const LIST_COPY2_OFFSET = LIST_LOOP - LIST_W // 둘째 장 겹침(여백 상쇄 → 이음새 간격 균일)
// 가운데 칩을 화면 중앙에 정렬하는 시작 오프셋 (무한 루프라 시작점만 결정)
const LIST_OFFSET_X = LIST_DESIGN_WINDOW / 2 - (LIST_FIRST_CHIP_CENTER * LIST_RENDER_SCALE + LIST_STEP)
const LIST_TOP = 144
// 고정 흰 원(슬롯) — 스크롤 줄 "뒤"에 깔아 원·그림자는 고정, 아이콘만 디졸브로 바뀌게 함.
// 슬롯 중심: 0,90,180,270,360 (좌우 반원 + 가운데 풀 3개). 스크롤 칩이 항상 이 위치에 정렬됨.
const LIST_CHIP_DISPLAY = 88 * LIST_RENDER_SCALE // 칩 지름
const LIST_EDGE_TOP = LIST_TOP + (LIST_H - LIST_CHIP_DISPLAY) / 2 // 스크롤 칩과 세로 정렬
const LIST_SLOT_CENTERS = Array.from(
  { length: LIST_VISIBLE_FULL },
  (_, i) => (i + 1) * LIST_PERIOD,
) // 가운데 풀 슬롯 [90,180,270] — 줄 "뒤" 고정 원 (아이콘만 디졸브)
const LIST_EDGE_CENTERS = [0, LIST_DESIGN_WINDOW] // 좌우 반원 [0,360] — 줄 "위"에 덮어 항상 순백
// 우→좌 한 칸씩 디졸브 무한 루프. Figma: 지연 350ms + 디졸브 600ms, 처음부터 실행
const LIST_STEP_DELAY_MS = 350
const LIST_STEP_DURATION_MS = 600
// 등장 타이밍 (원본 Figma 상호작용) — 내용 등장 타이밍은 WIP라 임시
const PILL_DELAY_MS = 200
const PILL_SPRING = { mass: 1, stiffness: 100, damping: 15 } as const
const CONTENT_DURATION_MS = 280 // pill 이 다 커진 뒤 페이드인

/**
 * 온보딩 2번(my-schedule) 슬라이드 비주얼.
 */
export const ScheduleOnboardingVisual = ({ isActive, imageAlt }: ScheduleOnboardingVisualProps) => {
  const { sw, scale } = useDesignScale()
  const pillProgressRef = useRef(new Animated.Value(0))
  const contentProgressRef = useRef(new Animated.Value(0))
  const listTxRef = useRef(new Animated.Value(0))
  const listOpacityRef = useRef(new Animated.Value(1))

  useEffect(() => {
    const pill = pillProgressRef.current
    const content = contentProgressRef.current

    if (!isActive) {
      pill.setValue(0)
      content.setValue(0)
      return
    }

    // pill 이 다 커진 뒤에야 내용 페이드인 → sequence 로 순차 실행
    const animation = Animated.sequence([
      Animated.spring(pill, {
        toValue: 1,
        delay: PILL_DELAY_MS,
        useNativeDriver: false, // width 는 layout property
        ...PILL_SPRING,
      }),
      Animated.timing(content, {
        toValue: 1,
        duration: CONTENT_DURATION_MS,
        useNativeDriver: true, // opacity 전용 → UI 스레드 (pill width 와 별도 Value, sequence 충돌 없음)
      }),
    ])
    animation.start()

    return () => {
      animation.stop()
    }
  }, [isActive])

  // 아이콘 줄 — 한 칸씩 "디졸브"(페이드아웃 → 안 보이는 동안 한 칸 이동 → 페이드인)로 우→좌 진행.
  // pill 과 독립적으로 처음부터 무한 루프.
  useEffect(() => {
    const tx = listTxRef.current
    const opacity = listOpacityRef.current
    if (!isActive) {
      tx.stopAnimation()
      opacity.stopAnimation()
      tx.setValue(0)
      opacity.setValue(1)
      return
    }
    let cancelled = false
    let offset = 0
    const step = () => {
      if (cancelled) return
      Animated.sequence([
        Animated.delay(LIST_STEP_DELAY_MS),
        Animated.timing(opacity, {
          toValue: 0,
          duration: LIST_STEP_DURATION_MS / 2,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (cancelled || !finished) return
        // 안 보이는 동안 한 칸 이동 (한 바퀴 = -LIST_W → 0 으로 seamless 리셋)
        offset -= LIST_STEP
        if (offset <= -LIST_LOOP + 0.5) offset = 0
        tx.setValue(offset * scale)
        Animated.timing(opacity, {
          toValue: 1,
          duration: LIST_STEP_DURATION_MS / 2,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }).start(({ finished: fadeInDone }) => {
          if (cancelled || !fadeInDone) return
          step()
        })
      })
    }
    step()
    return () => {
      cancelled = true
      tx.stopAnimation()
      opacity.stopAnimation()
    }
  }, [isActive, scale])

  const pillWidth = pillProgressRef.current.interpolate({
    inputRange: [0, 1],
    outputRange: [sw(PILL_START_W), sw(PILL_END_W)],
    extrapolate: 'clamp',
  })

  return (
    // 컨테이너 = Con 전체 폭(화면 너비). 폰은 가운데, 리스트는 화면 전체 폭으로 깔림.
    // overflow-hidden: 양옆 반원이 옆 슬라이드로 삐져나가지 않게 슬라이드 경계에서 클립
    <View
      className="w-full overflow-hidden"
      style={{ height: sw(PHONE_H) }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={imageAlt}
    >
      {/* 폰 — 가운데 정렬 (Figma x58, 중심 = 프레임 중앙) */}
      <View className="absolute left-0 right-0 items-center">
        <Image
          source={ImgSchedulePhone}
          style={{ width: sw(PHONE_W), height: sw(PHONE_H) }}
          resizeMode="cover"
        />
      </View>

      {/* 고정 흰 원(슬롯) — 스크롤 줄 뒤에 깔아 원·그림자 고정 → 아이콘만 디졸브로 바뀜 */}
      {LIST_SLOT_CENTERS.map((cx) => (
        <View
          key={cx}
          className="absolute rounded-full bg-background"
          style={{
            left: sw(cx - LIST_CHIP_DISPLAY / 2),
            top: sw(LIST_EDGE_TOP),
            width: sw(LIST_CHIP_DISPLAY),
            height: sw(LIST_CHIP_DISPLAY),
            ...shadows.card,
          }}
        />
      ))}

      {/* 아이콘 리스트(PNG, 그림자 포함) — 화면 전체 폭으로 클립(좌우 패딩 0), 한 칸씩 디졸브로 우→좌. 2장 seamless 루프 */}
      <View
        className="absolute left-0 overflow-hidden"
        style={{ top: sw(LIST_TOP), width: '100%', height: sw(LIST_H) }}
      >
        <Animated.View
          className="flex-row"
          style={{
            marginLeft: sw(LIST_OFFSET_X),
            opacity: listOpacityRef.current,
            transform: [{ translateX: listTxRef.current }],
          }}
        >
          <Image source={ImgScheduleList} style={{ width: sw(LIST_W), height: sw(LIST_H) }} resizeMode="contain" />
          {/* 둘째 장: period 정렬 위해 여백만큼 겹침 → 이음새 간격 균일 */}
          <Image
            source={ImgScheduleList}
            style={{ width: sw(LIST_W), height: sw(LIST_H), marginLeft: sw(LIST_COPY2_OFFSET) }}
            resizeMode="contain"
          />
        </Animated.View>
      </View>

      {/* 양옆 반원 — 스크롤 줄 "위"에 흰 원 덮어 항상 순백(아이콘 가림) */}
      {LIST_EDGE_CENTERS.map((cx) => (
        <View
          key={`edge-${cx}`}
          className="absolute rounded-full bg-background"
          style={{
            left: sw(cx - LIST_CHIP_DISPLAY / 2),
            top: sw(LIST_EDGE_TOP),
            width: sw(LIST_CHIP_DISPLAY),
            height: sw(LIST_CHIP_DISPLAY),
            ...shadows.card,
          }}
        />
      ))}

      {/* 초록 pill — 가운데 정렬에서 높이 고정·가로만(20→272) 커짐 (rounded-full 캡 유지) */}
      <View className="absolute left-0 right-0 items-center" style={{ top: sw(PILL_TOP) }}>
        <Animated.View
          className="rounded-full bg-primary"
          style={{ height: sw(PILL_H), width: pillWidth }}
        />
      </View>

      {/* 아바타 + 문구 — pill 이 다 커진 뒤 별도 오버레이로 페이드인 */}
      <Animated.View
        className="absolute left-0 right-0 items-center"
        style={{ top: sw(PILL_TOP), opacity: contentProgressRef.current }}
      >
        <View
          className="flex-row items-center"
          style={{ width: sw(PILL_END_W), height: sw(PILL_H), paddingLeft: sw(AVATAR_INSET_LEFT) }}
        >
          {/* 아바타+문구 통합 이미지를 pill 위에 덮음  */}
          <Image
            source={ImgScheduleAvatar}
            style={{ width: sw(CONTENT_W), height: sw(CONTENT_H) }}
            resizeMode="contain"
          />
        </View>
      </Animated.View>
    </View>
  )
}

ScheduleOnboardingVisual.displayName = 'ScheduleOnboardingVisual'
