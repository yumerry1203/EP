/**
 * useOnboarding 테스트
 *
 * 커버 시나리오:
 * 1. 초기 상태 — currentIndex=0, isLastSlide=false
 * 2. handleNext: 마지막 슬라이드 아닐 때 → 다음 인덱스로 이동
 * 3. handleNext: 마지막 슬라이드일 때 → onComplete 호출
 * 4. handleSkip: onComplete 호출
 * 5. handleChangeIndex: 범위 내 이동
 * 6. handleChangeIndex: 하한(0) 미만은 0으로 클램프
 * 7. handleChangeIndex: 상한(length-1) 초과는 max 로 클램프
 * 8. 마지막 슬라이드에서 isLastSlide=true
 *
 * @testing-library/react-native v13 + React 19 의 react-test-renderer 호환 이슈가 있어
 * renderHook 대신 React.useState 패스스루 mock 으로 hook 을 직접 호출한다.
 * useState 는 mockStateStore/mockStateIndex 클로저로 setter 함수형 업데이트도 지원한다.
 * (변수명 prefix `mock` 은 jest hoist 룰에서 외부 참조 허용 — out-of-scope 예외)
 */

// React.useState 를 mutable closure 로 패스스루 — setState 호출 시 다음 호출에서 새 값 반환.
// babel-jest hoist 검사가 mock factory 안의 식별자를 검사하므로 globalThis 우회로 store 공유.
import { ONBOARDING_SLIDES } from './onboarding.constants'
import { useOnboarding } from './useOnboarding'

interface MockStateStore {
  values: unknown[]
  index: number
}

declare global {
   
  var mockStateStore: MockStateStore
}

globalThis.mockStateStore = { values: [], index: 0 }

jest.mock('react', () => {
  const actual = jest.requireActual('react')
  return {
    ...actual,
    useState: function mockUseState(mockInitial: unknown) {
      const mockStore = globalThis.mockStateStore
      const mockI = mockStore.index++
      if (mockStore.values.length <= mockI) {
        mockStore.values[mockI] =
          typeof mockInitial === 'function' ? (mockInitial as () => unknown)() : mockInitial
      }
      const mockSetValue = function mockSetter(mockNext: unknown) {
        mockStore.values[mockI] =
          typeof mockNext === 'function'
            ? (mockNext as (mockPrev: unknown) => unknown)(mockStore.values[mockI])
            : mockNext
      }
      return [mockStore.values[mockI], mockSetValue]
    },
  }
})

// ── mock ────────────────────────────────────────────────────────────────────

jest.mock('./onboarding.analytics', () => ({
  onboardingAnalytics: {
    tapNext: jest.fn(),
    tapSkip: jest.fn(),
    complete: jest.fn(),
  },
}))

const { onboardingAnalytics: mockAnalytics } = jest.requireMock('./onboarding.analytics')

// useState 클로저를 매 테스트마다 초기화
const resetStateStore = () => {
  globalThis.mockStateStore.values = []
  globalThis.mockStateStore.index = 0
}

// hook 을 재호출해서 최신 state 를 다시 읽어옴 (renderHook rerender 대체)
const useRerenderOnboarding = (params?: Parameters<typeof useOnboarding>[0]) => {
  globalThis.mockStateStore.index = 0
  return useOnboarding(params)
}

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useOnboarding', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetStateStore()
  })

  it('초기 상태는 currentIndex=0, isLastSlide=false 이다', () => {
    const r = useOnboarding()

    expect(r.currentIndex).toBe(0)
    expect(r.isLastSlide).toBe(false)
    expect(r.currentSlide).toEqual(ONBOARDING_SLIDES[0])
    expect(r.slides).toHaveLength(ONBOARDING_SLIDES.length)
  })

  it('handleNext 는 마지막 슬라이드가 아닐 때 다음 인덱스로 이동한다', () => {
    let r = useOnboarding()
    r.handleNext()

    r = useRerenderOnboarding()

    expect(r.currentIndex).toBe(1)
    expect(mockAnalytics.tapNext).toHaveBeenCalledTimes(1)
    expect(mockAnalytics.complete).not.toHaveBeenCalled()
  })

  it('handleNext 는 마지막 슬라이드에서 onComplete 를 호출한다', () => {
    const onComplete = jest.fn()
    let r = useOnboarding({ onComplete })
    const lastIndex = ONBOARDING_SLIDES.length - 1

    r.handleChangeIndex(lastIndex)
    r = useRerenderOnboarding({ onComplete })
    r.handleNext()

    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(mockAnalytics.complete).toHaveBeenCalledTimes(1)
  })

  it('handleSkip 은 onComplete 를 호출한다', () => {
    const onComplete = jest.fn()
    const r = useOnboarding({ onComplete })

    r.handleSkip()

    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(mockAnalytics.tapSkip).toHaveBeenCalledTimes(1)
    expect(mockAnalytics.complete).toHaveBeenCalledTimes(1)
  })

  it('handleChangeIndex 는 범위 내 인덱스로 이동한다', () => {
    let r = useOnboarding()

    r.handleChangeIndex(2)
    r = useRerenderOnboarding()

    expect(r.currentIndex).toBe(2)
    expect(r.currentSlide).toEqual(ONBOARDING_SLIDES[2])
  })

  it('handleChangeIndex 는 음수를 0 으로 클램프한다', () => {
    let r = useOnboarding()

    r.handleChangeIndex(-5)
    r = useRerenderOnboarding()

    expect(r.currentIndex).toBe(0)
  })

  it('handleChangeIndex 는 상한을 마지막 인덱스로 클램프한다', () => {
    let r = useOnboarding()
    const lastIndex = ONBOARDING_SLIDES.length - 1

    r.handleChangeIndex(9999)
    r = useRerenderOnboarding()

    expect(r.currentIndex).toBe(lastIndex)
  })

  it('마지막 슬라이드로 이동하면 isLastSlide 가 true 이다', () => {
    let r = useOnboarding()
    const lastIndex = ONBOARDING_SLIDES.length - 1

    r.handleChangeIndex(lastIndex)
    r = useRerenderOnboarding()

    expect(r.isLastSlide).toBe(true)
  })

  it('onComplete 가 없어도 handleSkip 이 안전하게 실행된다', () => {
    const r = useOnboarding()

    expect(() => {
      r.handleSkip()
    }).not.toThrow()
  })
})
