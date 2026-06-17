export interface OnboardingSlide {
  id: string
  title: string
  highlightText: string
  description: string
  imageAlt: string
}

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    id: 'invite',
    title: '행사 초대를',
    highlightText: '간편하게',
    description: '초대받은 행사를 쉽고 간편하게\n참가 여부를 선택하세요.',
    imageAlt: '행사 초대 확인 안내',
  },
  {
    id: 'my-schedule',
    title: '내 일정만',
    highlightText: '모아서',
    description: '내가 참가하는 일정만 모아서\n한 눈에 관리할 수 있어요.',
    imageAlt: '행사 일정 확인 안내',
  },
  {
    id: 'navigation',
    title: '길 찾기도',
    highlightText: '편하게',
    description: '행사 장소와 이동 코스를\n지도로 편하게 살펴보세요.',
    imageAlt: '지도 길찾기 안내',
  },
  {
    id: 'realtime-noti',
    title: '변경 사항은',
    highlightText: '실시간으로',
    description: '일정 변경이나 주요 안내사항은\n알림으로 바로 알려드려요',
    imageAlt: '실시간 알림 안내',
  },
]
