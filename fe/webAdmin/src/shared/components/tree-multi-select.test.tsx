/**
 * TreeMultiSelect — Popover 트리거·패널 열림/닫힘·선택·스크롤
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

import { TreeMultiSelect } from './tree-multi-select'
interface TestTreeItem {
  id: string
  name: string
  children?: TestTreeItem[]
}

/** 리프만 두면 role=tree가 루트 하나라 getByRole('tree')로 검증 가능 */
const FLAT_TREE: TestTreeItem[] = [
  { id: 'a', name: '경영지원팀' },
  { id: 'b', name: '영업1팀' },
]

const NESTED_TREE: TestTreeItem[] = [
  {
    id: 'root-1',
    name: '본부',
    children: [
      { id: 'leaf-1', name: '팀 A' },
      { id: 'leaf-2', name: '팀 B' },
    ],
  },
]

/** 스크롤 테스트용 — 많은 항목 */
const LARGE_TREE: TestTreeItem[] = Array.from({ length: 20 }, (_, i) => ({
  id: `item-${i}`,
  name: `팀 ${i + 1}`,
}))

describe('TreeMultiSelect', () => {
  it('초기에 placeholder 표시', () => {
    render(
      <TreeMultiSelect data={FLAT_TREE} placeholder="조직 전체" value={[]} />
    )
    expect(screen.getByRole('combobox')).toHaveTextContent('조직 전체')
  })

  it('트리거 클릭 시 패널이 열리고 트리 항목이 보임', async () => {
    render(
      <TreeMultiSelect data={FLAT_TREE} placeholder="조직 전체" value={[]} />
    )
    fireEvent.click(screen.getByRole('combobox'))

    await waitFor(() => {
      expect(screen.getByRole('tree')).toBeInTheDocument()
    })
    expect(screen.getByText('경영지원팀')).toBeInTheDocument()
    expect(screen.getByText('영업1팀')).toBeInTheDocument()
  })

  it('열려 있을 때 트리거 재클릭 시 닫힘 (aria-expanded + 트리 제거)', async () => {
    render(
      <TreeMultiSelect data={FLAT_TREE} placeholder="조직 전체" value={[]} />
    )
    const trigger = screen.getByRole('combobox')
    fireEvent.click(trigger)

    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByRole('tree')).toBeInTheDocument()
    })

    fireEvent.click(trigger)

    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(screen.queryByRole('tree')).not.toBeInTheDocument()
    })
  })

  it('자식 노드가 있어도 클릭 시 패널이 열림 (중첩 tree)', async () => {
    render(
      <TreeMultiSelect data={NESTED_TREE} placeholder="조직 전체" value={[]} />
    )
    fireEvent.click(screen.getByRole('combobox'))

    await waitFor(() => {
      expect(screen.getAllByRole('tree').length).toBeGreaterThan(0)
    })
    expect(screen.getByText('본부')).toBeInTheDocument()
  })

  it('리프 클릭 시 onChange 콜백 호출', async () => {
    const handleChange = jest.fn()
    render(
      <TreeMultiSelect
        data={FLAT_TREE}
        placeholder="조직 전체"
        value={[]}
        onChange={handleChange}
      />
    )
    fireEvent.click(screen.getByRole('combobox'))

    await waitFor(() => {
      expect(screen.getByRole('tree')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByText('경영지원팀'))
    expect(handleChange).toHaveBeenCalledWith(['a'])
  })

  it('선택된 항목 1개일 때 해당 이름 표시', () => {
    render(
      <TreeMultiSelect
        data={FLAT_TREE}
        placeholder="조직 전체"
        value={['a']}
      />
    )
    expect(screen.getByRole('combobox')).toHaveTextContent('경영지원팀')
  })

  it('선택된 항목 2개 이상일 때 "외 N" 형식 표시', () => {
    render(
      <TreeMultiSelect
        data={FLAT_TREE}
        placeholder="조직 전체"
        value={['a', 'b']}
      />
    )
    expect(screen.getByRole('combobox')).toHaveTextContent('경영지원팀 외 1')
  })

  it('disabled 시 클릭해도 패널 열리지 않음', async () => {
    render(
      <TreeMultiSelect
        data={FLAT_TREE}
        placeholder="조직 전체"
        value={[]}
        disabled
      />
    )
    const trigger = screen.getByRole('combobox')
    expect(trigger).toBeDisabled()
    fireEvent.click(trigger)

    // 패널이 열리지 않아야 함
    await waitFor(() => {
      expect(screen.queryByRole('tree')).not.toBeInTheDocument()
    })
  })

  it('스크롤 컨테이너에 overflow-y: auto 스타일 적용', async () => {
    render(
      <TreeMultiSelect
        data={LARGE_TREE}
        placeholder="조직 전체"
        value={[]}
        contentHeight="max-h-[200px]"
      />
    )
    fireEvent.click(screen.getByRole('combobox'))

    await waitFor(() => {
      expect(screen.getByRole('tree')).toBeInTheDocument()
    })

    // 스크롤 컨테이너(tree의 부모)에 overflow-y: auto가 적용되어야 함
    const tree = screen.getByRole('tree')
    const scrollContainer = tree.parentElement!
    expect(scrollContainer.style.overflowY).toBe('auto')
    expect(scrollContainer.style.maxHeight).toContain('200px')
  })

  it('중첩 트리에서 expandAll 시 자식 노드가 보임', async () => {
    render(
      <TreeMultiSelect
        data={NESTED_TREE}
        placeholder="조직 전체"
        value={[]}
        expandAll
      />
    )
    fireEvent.click(screen.getByRole('combobox'))

    await waitFor(() => {
      expect(screen.getByText('팀 A')).toBeInTheDocument()
      expect(screen.getByText('팀 B')).toBeInTheDocument()
    })
  })

  it('부모 노드 선택 시 모든 자식 리프 선택', async () => {
    const handleChange = jest.fn()
    render(
      <TreeMultiSelect
        data={NESTED_TREE}
        placeholder="조직 전체"
        value={[]}
        onChange={handleChange}
        expandAll
      />
    )
    fireEvent.click(screen.getByRole('combobox'))

    await waitFor(() => {
      expect(screen.getByText('본부')).toBeInTheDocument()
    })

    // 본부 체크박스 클릭
    const checkboxes = screen.getAllByRole('checkbox')
    fireEvent.click(checkboxes[0]) // 본부의 체크박스

    expect(handleChange).toHaveBeenCalledWith(
      expect.arrayContaining(['leaf-1', 'leaf-2'])
    )
  })

  it('트리 아이템에 hover:bg-primary-10 클래스 적용', async () => {
    render(
      <TreeMultiSelect data={FLAT_TREE} placeholder="조직 전체" value={[]} />
    )
    fireEvent.click(screen.getByRole('combobox'))

    await waitFor(() => {
      expect(screen.getByRole('tree')).toBeInTheDocument()
    })

    const treeItems = screen.getAllByRole('treeitem')
    for (const item of treeItems) {
      expect(item.className).toContain('hover:bg-primary-10')
      expect(item.className).toContain('rounded-md')
    }
  })
})
