import { classifySystemError } from '@repo/api'

describe('classifySystemError', () => {
  it('NETWORK_ERROR 를 network 로 분류한다', () => {
    expect(classifySystemError({ code: 'NETWORK_ERROR' })).toBe('network')
  })

  it('HTTP 5xx 를 temporary 로 분류한다', () => {
    expect(classifySystemError({ status: 500, code: 500 })).toBe('temporary')
    expect(classifySystemError({ status: 503 })).toBe('temporary')
  })

  it('비즈 code 5xx(status 없음)는 temporary 이다', () => {
    expect(classifySystemError({ code: 500, message: 'Internal Server Error' })).toBe('temporary')
  })

  it('문자열-숫자 code 5xx 도 temporary 이다 (게이트웨이 폴스루 방어)', () => {
    expect(classifySystemError({ code: '502', message: 'Bad Gateway' })).toBe('temporary')
  })

  it('4xx·비즈 코드는 null 이다', () => {
    expect(classifySystemError({ status: 404, code: 40401, message: '없음' })).toBeNull()
    expect(classifySystemError({ code: 31014, message: '만료' })).toBeNull()
    expect(classifySystemError({ code: '40401' })).toBeNull()
  })

  it('null·비객체는 null 이다', () => {
    expect(classifySystemError(null)).toBeNull()
    expect(classifySystemError('error')).toBeNull()
  })
})
