import { shouldHideAppTabBar } from './tabBarVisibility'

describe('shouldHideAppTabBar', () => {
  describe('events 탭', () => {
    it('인원 체크(checkin) 화면에서 탭바를 숨긴다', () => {
      expect(
        shouldHideAppTabBar(
          'events',
          '[id]/schedule/[scheduleId]/detail/[detailId]/checkin',
        ),
      ).toBe(true)
    })

    it('일정 상세·지도 등 다른 화면에서는 탭바를 유지한다', () => {
      expect(shouldHideAppTabBar('events', '[id]')).toBe(false)
      expect(
        shouldHideAppTabBar('events', '[id]/schedule/[scheduleId]'),
      ).toBe(false)
      expect(
        shouldHideAppTabBar(
          'events',
          '[id]/schedule/[scheduleId]/detail/[detailId]',
        ),
      ).toBe(false)
      expect(
        shouldHideAppTabBar(
          'events',
          '[id]/schedule/[scheduleId]/detail/[detailId]/map',
        ),
      ).toBe(false)
    })

    it('초기 진입(focusedRouteName undefined)·index 에서는 탭바를 유지한다', () => {
      expect(shouldHideAppTabBar('events', undefined)).toBe(false)
      expect(shouldHideAppTabBar('events', 'index')).toBe(false)
    })
  })

  describe('today 탭', () => {
    it('교통 배차(transport) 스택에서 탭바를 숨긴다', () => {
      expect(shouldHideAppTabBar('today', 'transport')).toBe(true)
    })

    it('미러 인원 체크(checkin) 화면에서 탭바를 숨긴다', () => {
      expect(
        shouldHideAppTabBar(
          'today',
          'events/[id]/schedule/[scheduleId]/detail/[detailId]/checkin',
        ),
      ).toBe(true)
    })

    it('일정 상세 등 다른 미러 화면에서는 탭바를 유지한다', () => {
      expect(
        shouldHideAppTabBar('today', 'events/[id]/schedule/[scheduleId]'),
      ).toBe(false)
      expect(
        shouldHideAppTabBar(
          'today',
          'events/[id]/schedule/[scheduleId]/detail/[detailId]/map',
        ),
      ).toBe(false)
    })

    it('홈(index)·초기 진입에서는 탭바를 유지한다', () => {
      expect(shouldHideAppTabBar('today', 'index')).toBe(false)
      expect(shouldHideAppTabBar('today', undefined)).toBe(false)
    })
  })

  describe('myinfo 탭', () => {
    it('index 외 모든 하위 화면에서 탭바를 숨긴다', () => {
      expect(shouldHideAppTabBar('myinfo', 'org-change')).toBe(true)
      expect(shouldHideAppTabBar('myinfo', 'pending-events')).toBe(true)
      expect(shouldHideAppTabBar('myinfo', 'profile')).toBe(true)
      expect(shouldHideAppTabBar('myinfo', 'settings')).toBe(true)
    })

    it('index·초기 진입(undefined)에서는 탭바를 유지한다', () => {
      expect(shouldHideAppTabBar('myinfo', 'index')).toBe(false)
      expect(shouldHideAppTabBar('myinfo', undefined)).toBe(false)
    })
  })

  describe('noti 탭', () => {
    it('어떤 화면에서도 탭바를 숨기지 않는다', () => {
      expect(shouldHideAppTabBar('noti', undefined)).toBe(false)
      expect(shouldHideAppTabBar('noti', 'index')).toBe(false)
    })
  })
})
