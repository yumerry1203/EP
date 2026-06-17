import { useNavigate } from '@tanstack/react-router'

import type { SignupVariant } from '@/entities/auth/types'

import { useSignupStore } from '../../signupStore'

interface ChoiceItem {
  id: number
  variant: SignupVariant
  to: '/auth/business-info' | '/auth/invite-email'
  img: string
  title: string
  description: string
}

const CHOICES: ChoiceItem[] = [
  {
    id: 1,
    variant: 'service',
    to: '/auth/business-info',
    img: 'write',
    title: '서비스 신청하기',
    description: '모꼬지를 처음 시작하시나요?',
  },
  {
    id: 2,
    variant: 'invite',
    to: '/auth/invite-email',
    img: 'invite',
    title: '초대 수락하기',
    description: '모꼬지 가입 초대를 받으셨나요?',
  },
]

/**
 * 회원가입 유형 선택 컴포넌트
 * - 직전과 다른 버튼을 누르면 signupStore 초기화 (서비스 신청 / 초대 수락 플로우 분리)
 * - 동일 버튼을 다시 누르면 이전 입력값(businessInfo / inviteEmail) 유지
 * - 진입 시점에 signupVariant 즉시 기록 (폼 페이지에서는 별도 세팅하지 않음)
 */
export const SignUpChoice = () => {
  const navigate = useNavigate()
  const prevVariant = useSignupStore((s) => s.signupVariant)
  const setSignupVariant = useSignupStore((s) => s.setSignupVariant)
  const reset = useSignupStore((s) => s.reset)

  const handleChoice = (item: ChoiceItem) => {
    if (prevVariant !== item.variant) {
      reset()
    }
    setSignupVariant(item.variant)
    navigate({ to: item.to })
  }

  return (
    <div className="w-full flex flex-col items-center justify-center gap-[60px]">
      <h1 className="text-title-1 text-center">
        <span className="text-primary-gradient">환영합니다!</span>
        <br />원하시는 가입 방법을 선택해 주세요.
      </h1>
      <div className="w-full max-w-[632px] grid grid-cols-2 gap-4">
        {CHOICES.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-input rounded-xl hover:border-primary-gradient hover:-translate-y-4
            cursor-pointer transform transition-transform duration-300 ease-out"
          >
            <button
              type="button"
              onClick={() => handleChoice(item)}
              className="w-full h-full flex flex-col items-center hover:bg-primary-10 hover:py-[55px] hover:px-[47px] py-[55px] px-12 rounded-xl"
            >
              <h3 className="text-title-6">{item.title}</h3>
              <p className="text-body-5 text-gray-3 mt-2">{item.description}</p>
              <img
                src={`/images/common/icon_${item.img}.svg`}
                className="mt-10"
                alt={item.img}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
SignUpChoice.displayName = 'SignUpChoice'
