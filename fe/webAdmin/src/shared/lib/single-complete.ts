/**
 * SingleComplete 유틸 (순수 함수)
 * - items 정규화, 필터링
 */

export type SingleCompleteItem =
  | string
  | { category?: string; item: string; value?: string }

export type NormalizedItem = {
  value: string
  label: string
  original: SingleCompleteItem
}

export const normalizeItems = (
  items: SingleCompleteItem[]
): NormalizedItem[] => {
  return items.map((it) => {
    if (typeof it === "string") return { value: it, label: it, original: it }
    const label = it.item
    const value = it.value ?? it.item
    return { value, label, original: it }
  })
}

export const filterItemsByQuery = (
  items: NormalizedItem[],
  query: string
): NormalizedItem[] => {
  if (!query.trim()) return items
  const lower = query.toLowerCase()
  return items.filter(({ label }) => label.toLowerCase().includes(lower))
}
