import { useLoginStepSnapshotStore } from './loginStepSnapshotStore'

const getStore = () => useLoginStepSnapshotStore.getState()

beforeEach(() => {
  useLoginStepSnapshotStore.setState({ snapshot: null })
})

describe('loginStepSnapshotStore', () => {
  const mockSnapshot = {
    stepNo: 3 as const,
    stepData: { eventTitle: '워크샵', participationOptions: [] },
    accessToken: undefined,
    tempToken: 'temp-123',
  }

  describe('initial state', () => {
    it('snapshot이 null', () => {
      expect(getStore().snapshot).toBeNull()
    })
  })

  describe('setSnapshot', () => {
    it('스냅샷을 설정한다', () => {
      getStore().setSnapshot(mockSnapshot as never)
      expect(getStore().snapshot).toEqual(mockSnapshot)
    })

    it('null로 설정하여 비울 수 있다', () => {
      getStore().setSnapshot(mockSnapshot as never)
      getStore().setSnapshot(null)
      expect(getStore().snapshot).toBeNull()
    })

    it('새 스냅샷으로 덮어쓸 수 있다', () => {
      getStore().setSnapshot(mockSnapshot as never)

      const newSnapshot = {
        stepNo: 5 as const,
        stepData: { optionSchedules: [] },
        accessToken: 'access-456',
        tempToken: undefined,
      }
      getStore().setSnapshot(newSnapshot as never)

      expect(getStore().snapshot).toEqual(newSnapshot)
    })
  })
})
