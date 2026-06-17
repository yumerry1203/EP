import { withRefreshLock, withSwitchClientLock } from './withLock'

describe('withSwitchClientLock', () => {
  it('navigator.locks.request로 락을 잡은 뒤 fn을 실행한다', async () => {
    const original = navigator.locks
    const mockRequest = jest.fn().mockImplementation(
      (_name: string, _opts: unknown, callback: () => Promise<unknown>) => callback()
    )
    Object.defineProperty(navigator, 'locks', {
      value: { request: mockRequest },
      configurable: true,
    })

    const fn = jest.fn().mockResolvedValue('locked-result')
    const result = await withSwitchClientLock(fn)

    expect(mockRequest).toHaveBeenCalledWith(
      'webadmin-switch-client',
      { mode: 'exclusive' },
      expect.any(Function),
    )
    expect(fn).toHaveBeenCalledTimes(1)
    expect(result).toBe('locked-result')

    Object.defineProperty(navigator, 'locks', { value: original, configurable: true })
  })

  it('navigator.locks 미지원 시 fn을 그대로 실행한다', async () => {
    const original = navigator.locks
    Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true })

    const fn = jest.fn().mockResolvedValue('result')
    const result = await withSwitchClientLock(fn)

    expect(fn).toHaveBeenCalledTimes(1)
    expect(result).toBe('result')

    Object.defineProperty(navigator, 'locks', { value: original, configurable: true })
  })

  it('fn의 에러를 그대로 전파한다', async () => {
    const original = navigator.locks
    Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true })

    const error = new Error('test error')
    const fn = jest.fn().mockRejectedValue(error)

    await expect(withSwitchClientLock(fn)).rejects.toThrow('test error')

    Object.defineProperty(navigator, 'locks', { value: original, configurable: true })
  })

  it('fn의 반환값을 전달한다', async () => {
    const original = navigator.locks
    Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true })

    const fn = jest.fn().mockResolvedValue(42)
    const result = await withSwitchClientLock(fn)

    expect(result).toBe(42)

    Object.defineProperty(navigator, 'locks', { value: original, configurable: true })
  })
})

describe('withRefreshLock', () => {
  it('navigator.locks.request로 락을 잡은 뒤 fn을 실행한다', async () => {
    const original = navigator.locks
    const mockRequest = jest.fn().mockImplementation(
      (_name: string, _opts: unknown, callback: () => Promise<unknown>) => callback()
    )
    Object.defineProperty(navigator, 'locks', {
      value: { request: mockRequest },
      configurable: true,
    })

    const fn = jest.fn().mockResolvedValue('refresh-result')
    const result = await withRefreshLock(fn)

    expect(mockRequest).toHaveBeenCalledWith(
      'webadmin-auth-refresh',
      { mode: 'exclusive' },
      expect.any(Function),
    )
    expect(fn).toHaveBeenCalledTimes(1)
    expect(result).toBe('refresh-result')

    Object.defineProperty(navigator, 'locks', { value: original, configurable: true })
  })

  it('navigator.locks 미지원 시 fn을 그대로 실행한다', async () => {
    const original = navigator.locks
    Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true })

    const fn = jest.fn().mockResolvedValue('result')
    const result = await withRefreshLock(fn)

    expect(fn).toHaveBeenCalledTimes(1)
    expect(result).toBe('result')

    Object.defineProperty(navigator, 'locks', { value: original, configurable: true })
  })
})
