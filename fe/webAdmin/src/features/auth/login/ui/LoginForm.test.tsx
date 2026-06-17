/**
 * LoginForm 테스트
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import type { ReactNode } from 'react'

import { LoginForm } from './LoginForm'

jest.mock('@tanstack/react-router', () => ({
  useNavigate: () => jest.fn(),
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

jest.mock('../useLogin', () => ({
  useLogin: () => ({
    handleLogin: jest.fn().mockResolvedValue(undefined),
    mutateAsync: jest.fn().mockResolvedValue(undefined),
    mutate: jest.fn(),
    isPending: false,
  }),
}))

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({ alert: { error: jest.fn() } }),
}))

jest.mock('@/shared/lib/auth/storage', () => ({
  ...jest.requireActual('@/shared/lib/auth/storage'),
  getSavedEmail: jest.fn(() => ''),
  setSavedEmail: jest.fn(),
}))

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('LoginForm', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('접근성(a11y) 위반 없음', async () => {
    const { container } = render(<LoginForm />, { wrapper: createWrapper() })
    const results = await axe(container)
    expect(results.violations).toHaveLength(0)
  })

  it('이메일·비밀번호 입력 필드가 있다', () => {
    render(<LoginForm />, { wrapper: createWrapper() })
    expect(screen.getByLabelText(/이메일/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/비밀번호/i)).toBeInTheDocument()
  })

  it('아이디 기억하기 체크박스가 있다', () => {
    render(<LoginForm />, { wrapper: createWrapper() })
    expect(screen.getByLabelText(/아이디 기억하기/i)).toBeInTheDocument()
  })

  it('로그인 버튼이 있다', () => {
    render(<LoginForm />, { wrapper: createWrapper() })
    expect(screen.getByRole('button', { name: /로그인/i })).toBeInTheDocument()
  })

  it('비밀번호 찾기·아이디 찾기 링크가 있다', () => {
    render(<LoginForm />, { wrapper: createWrapper() })
    expect(screen.getByRole('link', { name: /비밀번호 찾기/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /아이디 찾기/i })).toBeInTheDocument()
  })

  it('회원가입하기 링크가 있다', () => {
    render(<LoginForm />, { wrapper: createWrapper() })
    expect(screen.getByRole('link', { name: /회원가입하기/i })).toBeInTheDocument()
  })
})
