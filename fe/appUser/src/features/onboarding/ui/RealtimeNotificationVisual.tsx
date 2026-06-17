import ImgNotiInvite from '@assets/images/onboarding/onboarding-notification-invite-1.png'
import ImgNotiPhone from '@assets/images/onboarding/onboarding-notification-phone.png'
import ImgNotiCard1 from '@assets/images/onboarding/onboarding-notification-small-icon.png'
import ImgNotiCard2 from '@assets/images/onboarding/onboarding-notification-small-icon-2.png'
import ImgNotiCard3 from '@assets/images/onboarding/onboarding-notification-small-icon-3.png'
import { useEffect, useRef } from 'react'
import { Animated, Image, View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'

interface RealtimeNotificationVisualProps {
  /** 현재 보이는 슬라이드인지 — true 진입 시 시퀀스 재생, 이탈 시 초기화 */
  isActive: boolean
  imageAlt: string
}

// Figma Con(300×360) 기준. 폰(bigphone)은 Con 전폭(여백 포함). 카드는 각 PNG가 Figma 노드 + 그림자 여백(~12px) 포함.
const CON_W = 300
const CON_H = 365

// 큰 카드(행사 초대) — 맨 위 고정(헤드라인). 100ms 후 등장.
const BIG_LEFT = -12
const BIG_TOP = -12
const BIG_W = 324
const BIG_H = 128
const BIG_DELAY_MS = 100
const BIG_ENTER_TY = -36
const BIG_SPRING = { mass: 1, stiffness: 100, damping: 15 } as const

// 작은 카드 — 항상 맨 위 슬롯(SLOT_Y0)에 등장하고, 먼저 나온 카드가 SLOT_GAP 만큼 아래로 밀려 내려간다.
// 배열은 "등장 순서". 먼저 나온 게 최종 맨 아래, 마지막에 나온 게 최종 맨 위(Figma 최종 배치에서 역산).
const SLOT_Y0 = 59
const SLOT_GAP = 84
const SMALL_LEFT = 42
const SMALL_W = 216
const SMALL_H = 100
// 등장 시작 위치(맨 위 슬롯 기준 위쪽 오프셋). 더 음수면 더 위에서 내려온다.
const SMALL_ENTER_TY = -28
const SMALL_SPRING = { mass: 1, stiffness: 177.8, damping: 20 } as const
const SMALL_CARDS = [
  { key: 'schedule', img: ImgNotiCard3 }, // 1번째 등장 → 최종 맨 아래
  { key: 'uniform', img: ImgNotiCard2 }, // 2번째 등장 → 최종 가운데
  { key: 'participation', img: ImgNotiCard1 }, // 3번째 등장 → 최종 맨 위
] as const
const SMALL_COUNT = SMALL_CARDS.length
// step: 0 → 1(1번째 등장) → 2(2번째) → 3(3번째). 등장마다 기존 카드가 한 칸씩 밀려난다.
// 행사초대(큰 카드)가 뜬 뒤 약 1초 후 작은 카드 등장 시작
const STEP_FIRST_DELAY_MS = 1100
const STEP_GAP_DELAY_MS = 500
const CARD_START_SCALE = 0.96

/**
 * 온보딩 4번(realtime-noti) 슬라이드 비주얼.
 * 휴대폰·큰 카드(행사 초대)는 위에 고정. 작은 알림 카드 3개가 같은 맨 위 슬롯에 차례로 등장하며,
 * 새 카드가 들어올 때마다 먼저 나온 카드들이 한 칸씩 아래로 밀려 내려간다(push-down 스택).
 * 카드 문구는 시각용(실제 알림 데이터 아님).
 */
export const RealtimeNotificationVisual = ({ isActive, imageAlt }: RealtimeNotificationVisualProps) => {
  const { sw } = useDesignScale()
  const bigRef = useRef(new Animated.Value(0))
  // 등장 개수 진행값 0 → SMALL_COUNT. 각 카드의 opacity·slot 이동을 interpolate 로 파생.
  const stepRef = useRef(new Animated.Value(0))

  useEffect(() => {
    const big = bigRef.current
    const step = stepRef.current

    if (!isActive) {
      big.setValue(0)
      step.setValue(0)
      return
    }

    const steps = SMALL_CARDS.map((_, i) =>
      Animated.spring(step, {
        toValue: i + 1,
        delay: i === 0 ? STEP_FIRST_DELAY_MS : STEP_GAP_DELAY_MS,
        useNativeDriver: true,
        ...SMALL_SPRING,
      }),
    )
    const animation = Animated.parallel([
      Animated.spring(big, { toValue: 1, delay: BIG_DELAY_MS, useNativeDriver: true, ...BIG_SPRING }),
      Animated.sequence(steps),
    ])
    animation.start()

    return () => {
      animation.stop()
    }
  }, [isActive])

  const big = bigRef.current
  const step = stepRef.current
  const bigTranslateY = big.interpolate({ inputRange: [0, 1], outputRange: [sw(BIG_ENTER_TY), 0], extrapolate: 'clamp' })
  const bigScale = big.interpolate({ inputRange: [0, 1], outputRange: [CARD_START_SCALE, 1], extrapolate: 'clamp' })

  return (
    <View
      style={{ width: sw(CON_W), height: sw(CON_H) }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={imageAlt}
    >
      <Image
        source={ImgNotiPhone}
        style={{ position: 'absolute', left: 0, top: 0, width: sw(CON_W), height: sw(CON_H) }}
        resizeMode="contain"
      />

      {/* 작은 카드 — 등장 순서대로 렌더(나중에 나온 카드가 위에 그려짐). slot 이동으로 아래로 밀림 */}
      {SMALL_CARDS.map((card, i) => {
        // 최종 slot(0=맨 위) = 나보다 나중에 등장하는 카드 수. translateY 는 그만큼 아래로 이동.
        const finalSlot = SMALL_COUNT - 1 - i
        const opacity = step.interpolate({ inputRange: [i + 0.4, i + 1], outputRange: [0, 1], extrapolate: 'clamp' })
        const scale = step.interpolate({
          inputRange: [i + 0.4, i + 1],
          outputRange: [CARD_START_SCALE, 1],
          extrapolate: 'clamp',
        })
        // 등장 시 위(SMALL_ENTER_TY)에서 슬롯0(0)으로 드롭 → 이후 step 진행마다 한 칸씩 아래로 밀림.
        const translateY =
          finalSlot === 0
            ? step.interpolate({
                inputRange: [i + 0.4, i + 1],
                outputRange: [sw(SMALL_ENTER_TY), 0],
                extrapolate: 'clamp',
              })
            : step.interpolate({
                inputRange: [i + 0.4, i + 1, SMALL_COUNT],
                outputRange: [sw(SMALL_ENTER_TY), 0, sw(finalSlot * SLOT_GAP)],
                extrapolate: 'clamp',
              })
        return (
          <Animated.Image
            key={card.key}
            source={card.img}
            resizeMode="contain"
            style={{
              position: 'absolute',
              left: sw(SMALL_LEFT),
              top: sw(SLOT_Y0),
              width: sw(SMALL_W),
              height: sw(SMALL_H),
              opacity,
              transform: [{ translateY }, { scale }],
            }}
          />
        )
      })}

      {/* 행사 초대 — 큰 카드, 맨 위 고정·맨 앞 */}
      <Animated.Image
        source={ImgNotiInvite}
        resizeMode="contain"
        style={{
          position: 'absolute',
          left: sw(BIG_LEFT),
          top: sw(BIG_TOP),
          width: sw(BIG_W),
          height: sw(BIG_H),
          opacity: big,
          transform: [{ translateY: bigTranslateY }, { scale: bigScale }],
        }}
      />
    </View>
  )
}

RealtimeNotificationVisual.displayName = 'RealtimeNotificationVisual'
