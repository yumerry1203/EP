import { useAlertStore } from './alertStore'

const getStore = () => useAlertStore.getState()

beforeEach(() => {
  // Reset store to initial state between tests
  useAlertStore.setState({ state: { open: false } })
  // Force pendingRef reset by calling handleCancel on a dummy
  getStore().handleCancel()
})

describe('alertStore', () => {
  describe('initial state', () => {
    it('open이 false', () => {
      expect(getStore().state.open).toBe(false)
    })

    it('resolve가 undefined', () => {
      expect(getStore().state.resolve).toBeUndefined()
    })
  })

  describe('showConfirm', () => {
    it('다이얼로그를 열고 옵션을 설정한다', () => {
      const options = {
        title: '삭제 확인',
        description: '정말 삭제하시겠습니까?',
        confirmText: '삭제',
        cancelText: '취소',
      }

      void getStore().showConfirm(options)

      const { state } = getStore()
      expect(state.open).toBe(true)
      expect(state.title).toBe('삭제 확인')
      expect(state.description).toBe('정말 삭제하시겠습니까?')
      expect(state.confirmText).toBe('삭제')
      expect(state.cancelText).toBe('취소')
      expect(state.resolve).toBeDefined()
    })

    it('handleConfirm 시 true로 resolve된다', async () => {
      const promise = getStore().showConfirm({ title: '확인' })
      getStore().handleConfirm()
      await expect(promise).resolves.toBe(true)
    })

    it('handleCancel 시 false로 resolve된다', async () => {
      const promise = getStore().showConfirm({ title: '확인' })
      getStore().handleCancel()
      await expect(promise).resolves.toBe(false)
    })

    it('pendingRef 가드: 이미 열린 상태에서 다시 호출하면 즉시 false 반환', async () => {
      void getStore().showConfirm({ title: '첫번째' })

      const second = getStore().showConfirm({ title: '두번째' })
      await expect(second).resolves.toBe(false)

      // 첫번째 다이얼로그는 아직 열려 있어야 한다
      expect(getStore().state.title).toBe('첫번째')
    })
  })

  describe('showAlert', () => {
    it('메시지와 기본 옵션으로 다이얼로그를 연다', () => {
      void getStore().showAlert('저장되었습니다')

      const { state } = getStore()
      expect(state.open).toBe(true)
      expect(state.description).toBe('저장되었습니다')
      expect(state.confirmText).toBe('확인')
      expect(state.cancelText).toBe('')
    })

    it('title을 전달할 수 있다', () => {
      void getStore().showAlert('에러 발생', '오류')

      const { state } = getStore()
      expect(state.title).toBe('오류')
    })

    it('handleConfirm 시 resolve된다', async () => {
      const promise = getStore().showAlert('완료')
      getStore().handleConfirm()
      await expect(promise).resolves.toBeUndefined()
    })

    it('pendingRef 가드: 이미 열린 상태에서 즉시 resolve', async () => {
      void getStore().showAlert('첫번째')
      const second = getStore().showAlert('두번째')
      await expect(second).resolves.toBeUndefined()
    })
  })

  describe('handleConfirm', () => {
    it('다이얼로그를 닫고 pendingRef를 리셋한다', async () => {
      const promise = getStore().showConfirm({ title: '테스트' })
      getStore().handleConfirm()
      await promise

      expect(getStore().state.open).toBe(false)

      // pendingRef 리셋 확인: 새 다이얼로그를 열 수 있어야 한다
      void getStore().showConfirm({ title: '다음' })
      expect(getStore().state.open).toBe(true)
    })
  })

  describe('handleCancel', () => {
    it('다이얼로그를 닫고 false로 resolve한다', async () => {
      const promise = getStore().showConfirm({ title: '테스트' })
      getStore().handleCancel()

      await expect(promise).resolves.toBe(false)
      expect(getStore().state.open).toBe(false)
    })
  })

  describe('handleOpenChange', () => {
    it('open=false 시 다이얼로그를 닫고 false로 resolve한다', async () => {
      const promise = getStore().showConfirm({ title: '테스트' })
      getStore().handleOpenChange(false)

      await expect(promise).resolves.toBe(false)
      expect(getStore().state.open).toBe(false)
    })

    it('open=true 시 아무것도 하지 않는다', () => {
      void getStore().showConfirm({ title: '테스트' })
      getStore().handleOpenChange(true)

      // 여전히 열려 있어야 한다
      expect(getStore().state.open).toBe(true)
    })
  })
})
