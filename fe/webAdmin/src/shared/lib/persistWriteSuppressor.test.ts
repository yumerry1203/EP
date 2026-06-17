import { createPersistWriteSuppressor } from './persistWriteSuppressor'

describe('createPersistWriteSuppressor', () => {
  it('run 실행 중에 shouldSkip이 true를 반환한다', () => {
    const s = createPersistWriteSuppressor()
    let skipDuringRun: boolean | undefined
    s.run(() => {
      skipDuringRun = s.shouldSkip('any-key')
    })
    expect(skipDuringRun).toBe(true)
  })

  it('run 밖에서는 shouldSkip이 false를 반환한다', () => {
    const s = createPersistWriteSuppressor()
    expect(s.shouldSkip('any-key')).toBe(false)
  })

  it('run 완료 후 플래그가 해제된다', () => {
    const s = createPersistWriteSuppressor()
    s.run(() => {})
    expect(s.shouldSkip('any-key')).toBe(false)
  })

  it('run 중 예외가 발생해도 플래그가 해제된다', () => {
    const s = createPersistWriteSuppressor()
    expect(() => s.run(() => { throw new Error('test-error') })).toThrow('test-error')
    expect(s.shouldSkip('any-key')).toBe(false)
  })

  it('run의 반환값을 그대로 전달한다', () => {
    const s = createPersistWriteSuppressor()
    const result = s.run(() => 42)
    expect(result).toBe(42)
  })

  describe('onlyKey 옵션', () => {
    it('run 중 onlyKey와 일치하는 키는 shouldSkip이 true다', () => {
      const s = createPersistWriteSuppressor({ onlyKey: 'target-key' })
      let skipMatch: boolean | undefined
      s.run(() => {
        skipMatch = s.shouldSkip('target-key')
      })
      expect(skipMatch).toBe(true)
    })

    it('run 중 onlyKey와 다른 키는 shouldSkip이 false다', () => {
      const s = createPersistWriteSuppressor({ onlyKey: 'target-key' })
      let skipOther: boolean | undefined
      s.run(() => {
        skipOther = s.shouldSkip('other-key')
      })
      expect(skipOther).toBe(false)
    })

    it('run 밖에서는 onlyKey 일치 키도 shouldSkip이 false다', () => {
      const s = createPersistWriteSuppressor({ onlyKey: 'target-key' })
      expect(s.shouldSkip('target-key')).toBe(false)
    })
  })
})
