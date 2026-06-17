/**
 * 조직 API 응답 → UI 타입 변환
 * COMPONENT-GUIDE: Arrow Function 사용
 */
import type { OrgnzTreeNode } from '@repo/api/orgnz'

import { type TreeDataItem } from '@/shared/components/tree-list'
const mapNode = (node: OrgnzTreeNode): TreeDataItem => {
  const children = node.children
    ?.map((c) => mapNode(c))
  return {
    id: String(node.orgnzNo),
    name: node.orgnzName,
    children: children && children.length > 0 ? children : undefined,
  }
}

export const mapOrgnzTreeToTreeData = (nodes: OrgnzTreeNode[]): TreeDataItem[] =>
  nodes.map(mapNode)

export const extractMemberCountMap = (nodes: OrgnzTreeNode[]): Record<string, number> => {
  const map: Record<string, number> = {}
  const walk = (list: OrgnzTreeNode[]) => {
    for (const n of list) {
      map[String(n.orgnzNo)] = n.memberCount ?? 0
      if (n.children?.length) walk(n.children)
    }
  }
  walk(nodes)
  return map
}
