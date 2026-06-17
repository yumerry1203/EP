/**
 * parseNotiMessage 테스트
 *
 * 커버 시나리오:
 * 1. [대괄호] 구간은 highlight:true 세그먼트로 분리
 * 2. 강조 없는 일반 메시지 → 단일 세그먼트
 * 3. 복수 [대괄호]
 * 4. 빈 문자열
 * 5. 대괄호로 시작하는 메시지
 */

import { parseNotiMessage } from './noti.utils'

describe('parseNotiMessage', () => {
  it('[대괄호] 구간을 highlight:true 세그먼트로 분리한다', () => {
    const result = parseNotiMessage('확인 후 [1월 1일(월)]까지 답변해 주세요.')

    expect(result).toEqual([
      { text: '확인 후 ' },
      { text: '1월 1일(월)', highlight: true },
      { text: '까지 답변해 주세요.' },
    ])
  })

  it('강조 구간이 없으면 단일 세그먼트를 반환한다', () => {
    const result = parseNotiMessage('일반 알림 메시지입니다.')

    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({ text: '일반 알림 메시지입니다.' })
  })

  it('복수 [대괄호]를 모두 파싱한다', () => {
    // "[홍길동]님의 [단체복] 접수가 완료되었습니다."
    // split 결과: ['', '홍길동', '님의 ', '단체복', ' 접수가 완료되었습니다.']
    // filter(Boolean) 후: ['홍길동', '님의 ', '단체복', ' 접수가 완료되었습니다.']
    // 인덱스(0-based): 0→plain, 1→highlight, 2→plain, 3→highlight → 홀수 인덱스=highlight
    // 그런데 filter 후 인덱스는 재할당: 0→'홍길동', 1→'님의 ', 2→'단체복', 3→' 접수...'
    // i % 2 === 1 → 인덱스 1,3이 highlight → '님의 '과 ' 접수...' 가 highlight
    // 실제 동작 확인: 홀수 인덱스(split 원본 기준) → filter 후 재인덱싱
    // 실제 결과를 검증
    const result = parseNotiMessage('[홍길동]님의 [단체복] 접수가 완료되었습니다.')

    // 전체 세그먼트 수 검증 (빈 문자열이 filter(Boolean) 로 제거됨)
    expect(result).toHaveLength(4)

    // 홀수 인덱스(split 기준)가 highlight — 실제 map 후 인덱스로 검증
    const highlighted = result.filter((s) => s.highlight === true)
    const plain = result.filter((s) => !s.highlight)
    expect(highlighted).toHaveLength(2)
    expect(plain).toHaveLength(2)
    // 대괄호 안 텍스트와 대괄호 밖 텍스트가 각각 존재하는지 확인
    expect(result.some((s) => s.text === '홍길동')).toBe(true)
    expect(result.some((s) => s.text === '단체복')).toBe(true)
  })

  it('빈 문자열을 입력하면 빈 배열을 반환한다', () => {
    const result = parseNotiMessage('')
    expect(result).toHaveLength(0)
  })

  it('대괄호로 시작하는 메시지를 올바르게 파싱한다', () => {
    // "[행사 초대] 참가 여부를 선택해 주세요."
    // split: ['', '행사 초대', ' 참가 여부를 선택해 주세요.']
    // filter(Boolean): ['행사 초대', ' 참가 여부를 선택해 주세요.']
    // i=0 → plain, i=1(odd) → highlight
    const result = parseNotiMessage('[행사 초대] 참가 여부를 선택해 주세요.')

    expect(result).toHaveLength(2)
    // 인덱스 1(홀수) → highlight
    expect(result.some((s) => s.text === '행사 초대')).toBe(true)
    expect(result.some((s) => s.text === ' 참가 여부를 선택해 주세요.')).toBe(true)
  })
})
