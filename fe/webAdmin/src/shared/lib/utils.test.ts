import { cn, debounce } from './utils'

describe('cn', () => {
  it('여러 클래스를 하나로 합친다', () => {
    expect(cn('a', 'b')).toBe('a b')
  })

  it('falsy 값은 무시한다', () => {
    expect(cn('a', false, null, 'b')).toBe('a b')
  })
})

describe('debounce', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it('지정 시간 동안 호출이 없을 때 한 번만 실행한다', () => {
    const fn = jest.fn()
    const debounced = debounce(fn, 100)
    debounced()
    debounced()
    debounced()
    expect(fn).not.toHaveBeenCalled()
    jest.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
  })
})
