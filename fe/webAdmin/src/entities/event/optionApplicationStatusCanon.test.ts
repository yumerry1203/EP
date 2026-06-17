import { OPTION_APPLICATION_STATUS_BADGE_STYLE } from './optionApplicationStatusCanon'

describe('OPTION_APPLICATION_STATUS_BADGE_STYLE', () => {
  it('공통코드 codeId W/O/C 에 대응하는 스타일을 모두 정의한다', () => {
    expect(OPTION_APPLICATION_STATUS_BADGE_STYLE.W.showDDay).toBe(false)
    expect(OPTION_APPLICATION_STATUS_BADGE_STYLE.O.showDDay).toBe(true)
    expect(OPTION_APPLICATION_STATUS_BADGE_STYLE.C.showDDay).toBe(false)
  })
})
