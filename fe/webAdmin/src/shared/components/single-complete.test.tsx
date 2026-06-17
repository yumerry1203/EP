/**
 * SingleComplete 테스트
 * - 렌더링, 정적 items 필터링, onSelectItem 호출, 상태별 props
 */
import { fireEvent,render, screen } from '@testing-library/react'

import { SingleComplete } from './single-complete'
const ITEMS = ['홍길동', '홍길순', '김철수', '김영희']

describe('SingleComplete', () => {
  it('렌더 시 placeholder 표시', () => {
    render(<SingleComplete items={ITEMS} placeholder="이름 검색" />)
    expect(screen.getByPlaceholderText('이름 검색')).toBeInTheDocument()
  })

  it('포커스 시 드롭다운 열리고 items 표시', async () => {
    render(<SingleComplete items={ITEMS} placeholder="검색" />)
    const input = screen.getByPlaceholderText('검색')
    fireEvent.focus(input)
    expect(screen.getByText('홍길동')).toBeInTheDocument()
    expect(screen.getByText('김철수')).toBeInTheDocument()
  })

  it('입력 시 로컬 필터링', async () => {
    render(<SingleComplete items={ITEMS} placeholder="검색" />)
    const input = screen.getByPlaceholderText('검색')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '홍' } })
    expect(screen.getByText('홍길동')).toBeInTheDocument()
    expect(screen.getByText('홍길순')).toBeInTheDocument()
    expect(screen.queryByText('김철수')).not.toBeInTheDocument()
  })

  it('옵션 선택 시 onSelectItem 호출', async () => {
    const onSelectItem = jest.fn()
    render(<SingleComplete items={ITEMS} placeholder="검색" onSelectItem={onSelectItem} />)
    const input = screen.getByPlaceholderText('검색')
    fireEvent.focus(input)
    fireEvent.click(screen.getByText('김철수'))
    expect(onSelectItem).toHaveBeenCalledWith('김철수')
  })

  it('disabled 시 비활성화', () => {
    render(<SingleComplete items={ITEMS} placeholder="검색" disabled />)
    const input = screen.getByPlaceholderText('검색')
    expect(input).toBeDisabled()
  })

  it('빈 items 시 검색 결과 없음 표시', () => {
    render(<SingleComplete items={[]} placeholder="검색" />)
    const input = screen.getByPlaceholderText('검색')
    fireEvent.focus(input)
    expect(screen.getByText('검색 결과가 없습니다.')).toBeInTheDocument()
  })

  it('category 없는 객체 item은 라벨만 표시', () => {
    render(
      <SingleComplete
        items={[{ item: '홍길동', value: '1' }]}
        placeholder="검색"
      />
    )
    const input = screen.getByPlaceholderText('검색')
    fireEvent.focus(input)
    expect(screen.getByText('홍길동')).toBeInTheDocument()
    expect(screen.queryByText('행사코드')).not.toBeInTheDocument()
  })

  it('showListOnFocus=false이면 입력 전 목록을 표시하지 않음', () => {
    render(
      <SingleComplete items={ITEMS} placeholder="검색" showListOnFocus={false} />
    )
    const input = screen.getByPlaceholderText('검색')
    fireEvent.focus(input)
    expect(screen.queryByText('홍길동')).not.toBeInTheDocument()
    fireEvent.change(input, { target: { value: '홍' } })
    expect(screen.getByText('홍길동')).toBeInTheDocument()
  })
})
