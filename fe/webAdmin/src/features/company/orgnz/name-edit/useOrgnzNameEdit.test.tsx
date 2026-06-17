/**
 * 조직명 수정 모달 — 취소(닫기) 확인 다이얼로그 단위 테스트
 *
 * 회귀 방지 대상: "취소 → 아니요" 시 확인 alert(alert.confirm)이 한 번 더 호출되던 중복 confirm 버그.
 *  - 원인: Popup.dismiss 계약(onCancel 이 false 를 반환해야 닫기 중단)을 어겨,
 *    handleEditClose 가 undefined 반환 → dismiss 가 onOpenChange 호출 →
 *    onOpenChange 가 handleEditClose 를 재호출해 confirm 이 2회 호출됨.
 *  - 수정: handleEditClose 가 거절 시 `return false`, onOpenChange 는 순수 닫기(closeModal).
 *
 * 실 Popup(OrgnzEditModal)을 렌더해 dismiss 계약을 검증하고, useAlert 는 프로젝트 컨벤션대로 mock 한다.
 * 하니스의 OrgnzEditModal 배선(onCancel·onOpenChange)은 OrgnzManageList.tsx 와 1:1 동일해야 한다.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'

import { type TreeDataItem } from '@/shared/components/tree-list'

import type { OrgnzModalType } from '../types'
import { OrgnzEditModal } from './ui/popup/OrgnzEditModal'
import { useOrgnzNameEdit } from './useOrgnzNameEdit'

const mockAlertConfirm = jest.fn()
jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: { confirm: mockAlertConfirm, success: jest.fn(), error: jest.fn() },
  }),
}))

const MODAL_TITLE = '조직명 수정'
const SELECTED_ORGNZ = { id: '1', name: '영업팀' } as TreeDataItem

const Harness = () => {
  const [openModal, setOpenModal] = useState<OrgnzModalType | null>(null)
  const { editOrgnzName, setEditOrgnzName, handleEditOpen, handleEditClose, handleEditConfirm } =
    useOrgnzNameEdit({ selectedOrgnz: SELECTED_ORGNZ, setOpenModal })

  return (
    <>
      <button type="button" onClick={() => handleEditOpen('영업팀')}>
        open-edit
      </button>
      <OrgnzEditModal
        open={openModal === 'edit'}
        onOpenChange={(open) => !open && setOpenModal(null)}
        orgnzName={editOrgnzName}
        onNameChange={setEditOrgnzName}
        onConfirm={handleEditConfirm}
        onCancel={() => handleEditClose()}
      />
    </>
  )
}

const renderHarness = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <Harness />
    </QueryClientProvider>,
  )
}

/** 모달 열기 → 조직명 변경(changed=true) → 취소 클릭(Popup.dismiss 트리거) */
const openEditChangeAndClickCancel = async () => {
  fireEvent.click(screen.getByText('open-edit'))
  const input = screen.getByPlaceholderText('조직명을 입력하세요')
  fireEvent.change(input, { target: { value: '영업팀 수정' } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: '취소' }))
  })
}

describe('useOrgnzNameEdit — 취소 확인 다이얼로그', () => {
  beforeEach(() => {
    mockAlertConfirm.mockReset()
  })

  it('취소 → 아니요: 확인 confirm 은 1회만 호출되고 수정 모달은 유지된다', async () => {
    mockAlertConfirm.mockResolvedValue(false) // 아니요
    renderHarness()
    await openEditChangeAndClickCancel()

    // 버그였다면 onOpenChange 재호출로 confirm 이 2회 호출됨
    expect(mockAlertConfirm).toHaveBeenCalledTimes(1)
    expect(screen.getByText(MODAL_TITLE)).toBeInTheDocument()
  })

  it('취소 → 예: 확인 confirm 은 1회만 호출되고 수정 모달이 닫힌다', async () => {
    mockAlertConfirm.mockResolvedValue(true) // 예
    renderHarness()
    await openEditChangeAndClickCancel()

    expect(mockAlertConfirm).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByText(MODAL_TITLE)).not.toBeInTheDocument())
  })

  it('변경 없이 취소: confirm 없이 즉시 닫힌다', async () => {
    renderHarness()
    fireEvent.click(screen.getByText('open-edit'))
    expect(screen.getByText(MODAL_TITLE)).toBeInTheDocument()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '취소' }))
    })

    expect(mockAlertConfirm).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.queryByText(MODAL_TITLE)).not.toBeInTheDocument())
  })
})
