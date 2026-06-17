import type { EventSearchRequest } from '@repo/api/event'
import type { MemberItem, UpdateUserRequest } from '@repo/api/member'
import { useCodeList } from '@repo/common-code'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { useGetUserDetail } from '@/entities/company/group/useGetUserDetail'
import { useMemberList } from '@/entities/company/group/useMemberList'
import type { EventStatusFilterKey } from '@/entities/event/eventStatusFilter'
import {
  buildSelectEventPopupSearchRequest,
  selectEventPopupListBase,
} from '@/entities/event/selectEventPopupSearch'
import { useGetEventList } from '@/entities/event/useGetEventList'
import { useDelegatePermissionSearch } from '@/features/company/group/delegation/useDelegatePermissionSearch'
import { useUpdateRepresentativeDelegation } from '@/features/company/group/delegation/useUpdateRepresentativeDelegation'
import { useExcelMemberList } from '@/features/company/group/invite/useExcelMemberList'
import { useGroupInviteMember } from '@/features/company/group/invite/useGroupInviteMember'
import {
  calcPermissionsWidth,
  type MemberPermissionAction,
  resolveMemberRowActions,
} from '@/features/company/group/memberList.utils'
import { useGridPageProps } from '@/shared/hooks/use-grid-page-props'
import { useDownloadBulkFailList } from '@/shared/hooks/useDownloadBulkFailList'

import { mapUserDetailToMemberEditForm } from './list/mapUserDetailToMemberEditForm'
import { useMemberListFilters } from './list/useMemberListFilters'
import { useMemberListModals } from './list/useMemberListModals'
import { useMemberRowActions } from './list/useMemberRowActions'
import { useUpdateMember } from './list/useUpdateMember'
import { getMemberListColumns } from './MemberListColumns'

export const useMemberListPage = ({
  orgnzNo,
  orgnzClientNo,
}: {
  orgnzNo: number
  orgnzClientNo?: number
}) => {
  const { list: orgnzRoleOptions } = useCodeList('ROLE', true)
  const { map: membershipStatus, list: membershipStatusRaw } = useCodeList('MEMBERSHIP_STATUS')

  const organizationRoleItems = useMemo(
    () => [{ value: '전체', label: '전체' }, ...orgnzRoleOptions],
    [orgnzRoleOptions]
  )
  const membershipStatusItems = useMemo(
    () => [{ value: '전체', label: '전체' }, ...membershipStatusRaw],
    [membershipStatusRaw]
  )

  const filters = useMemberListFilters()
  const modals = useMemberListModals()

  const clientNo = useAuthStore((s) => s.currentClient?.clientNo)
  const currentUserRole = useAuthStore((s) => s.user?.userRole)

  const [eventListFetchRequested, setEventListFetchRequested] = useState(false)
  const [eventListSearchParams, setEventListSearchParams] = useState<EventSearchRequest>(() =>
    selectEventPopupListBase(orgnzClientNo, true)
  )

  const { data: eventListData } = useGetEventList(
    clientNo,
    eventListSearchParams,
    Boolean(clientNo && eventListFetchRequested)
  )
  const eventList = eventListData?.list ?? []
  const eventListTotalCount = eventListData?.totalCount ?? 0
  const { gridSkip: eventListGridSkip, onGridPageChange: handleEventListGridPageChange } =
    useGridPageProps(eventListSearchParams, setEventListSearchParams)

  useEffect(() => {
    if (!modals.openSelectEventPopup) return
    setEventListFetchRequested(true)
    setEventListSearchParams(selectEventPopupListBase(orgnzClientNo, true))
  }, [modals.openSelectEventPopup, orgnzClientNo])

  const delegationPopupOpen = modals.activePermission === '대표권한위임'
  const { candidates: delegationCandidates, isLoading: delegationCandidatesLoading } =
    useDelegatePermissionSearch({
      clientNo: orgnzClientNo ?? clientNo,
      enabled: delegationPopupOpen,
    })
  const { handleDelegate, isPending: delegatePending } = useUpdateRepresentativeDelegation()

  const {
    handleProcessLeave,
    handleCancelLeave,
    handleReinvite,
    handleCancelInvite,
    isPending: rowActionPending,
  } = useMemberRowActions()
  const { handleUpdateMember, isPending: updateMemberPending } = useUpdateMember()

  const { handleInvite, isPending: sendInvitePending } = useGroupInviteMember(
    { orgnzNo },
    modals.onInviteSuccess
  )

  const { data, isFetching } = useMemberList(
    {
      orgnzNo,
      pageNum: filters.pageNum,
      pageSize: filters.pageSize,
      userRoleList: filters.orgnzRoleFilter.length > 0 ? filters.orgnzRoleFilter : undefined,
      membershipStatusList:
        filters.joinStatusFilter.length > 0 ? filters.joinStatusFilter : undefined,
      ...filters.searchParams,
    },
    filters.searchSeq
  )

  const totalCount = data?.totalCount ?? 0
  const gridRows = useMemo(() => data?.list ?? [], [data?.list])

  const permissionsWidth = useMemo(() => {
    if (!gridRows.length) return 150
    return Math.max(...gridRows.map((m) => calcPermissionsWidth(resolveMemberRowActions(m))))
  }, [gridRows])

  const skip = (filters.pageNum - 1) * filters.pageSize

  const [editTargetRow, setEditTargetRow] = useState<MemberItem | null>(null)
  const editPopupOpen = modals.activePermission === '정보수정'
  const { data: editDetail, isFetching: isEditDetailFetching } = useGetUserDetail(
    editTargetRow?.userClientNo,
    editPopupOpen
  )

  const { editForm } = modals

  /** getUserDetail 응답(마스킹 해제 후 재조회 포함) → 수정 폼 동기화 — CompanyForm initialData 패턴 */
  useEffect(() => {
    if (!editDetail) return
    editForm.reset(mapUserDetailToMemberEditForm(editDetail))
    void editForm.trigger()
  }, [editDetail, editForm])

  useEffect(() => {
    if (!editPopupOpen) setEditTargetRow(null)
  }, [editPopupOpen])

  const handlePermissionClick = useCallback(
    (permission: MemberPermissionAction, row: MemberItem) => {
      switch (permission) {
        case '정보수정':
          setEditTargetRow(row)
          modals.onPermissionClick('정보수정')
          return
        case '탈퇴':
          void handleProcessLeave(row.userClientNo)
          return
        case '탈퇴신청철회':
          void handleCancelLeave(row.userClientNo)
          return
        case '재초대':
          void handleReinvite(row.userClientNo)
          return
        case '초대철회':
          void handleCancelInvite(row.userClientNo)
          return
      }
    },
    [modals, handleProcessLeave, handleCancelLeave, handleReinvite, handleCancelInvite]
  )

  const columns = useMemo(
    () =>
      getMemberListColumns(
        handlePermissionClick,
        membershipStatus,
        rowActionPending || updateMemberPending,
        permissionsWidth
      ),
    [
      handlePermissionClick,
      membershipStatus,
      rowActionPending,
      updateMemberPending,
      permissionsWidth,
    ]
  )

  const { closePermission } = modals
  const handleMemberEditConfirm = useCallback(async () => {
    if (!editTargetRow) return
    const valid = await editForm.trigger()
    if (!valid) return
    const values = editForm.getValues()
    await handleUpdateMember(
      {
        userClientNo: editTargetRow.userClientNo,
        userName: values.userName,
        gender: values.gender,
        userRole: values.userRole as UpdateUserRequest['userRole'],
        orgnzNo,
        officePosition: values.officePosition,
        officeDuty: values.officeDuty,
      },
      closePermission
    )
  }, [editTargetRow, editForm, closePermission, handleUpdateMember, orgnzNo])

  const handleInviteConfirm = useCallback(
    () => modals.handleInviteConfirm(handleInvite),
    [modals, handleInvite]
  )

  const { handleDownload: handleBulkFailDownload, isDownloading: isBulkFailDownloading } =
    useDownloadBulkFailList('구성원_일괄초대_실패내역.xlsx')

  const { handleExcelDownload } = useExcelMemberList({
    orgnzNo,
    orgnzRoleFilter: filters.orgnzRoleFilter,
    joinStatusFilter: filters.joinStatusFilter,
    searchParams: filters.searchParams,
    targetClientNo: orgnzClientNo,
  })

  const handleSelectEventPopupReset = useCallback(() => {
    setEventListSearchParams(selectEventPopupListBase(orgnzClientNo, true))
    modals.handleReset()
  }, [modals, orgnzClientNo])

  const handleSearchRequest = useCallback(
    (
      keyword: string,
      keywordSelect: string,
      status: EventStatusFilterKey[],
      startDate?: Date,
      endDate?: Date
    ) => {
      setEventListSearchParams(
        buildSelectEventPopupSearchRequest(
          keyword,
          keywordSelect,
          status,
          orgnzClientNo,
          startDate,
          endDate,
          true
        )
      )
    },
    [orgnzClientNo]
  )

  return {
    filters,
    modals,
    organizationRoleItems,
    membershipStatusItems,
    currentUserRole,
    totalCount,
    gridRows,
    columns,
    skip,
    isFetching,
    editTargetRow,
    editDetail,
    isEditDetailFetching,
    eventList,
    eventListTotalCount,
    eventListGridSkip,
    handleEventListGridPageChange,
    delegationCandidates,
    delegationCandidatesLoading,
    handleDelegateRepresentative: handleDelegate,
    delegatePending,
    handleMemberEditConfirm,
    handleInviteConfirm,
    handleBulkFailDownload,
    isBulkFailDownloading,
    handleExcelDownload,
    sendInvitePending,
    updateMemberPending,
    handleSelectEventPopupReset,
    handleSearchRequest,
  }
}
