/**
 * DataGrid 행 키보드 접근성 테스트
 *
 * 검증 범위:
 *  1. onRowClick 제공 시 <tr>에 tabIndex=0 부여
 *  2. onRowClick 없으면 tabIndex 없음
 *  3. Enter 키 → onRowClick 호출
 *  4. Space 키 → onRowClick 호출
 *  5. 클릭 → onRowClick 유지
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { useMemo } from 'react'

import { DataGrid, type DataGridColumn } from './data-grid'

jest.mock('@repo/common-code', () => ({
  useCommonCodeStore: (selector: (state: { data: Record<string, unknown> }) => unknown) => {
    if (typeof selector === 'function') return selector({ data: {} })
    return { data: {} }
  },
}))

jest.mock('@repo/design-token/tokens', () => ({
  colors: {},
  shadow: { pinLeft: { web: '' }, pinRight: { web: '' } },
}))

jest.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: () => ({
    getVirtualItems: () => [],
    getTotalSize: () => 0,
    measureElement: jest.fn(),
  }),
}))

interface TestRow {
  id: string
  name: string
}

const TEST_DATA: TestRow[] = [
  { id: '1', name: '행사 A' },
  { id: '2', name: '행사 B' },
]

const TestGrid = ({
  onRowClick,
}: {
  onRowClick?: (event: { dataItem: TestRow }) => void
}) => {
  const columns = useMemo<DataGridColumn<TestRow>[]>(
    () => [{ field: 'name', title: '행사명' }],
    [],
  )
  return (
    <DataGrid<TestRow>
      data={TEST_DATA}
      columns={columns}
      dataItemKey="id"
      onRowClick={onRowClick as Parameters<typeof DataGrid<TestRow>>[0]['onRowClick']}
    />
  )
}

const getDataRows = () =>
  screen.getAllByRole('row').filter((r) => r.hasAttribute('tabindex'))

describe('DataGrid 행 키보드 접근성', () => {
  it('onRowClick 제공 시 데이터 행에 tabIndex=0', () => {
    render(<TestGrid onRowClick={jest.fn()} />)
    const rows = getDataRows()
    expect(rows.length).toBeGreaterThan(0)
    rows.forEach((row) => expect(row).toHaveAttribute('tabindex', '0'))
  })

  it('onRowClick 없으면 데이터 행에 tabIndex 없음', () => {
    render(<TestGrid />)
    expect(getDataRows()).toHaveLength(0)
  })

  it('Enter 키 → onRowClick 첫 번째 행 데이터로 호출', () => {
    const onRowClick = jest.fn()
    render(<TestGrid onRowClick={onRowClick} />)

    fireEvent.keyDown(getDataRows()[0], { key: 'Enter' })

    expect(onRowClick).toHaveBeenCalledTimes(1)
    expect(onRowClick).toHaveBeenCalledWith(
      expect.objectContaining({ dataItem: expect.objectContaining({ id: '1', name: '행사 A' }) }),
    )
  })

  it('Space 키 → onRowClick 호출', () => {
    const onRowClick = jest.fn()
    render(<TestGrid onRowClick={onRowClick} />)

    fireEvent.keyDown(getDataRows()[0], { key: ' ' })

    expect(onRowClick).toHaveBeenCalledTimes(1)
  })

  it('클릭 → onRowClick 호출 유지', () => {
    const onRowClick = jest.fn()
    render(<TestGrid onRowClick={onRowClick} />)

    fireEvent.click(getDataRows()[1])

    expect(onRowClick).toHaveBeenCalledWith(
      expect.objectContaining({ dataItem: expect.objectContaining({ id: '2' }) }),
    )
  })
})
