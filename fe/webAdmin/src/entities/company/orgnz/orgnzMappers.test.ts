/**
 * 조직 트리 매퍼 테스트 — getOrgnzTree 응답 → TreeDataItem 변환 + memberCount 맵 추출
 */
import type { OrgnzTreeNode } from '@repo/api/orgnz'

import { extractMemberCountMap, mapOrgnzTreeToTreeData } from './orgnzMappers'

const buildNode = (
  orgnzNo: number,
  orgnzName: string,
  overrides: Partial<OrgnzTreeNode> = {},
): OrgnzTreeNode => ({
  orgnzNo,
  orgnzName,
  ...overrides,
})

describe('mapOrgnzTreeToTreeData', () => {
  it('빈 배열은 빈 배열을 반환한다', () => {
    expect(mapOrgnzTreeToTreeData([])).toEqual([])
  })

  it('자식이 없는 단일 노드를 변환한다', () => {
    const result = mapOrgnzTreeToTreeData([buildNode(1, '본사')])
    expect(result).toEqual([{ id: '1', name: '본사', children: undefined }])
  })

  it('orgnzNo는 string id로 변환된다', () => {
    const result = mapOrgnzTreeToTreeData([buildNode(42, '팀A')])
    expect(result[0].id).toBe('42')
    expect(typeof result[0].id).toBe('string')
  })

  it('children이 있는 트리를 재귀적으로 변환한다', () => {
    const tree: OrgnzTreeNode[] = [
      buildNode(1, '본사', {
        children: [buildNode(2, '인사팀'), buildNode(3, '개발팀')],
      }),
    ]
    const result = mapOrgnzTreeToTreeData(tree)
    expect(result).toEqual([
      {
        id: '1',
        name: '본사',
        children: [
          { id: '2', name: '인사팀', children: undefined },
          { id: '3', name: '개발팀', children: undefined },
        ],
      },
    ])
  })

  it('children이 빈 배열이면 undefined로 정규화한다', () => {
    const result = mapOrgnzTreeToTreeData([buildNode(1, '본사', { children: [] })])
    expect(result[0].children).toBeUndefined()
  })

  it('깊이가 3 이상인 트리도 처리한다', () => {
    const tree: OrgnzTreeNode[] = [
      buildNode(1, '본사', {
        children: [
          buildNode(2, '연구소', {
            children: [buildNode(3, 'AI팀')],
          }),
        ],
      }),
    ]
    const result = mapOrgnzTreeToTreeData(tree)
    expect(result[0].children?.[0].children?.[0].name).toBe('AI팀')
  })
})

describe('extractMemberCountMap', () => {
  it('빈 배열은 빈 객체를 반환한다', () => {
    expect(extractMemberCountMap([])).toEqual({})
  })

  it('단일 노드의 memberCount를 추출한다', () => {
    expect(extractMemberCountMap([buildNode(1, '본사', { memberCount: 10 })])).toEqual({
      '1': 10,
    })
  })

  it('memberCount가 없으면 0으로 채운다', () => {
    expect(extractMemberCountMap([buildNode(1, '본사')])).toEqual({ '1': 0 })
  })

  it('하위 트리도 평면화하여 맵에 담는다', () => {
    const tree: OrgnzTreeNode[] = [
      buildNode(1, '본사', {
        memberCount: 100,
        children: [
          buildNode(2, '인사팀', { memberCount: 5 }),
          buildNode(3, '개발팀', {
            memberCount: 20,
            children: [buildNode(4, '프론트', { memberCount: 8 })],
          }),
        ],
      }),
    ]
    expect(extractMemberCountMap(tree)).toEqual({
      '1': 100,
      '2': 5,
      '3': 20,
      '4': 8,
    })
  })

  it('형제 루트 노드를 모두 포함한다', () => {
    const tree: OrgnzTreeNode[] = [
      buildNode(1, '본사A', { memberCount: 10 }),
      buildNode(2, '본사B', { memberCount: 20 }),
    ]
    expect(extractMemberCountMap(tree)).toEqual({ '1': 10, '2': 20 })
  })
})
