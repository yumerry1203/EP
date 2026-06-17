/**
 * SignUpForm 테스트
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'

import { SignUpForm } from './SignUpForm'

jest.mock('@tanstack/react-router', () => ({
  useNavigate: () => jest.fn(),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

jest.mock('../useSignupSubmit', () => ({
  useSignupSubmit: () => ({
    submit: jest.fn().mockResolvedValue(undefined),
    isPending: false,
  }),
}))

jest.mock('../../signupStore', () => ({
  useSignupStore: (selector?: (state: unknown) => unknown) => {
    const state = {
      businessInfo: null,
      inviteInfo: null,
      inviteClientNameEnglish: null,
      signupVariant: null,
      setBusinessInfo: jest.fn(),
      setInviteInfo: jest.fn(),
      setInviteClientNameEnglish: jest.fn(),
      setSignupVariant: jest.fn(),
      reset: jest.fn(),
    }
    return selector ? selector(state) : state
  },
}))

jest.mock('@/entities/auth/useMobileAuthFieldProps', () => ({
  useMobileAuthFieldProps: () => ({
    status: 'idle',
    resendTimer: 0,
    authCodeTimer: 0,
    authCodeSent: false,
    mobileVerified: false,
    isSending: false,
    isVerifying: false,
    onSendCode: jest.fn(),
    onVerify: jest.fn(),
    phone: { value: '', onChange: jest.fn(), error: false, id: 'mobile-auth-phone' },
    authCode: { value: '', onChange: jest.fn(), error: false, id: 'mobile-auth-code' },
    sendError: null,
    verifyError: null,
  }),
}))

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({ alert: { error: jest.fn() } }),
}))

jest.mock('@/shared/hooks/useMobileAuthFlow', () => ({
  useMobileAuthFlow: () => ({
    authKey: null,
    mobileVerified: false,
    authCodeSent: false,
    handleSendAuthCode: jest.fn(),
    handleVerifyAuthCode: jest.fn(),
    reset: jest.fn(),
    resendTimer: 0,
    authCodeTimer: 0,
    canResend: true,
    status: 'idle' as const,
    isSending: false,
    isVerifying: false,
  }),
}))

// 약관 전문 오버레이는 `?raw` HTML import 를 포함 — Jest 에서 로드 불가하므로 모킹(서버 content 폴백 경로 검증)
jest.mock('@/entities/terms/termsContentOverride', () => ({
  getTermsContentOverrideHtml: () => undefined,
}))

const mockUseGetSignupTermsList = jest.fn()
jest.mock('@/entities/terms/useGetSignupTermsList', () => ({
  useGetSignupTermsList: (...args: unknown[]) => mockUseGetSignupTermsList(...args),
}))

/** 실제 훅은 `useCodeList`/`useGuestCodeList`(Zustand/정적) — 테스트는 Provider 없이도 렌더되도록 고정 옵션만 반환 */
jest.mock('@/shared/hooks/useGenderOptions', () => ({
  useGenderOptions: () => ({
    options: [
      {
        value: 'M',
        label: '남성',
        iconUrl: '/images/common/icon_male.svg',
        iconActiveUrl: '/images/common/icon_male_color.svg',
        iconClassName: 'w-32 h-32',
      },
      {
        value: 'F',
        label: '여성',
        iconUrl: '/images/common/icon_female.svg',
        iconActiveUrl: '/images/common/icon_female_color.svg',
        iconClassName: 'w-32 h-32',
      },
    ],
    isLoading: false,
  }),
  useGuestGenderOptions: () => ({
    options: [
      {
        value: 'M',
        label: '남성',
        iconUrl: '/images/common/icon_male.svg',
        iconActiveUrl: '/images/common/icon_male_color.svg',
        iconClassName: 'w-32 h-32',
      },
      {
        value: 'F',
        label: '여성',
        iconUrl: '/images/common/icon_female.svg',
        iconActiveUrl: '/images/common/icon_female_color.svg',
        iconClassName: 'w-32 h-32',
      },
    ],
    isLoading: false,
  }),
}))

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const defaultTermsList = [
  {
    termsNo: 1,
    termsCode: 'TERMS_SERVICE',
    termsName: '이용약관',
    termsTitle: '[필수] 이용약관',
    version: '1.0',
    requiredYn: 'Y' as const,
    contentYn: 'N' as const,
  },
  {
    termsNo: 2,
    termsCode: 'TERMS_PRIVACY',
    termsName: '개인정보처리방침',
    termsTitle: '[필수] 개인정보처리방침',
    version: '1.0',
    requiredYn: 'Y' as const,
    contentYn: 'N' as const,
  },
]

describe('SignUpForm', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseGetSignupTermsList.mockReturnValue({
      data: { screenCode: 'SIGNUP', termsList: defaultTermsList },
      isLoading: false,
    })
  })

  it('이름·이메일·비밀번호 입력 필드가 있다', () => {
    render(<SignUpForm />, { wrapper: createWrapper() })
    expect(screen.getByLabelText(/이름/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/이메일/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/영문,숫자,특수문자/i)).toBeInTheDocument()
  })

  it('휴대전화 인증 영역이 있다', () => {
    render(<SignUpForm />, { wrapper: createWrapper() })
    expect(screen.getByRole('button', { name: /인증번호 전송/i })).toBeInTheDocument()
  })

  it('회원가입 버튼이 있다', () => {
    render(<SignUpForm />, { wrapper: createWrapper() })
    expect(screen.getByRole('button', { name: /회원가입/i })).toBeInTheDocument()
  })

  it('필수 입력값이 비어 있으면 필수 약관만 동의해도 회원가입 버튼이 비활성이다', () => {
    render(<SignUpForm />, { wrapper: createWrapper() })

    act(() => {
      fireEvent.click(screen.getByRole('checkbox', { name: /전체 동의/i }))
    })

    expect(screen.getByRole('button', { name: /회원가입/i })).toBeDisabled()
  })

  it('약관 항목 제목이 렌더링된다', () => {
    render(<SignUpForm />, { wrapper: createWrapper() })
    expect(screen.getByText('[필수] 이용약관')).toBeInTheDocument()
    expect(screen.getByText('[필수] 개인정보처리방침')).toBeInTheDocument()
  })

  it('contentYn이 Y인 약관은 전문보기 클릭 시 HTML 전문 블록이 팝업에 렌더링된다', () => {
    const rawContent = '<ul><li>마케팅 정보 수신에 동의합니다.</li></ul>'
    mockUseGetSignupTermsList.mockReturnValue({
      data: {
        screenCode: 'SIGNUP',
        termsList: [
          {
            termsNo: 3,
            termsCode: 'TERMS_OPTIONAL',
            termsName: '마케팅 수신 동의',
            termsTitle: '[선택] 마케팅 수신 동의',
            version: '1.0',
            requiredYn: 'N' as const,
            contentYn: 'Y' as const,
            content: rawContent,
          },
        ],
      },
      isLoading: false,
    })
    render(<SignUpForm />, { wrapper: createWrapper() })
    expect(screen.getByText('[선택] 마케팅 수신 동의')).toBeInTheDocument()
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /전문보기/i }))
    })
    expect(document.querySelector('.terms-content')).toBeInTheDocument()
    expect(screen.getByText('마케팅 정보 수신에 동의합니다.')).toBeInTheDocument()
  })
})
