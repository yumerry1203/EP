import type { NotiMessageSegment } from './types'

/**
 * 알림 메시지 파서
 * 강조 구간은 [대괄호] 규칙을 따릅니다.
 *
 * @example
 * parseNotiMessage("확인 후 [1월 1일(월)]까지 답변해 주세요.")
 * // [{ text: "확인 후 " }, { text: "1월 1일(월)", highlight: true }, { text: "까지 답변해 주세요." }]
 */
export const parseNotiMessage = (message: string): NotiMessageSegment[] =>
  message
    .split(/\[([^\]]+)\]/)
    .filter(Boolean)
    .map((text, i) => (i % 2 === 1 ? { text, highlight: true } : { text }))
