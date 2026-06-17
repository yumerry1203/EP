import { runRefreshOnce } from './refreshManager'

describe('runRefreshOnce', () => {
  it('동시 호출 시 refresh 본문은 한 번만 실행된다', async () => {
    let runs = 0
    const slow = () =>
      new Promise<string>((resolve) => {
        runs += 1
        setTimeout(() => resolve('at'), 20)
      })

    const a = runRefreshOnce(slow)
    const b = runRefreshOnce(slow)
    const [x, y] = await Promise.all([a, b])
    expect(x).toBe('at')
    expect(y).toBe('at')
    expect(runs).toBe(1)
  })

  it('refresh 거부 후 재호출 시 in-flight 가 클리어되어 fn 이 다시 실행된다', async () => {
    let runs = 0
    const failing = () => {
      runs += 1
      return Promise.reject(new Error('refresh failed'))
    }

    // 첫 호출 reject — finally 가 refreshPromise 를 클리어한다
    await expect(runRefreshOnce(failing)).rejects.toThrow('refresh failed')
    expect(runs).toBe(1)

    // 둘째 호출은 in-flight 가 없으므로 fn 을 재실행한다 (실패가 영구 캐시되지 않음)
    await expect(runRefreshOnce(failing)).rejects.toThrow('refresh failed')
    expect(runs).toBe(2)
  })
})
