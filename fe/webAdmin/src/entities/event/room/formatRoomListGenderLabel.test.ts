/**
 * 객실 성별 라벨 포맷 테스트 — GENDER 공통코드 M/F/X/N 매핑
 */
import { formatRoomListGenderLabel } from './formatRoomListGenderLabel'

describe('formatRoomListGenderLabel', () => {
  it('M → 남성', () => {
    expect(formatRoomListGenderLabel('M')).toBe('남성')
  })

  it('F → 여성', () => {
    expect(formatRoomListGenderLabel('F')).toBe('여성')
  })

  it('X → 혼합 (mixed gender 객실)', () => {
    expect(formatRoomListGenderLabel('X')).toBe('혼합')
  })

  it('N → 미배정 (참가자 미할당)', () => {
    expect(formatRoomListGenderLabel('N')).toBe('미배정')
  })
})
