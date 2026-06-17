/**
 * MemberList 팝업·폼 상태 통합 훅
 * FSD COMPONENT-GUIDE: 모달 열림/닫힘, 폼 등 UI 조작 상태는 루트 훅에서 관리
 */
import { zodResolver } from '@hookform/resolvers/zod'
import type { EventListItem } from '@repo/api/event'
import type { BulkInviteUploadResponse } from '@repo/api/user-file'
import { useCallback, useState } from 'react'
import { useForm } from 'react-hook-form'

import type { EventStatusFilterKey } from '@/entities/event/eventStatusFilter'
import {
  type InviteMemberFormData,
  inviteMemberFormSchema,
} from '@/features/company/group/inviteMemberSchema'
import {
  type MemberEditFormData,
  memberEditFormSchema,
} from '@/features/company/group/list/memberEditSchema'
import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'

import type { InviteResult, MemberListModalType } from '../types'
export const useMemberListModals = () => {
  const [activePermission, setActivePermission] = useState<string | null>(null)
  const [openModal, setOpenModal] = useState<MemberListModalType>(null)
  const [openSelectEventPopup, setOpenSelectEventPopup] = useState(false)
  /** 일괄 초대 결과 — 결과 모달 닫히면 null 로 초기화 (이전 값 잔존 방지) */
  const [bulkInviteResult, setBulkInviteResult] = useState<BulkUploadResultSummary | null>(null)
  const [checkedStatus, setCheckedStatus] = useState<EventStatusFilterKey[]>([])

  const inviteForm = useForm<InviteMemberFormData>({
    resolver: zodResolver(inviteMemberFormSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      userName: '',
      mobileNo: '',
      userRole: '',
      orgnzNo: '',
      officePosition: '',
      officeDuty: '',
      eventTitle: '',
      eventCode: '',
      eventNo: undefined,
      eventRole: '',
      eventNickname: '',
    },
  })

  const editForm = useForm<MemberEditFormData>({
    resolver: zodResolver(memberEditFormSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      userName: '',
      mobileNo: '',
      gender: '',
      userRole: '',
      orgnzName: '',
      officePosition: '',
      officeDuty: '',
    },
  })

  /** 모달을 닫고 행사 선택 팝업 + 일괄 초대 결과 상태도 초기화 */
  const closeModal = useCallback(() => {
    setOpenModal(null)
    setOpenSelectEventPopup(false)
    setBulkInviteResult(null)
  }, [])

  /** 구성원 초대 모달 열기: 이전 입력값·검증 에러를 초기화한 뒤 오픈
   *  (취소/X로 닫은 뒤 재오픈 시 이전 작성 항목이 남지 않도록 reset) */
  const openInviteMemberModal = useCallback(() => {
    inviteForm.reset()
    setOpenModal('inviteMember')
  }, [inviteForm])

  /** 권한 팝업 닫기 */
  const closePermission = useCallback(() => setActivePermission(null), [])

  /** 그리드 행의 권한 버튼 클릭 → 해당 권한 팝업 열기 */
  const onPermissionClick = useCallback((permission: string) => {
    setActivePermission(permission)
  }, [])

  /**
   * 단건 초대 API 성공 후 콜백 (useGroupInviteMember의 onSuccess로 전달).
   * 폼 초기화 후 초대 모달을 닫는다 (alert는 useGroupInviteMember에서 처리).
   */
  const onInviteSuccess = useCallback(
    (_result: InviteResult) => {
      inviteForm.reset()
      setOpenModal(null)
    },
    [inviteForm]
  )

  /**
   * 일괄 초대 업로드 성공 후 콜백.
   * 결과 데이터를 저장하고 결과 팝업을 연다.
   */
  const onBulkInviteSuccess = useCallback((result: BulkInviteUploadResponse) => {
    setBulkInviteResult({
      successCount: result.successCount,
      failCount: result.failCount,
      rows: (result.failRowList ?? []).map((row) => ({
        sheetName: row.sheetName,
        rowNumber: row.rowNumber,
        columnName: row.columnName,
        inputValue: row.inputValue,
        failReason: row.failReason,
      })),
      failListKey: result.redisKey,
    })
    setOpenModal('resultInvitation')
  }, [])

  /**
   * 초대 확인 버튼 핸들러.
   * 폼 유효성 검사 후 외부에서 주입받은 doInvite(handleInvite)를 실행한다.
   */
  const handleInviteConfirm = useCallback(
    async (doInvite: (values: InviteMemberFormData) => Promise<unknown>) => {
      const valid = await inviteForm.trigger()
      if (!valid) return
      await doInvite(inviteForm.getValues())
    },
    [inviteForm]
  )

  /** 행사 선택 팝업에서 행사를 선택하면 초대 폼에 행사 정보를 주입하고 팝업을 닫는다 */
  const handleSelectEvent = useCallback(
    (event: EventListItem) => {
      inviteForm.setValue('eventTitle', event.eventTitle)
      inviteForm.setValue('eventCode', event.eventCode)
      inviteForm.setValue('eventNo', event.eventNo)
      setOpenSelectEventPopup(false)
    },
    [inviteForm]
  )

  const handleClearSelectEvent = useCallback(() => {
    inviteForm.setValue('eventTitle', '')
    inviteForm.setValue('eventCode', '')
    inviteForm.setValue('eventNo', undefined)
    inviteForm.setValue('eventNickname', '')
    inviteForm.setValue('eventRole', '')
    inviteForm.clearErrors('eventRole')
  }, [inviteForm])

  /** 행사 진행 상태 체크박스 토글 — 'all' 선택 시 하위 항목 전체 연동 */
  const handleStatusChange = useCallback((key: EventStatusFilterKey, checked: boolean) => {
    setCheckedStatus((prev) => {
      let next: EventStatusFilterKey[] = []
      if (key === 'all') {
        next = checked ? ['all', 'P', 'IP'] : []
      } else {
        next = checked
          ? [...prev.filter((v) => v !== 'all'), key]
          : prev.filter((v) => v !== key && v !== 'all')
        const allSelected = (['P', 'IP'] as EventStatusFilterKey[]).every((s) => next.includes(s))
        if (allSelected) next = ['all', 'P', 'IP']
      }
      return next
    })
  }, [])

  /** 행사 검색 필터(상태) 전체 초기화 */
  const handleReset = useCallback(() => {
    setCheckedStatus([])
  }, [])

  return {
    activePermission,
    openModal,
    openSelectEventPopup,
    bulkInviteResult,
    checkedStatus,
    inviteForm,
    editForm,
    setOpenModal,
    openInviteMemberModal,
    setOpenSelectEventPopup,
    closeModal,
    closePermission,
    onPermissionClick,
    onInviteSuccess,
    onBulkInviteSuccess,
    handleInviteConfirm,
    handleSelectEvent,
    handleClearSelectEvent,
    handleStatusChange,
    handleReset,
  }
}
