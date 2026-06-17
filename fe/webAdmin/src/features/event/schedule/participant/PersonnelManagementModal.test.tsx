/**
 * PersonnelManagementModal — 개별등록 confirm 시 좌측 미이동 선택 병합 회귀 가드
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

import { PersonnelManagementModal } from '@/features/event/schedule/participant/PersonnelManagementModal'

const mockSaveIndividual = jest.fn().mockResolvedValue(undefined)

jest.mock('@/features/event/schedule/participant/usePersonnelManagement', () => ({
  usePersonnelManagement: () => ({
    allParticipants: [],
    initialScheduleParticipants: [],
    isLoadingParticipants: false,
    saveIndividual: mockSaveIndividual,
    uploadBulk: jest.fn(),
    downloadTemplate: jest.fn(),
    isSaving: false,
    isUploadingExcel: false,
    isDownloadingTemplate: false,
  }),
}))

const participants = [
  { userClientNo: 1, userCode: 'U1', nickname: 'A', orgnzName: 'O' },
  { userClientNo: 2, userCode: 'U2', nickname: 'B', orgnzName: 'O' },
]

jest.mock('@/features/event/schedule/_shared/dual-panel/useParticipantDualPanel', () => ({
  useParticipantDualPanel: () => ({
    scheduleParticipants: [participants[0]],
    allSelectedIds: new Set(['U2']),
    scheduleSelectedIds: new Set<string>(),
    allSearchName: '',
    setAllSearchName: jest.fn(),
    scheduleSearchName: '',
    setScheduleSearchName: jest.fn(),
    allDepartment: '',
    setAllDepartment: jest.fn(),
    scheduleDepartment: '',
    setScheduleDepartment: jest.fn(),
    orgnzOptions: [],
    filteredAllParticipants: participants,
    filteredScheduleParticipants: [participants[0]],
    registeredKeys: new Set(['U1']),
    handleAllSelectionChange: jest.fn(),
    handleAllHeaderSelectionChange: jest.fn(),
    handleScheduleSelectionChange: jest.fn(),
    handleScheduleHeaderSelectionChange: jest.fn(),
    handleMoveToSchedule: jest.fn(),
    handleDeleteSelected: jest.fn(),
    resetSelectionsAndFilters: jest.fn(),
    resetPanelData: jest.fn(),
  }),
}))

jest.mock('@repo/common-code', () => ({
  useCodeList: () => ({ map: {} }),
}))

jest.mock('@/entities/event/store', () => ({
  useEventSelectionStore: (selector: (s: { selectedEventCode: string | null }) => unknown) =>
    selector({ selectedEventCode: 'EVT001' }),
}))

jest.mock('@/features/event/schedule/_shared/dual-panel/ParticipantDualPanelSection', () => ({
  ParticipantDualPanelSection: () => <div data-testid="dual-panel" />,
}))

jest.mock('@/shared/hooks/useDownloadBulkFailList', () => ({
  useDownloadBulkFailList: () => ({
    handleDownload: jest.fn(),
    isDownloading: false,
  }),
}))

describe('PersonnelManagementModal', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('개별등록 confirm 시 좌측 선택(U2)을 우측(U1)과 병합해 saveIndividual 호출', async () => {
    render(
      <PersonnelManagementModal
        open
        onOpenChange={jest.fn()}
        title="참가자 등록"
        scheduleCode="SCH001"
        hasTabs
        showHeader={false}
        leftTableTitle="전체 참가자 목록"
        cancelText="취소"
        confirmText="등록"
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: '등록' }))

    await waitFor(() => {
      expect(mockSaveIndividual).toHaveBeenCalledWith([1, 2])
    })
  })
})
