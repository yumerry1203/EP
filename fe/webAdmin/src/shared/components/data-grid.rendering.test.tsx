/**
 * DataGrid 셀 렌더링 회귀 테스트
 *
 * `renderGridCell` 공유 헬퍼(비가상/가상 행 공통)의 출력 계약을 고정한다.
 *  1. 일반 값 · readFormat(number/date/tel/공통코드) · 커스텀 cell 렌더
 *  2. ellipsis title 속성
 *  3. bordered 시 비-첫 셀 border-l
 *  4. 가상 스크롤(virtualized) 경로도 동일 셀 내용 렌더
 */
import { render, screen } from '@testing-library/react'
import { useMemo } from 'react'

import { DataGrid, type DataGridColumn } from './data-grid'

jest.mock('@repo/common-code', () => ({
  useCommonCodeStore: (selector: (state: { data: Record<string, unknown> }) => unknown) => {
    const state = {
      data: { GENDER: [{ codeId: 'M', codeName: '남성' }, { codeId: 'F', codeName: '여성' }] },
    }
    if (typeof selector === 'function') return selector(state)
    return state
  },
}))

jest.mock('@repo/design-token/tokens', () => ({
  colors: {},
  shadow: { pinLeft: { web: '' }, pinRight: { web: '' } },
}))

// count(컴포넌트가 virtualized && !isEmpty 일 때만 rows.length, 아니면 0)에 맞춰 가상 아이템 생성.
// 단일 mock 으로 비가상(count=0)·가상(count=rows.length) 경로를 모두 자연스럽게 커버.
jest.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getVirtualItems: () =>
      Array.from({ length: count }, (_, index) => ({
        index,
        start: index * 53,
        end: (index + 1) * 53,
        size: 53,
        key: index,
      })),
    getTotalSize: () => count * 53,
    measureElement: jest.fn(),
  }),
}))

interface TestRow {
  id: string
  name: string
  cnt: number
  gender: string
  phone: string
  longText: string
  note?: string
}

const TEST_DATA: TestRow[] = [
  {
    id: '1',
    name: 'A',
    cnt: 1234,
    gender: 'M',
    phone: '01012345678',
    longText: '아주아주 긴 텍스트입니다',
    note: '',
  },
]

const COLUMNS: DataGridColumn<TestRow>[] = [
  { field: 'name', title: '이름' },
  { field: 'note', title: '메모', ellipsis: true },
  { field: 'cnt', title: '수', readFormat: 'number' },
  { field: 'gender', title: '성별', readFormat: 'GENDER' },
  { field: 'phone', title: '연락처', readFormat: 'tel' },
  { field: 'longText', title: '비고', ellipsis: true },
  {
    field: 'custom',
    title: '커스텀',
    cell: ({ dataItem }) => <span>C:{dataItem.name}</span>,
  },
]

const Grid = ({
  bordered,
  virtualized,
}: {
  bordered?: boolean
  virtualized?: boolean
}) => {
  const columns = useMemo(() => COLUMNS, [])
  return (
    <DataGrid<TestRow>
      data={TEST_DATA}
      columns={columns}
      dataItemKey="id"
      pageable={false}
      bordered={bordered}
      virtualized={virtualized}
    />
  )
}

describe('DataGrid 셀 렌더링 (비가상)', () => {
  it('일반 값·readFormat·커스텀 cell 을 올바르게 렌더한다', () => {
    render(<Grid />)
    expect(screen.getByText('A')).toBeInTheDocument()
    expect(screen.getByText('1,234')).toBeInTheDocument() // number
    expect(screen.getByText('남성')).toBeInTheDocument() // GENDER 공통코드
    expect(screen.getByText('010-1234-5678')).toBeInTheDocument() // tel
    expect(screen.getByText('C:A')).toBeInTheDocument() // 커스텀 cell
  })

  it('plain 값 빈 셀은 ellipsis 여부와 무관하게 "-" 를 표시한다', () => {
    render(<Grid />)
    const row = screen.getByText('A').closest('tr')
    expect(row).not.toBeNull()
    const noteCell = row!.querySelectorAll('td')[1]
    expect(noteCell).toHaveTextContent('-')
    expect(noteCell?.querySelector('span')).not.toHaveAttribute('title')
  })

  it('ellipsis 컬럼은 title 속성으로 전체 텍스트를 노출한다', () => {
    render(<Grid />)
    const cell = screen.getByText('아주아주 긴 텍스트입니다')
    expect(cell).toHaveAttribute('title', '아주아주 긴 텍스트입니다')
  })

  it('비-ellipsis 텍스트 셀은 title 툴팁을 갖지 않는다 (잘리지 않아 전체가 보임)', () => {
    render(<Grid />)
    expect(screen.getByText('A')).not.toHaveAttribute('title') // 일반 값
    expect(screen.getByText('1,234')).not.toHaveAttribute('title') // number
    expect(screen.getByText('남성')).not.toHaveAttribute('title') // 공통코드
    expect(screen.getByText('010-1234-5678')).not.toHaveAttribute('title') // tel
  })

  it('bordered 시 비-첫 셀에 border-l 가 적용된다', () => {
    render(<Grid bordered />)
    const genderTd = screen.getByText('남성').closest('td')
    expect(genderTd?.className).toContain('border-l')
  })
})

describe('DataGrid 셀 렌더링 (가상 스크롤)', () => {
  it('virtualized 경로도 동일한 셀 내용을 렌더한다', () => {
    render(<Grid virtualized />)
    expect(screen.getByText('A')).toBeInTheDocument()
    expect(screen.getByText('1,234')).toBeInTheDocument()
    expect(screen.getByText('남성')).toBeInTheDocument()
    expect(screen.getByText('010-1234-5678')).toBeInTheDocument()
    expect(screen.getByText('C:A')).toBeInTheDocument()
  })
})
