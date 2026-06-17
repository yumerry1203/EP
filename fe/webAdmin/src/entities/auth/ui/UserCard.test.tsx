/**
 * UserCard (읽기 전용) 테스트
 */
import type { UserContextUser } from '@repo/api/auth'
import { render, screen } from '@testing-library/react'

import { UserCard } from './UserCard'

jest.mock('@repo/common-code', () => ({
  useCodeList: (codeType: string) => {
    if (codeType === 'ROLE') {
      return {
        data: [],
        list: [],
        map: { O: '총관리자', R: '대표관리자', A: '관리자', U: '일반', P: '운영파트너' },
        isLoading: false,
      }
    }
    return { data: [], list: [], map: {}, isLoading: false }
  },
}))

const mockUser: UserContextUser = {
  userNo: 1,
  userClientNo: 1,
  userCode: 'USER_001',
  email: 'hong@test.com',
  userName: '홍길동',
  userRole: 'A',
  mobileNo: '010-1234-5678',
}

describe('UserCard', () => {
  it('사용자 이름·이메일·역할을 표시한다', () => {
    render(<UserCard user={mockUser} />)
    expect(screen.getByText('홍길동')).toBeInTheDocument()
    expect(screen.getByText('hong@test.com')).toBeInTheDocument()
    expect(screen.getByText('관리자')).toBeInTheDocument()
  })

  it('전화번호가 있으면 표시한다', () => {
    render(<UserCard user={mockUser} />)
    expect(screen.getByText('010-1234-5678')).toBeInTheDocument()
  })

  it('전화번호가 없으면 전화번호 섹션이 없다', () => {
    const userWithoutPhone = { ...mockUser, mobileNo: undefined }
    render(<UserCard user={userWithoutPhone} />)
    expect(screen.queryByText('010-1234-5678')).not.toBeInTheDocument()
  })
})
