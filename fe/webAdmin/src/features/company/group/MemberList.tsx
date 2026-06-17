/**
 * 구성원 목록: 툴바·그리드·팝업 통합
 * 상태·비즈니스 로직은 useMemberListPage에 위임
 */
import React from 'react'

import { SelectEventPopup } from '@/entities/event/ui/SelectEventPopup'
import { BulkUploadResultPopup } from '@/shared/components/bulk-upload-result-popup'
import { DataGrid } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { Button } from '@/shared/ui/button'

import { DelegatePermissionPopup } from './delegation/ui/popup/DelegatePermissionPopup'
import { InviteMemberPopup } from './invite/ui/popup/InviteMemberPopup'
import { MemberListToolbar } from './list/ui/MemberListToolbar'
import { MemberEditPopup } from './list/ui/popup/MemberEditPopup'
import { useMemberListPage } from './useMemberListPage'

interface MemberListProps {
  orgnzNo: number
  /** 선택한 조직의 소속 회사 clientNo (구성원 일괄초대 대상 회사) */
  orgnzClientNo?: number
  /** 서비스 운영자(O) 계정일 때만 목록보기 버튼 표시 */
  showListButton?: boolean
  onListViewClick?: () => void
}

const MemberList = ({
  orgnzNo,
  orgnzClientNo,
  showListButton = false,
  onListViewClick,
}: MemberListProps) => {
  const page = useMemberListPage({ orgnzNo, orgnzClientNo })

  return (
    <div className="mt-[60px]">
      <div className="text-title-6">구성원</div>
      <div className="mt-3 flex flex-col">
        <MemberListToolbar
          organizationRoleItems={page.organizationRoleItems}
          selectedOrgnzRoles={page.filters.selectedRoles}
          onSelectedOrgnzRolesChange={page.filters.handleRoleChange}
          membershipStatusItems={page.membershipStatusItems}
          selectedMemberStatuses={page.filters.selectedStatuses}
          onSelectedMemberStatusesChange={page.filters.handleStatusFilterChange}
          searchCriterion={page.filters.searchCriterion}
          onSearchCriterionChange={page.filters.setSearchCriterion}
          searchKeyword={page.filters.keywordInput}
          onSearchKeywordChange={page.filters.handleKeywordChange}
          onSearchSubmit={page.filters.handleSearchSubmit}
          totalCount={page.totalCount}
          onInvite={page.modals.openInviteMemberModal}
          showDelegatePermission={page.currentUserRole === 'R' || page.currentUserRole === 'O'}
          onDelegatePermission={() => page.modals.onPermissionClick('대표권한위임')}
          onExcelDownload={page.handleExcelDownload}
          pageSize={page.filters.pageSize}
          onPageSizeChange={page.filters.handlePageSizeChange}
        />
      </div>
      <div className="min-h-[426px]">
        <DataGrid
          data={page.gridRows}
          columns={page.columns}
          pageable
          sortable
          dataItemKey="userNo"
          pageSize={page.filters.pageSize}
          totalCount={page.totalCount}
          skip={page.skip}
          isLoading={page.isFetching}
          onPageChange={page.filters.handlePageChange}
          bordered
          resizable
          className="h-[426px]"
        >
          <DataGridEmpty type="member" />
        </DataGrid>
      </div>

      {showListButton && onListViewClick && (
        <div className="mt-10 flex justify-center">
          <Button type="button" variant="common" onClick={onListViewClick}>
            목록보기
          </Button>
        </div>
      )}

      {page.modals.activePermission === '대표권한위임' && (
        <DelegatePermissionPopup
          open
          onOpenChange={() => page.modals.closePermission()}
          candidates={page.delegationCandidates}
          candidatesLoading={page.delegationCandidatesLoading}
          confirmPending={page.delegatePending}
          onConfirm={async (userClientNo) => {
            const success = await page.handleDelegateRepresentative(userClientNo)
            if (success) page.modals.closePermission()
          }}
        />
      )}

      <BulkUploadResultPopup
        open={page.modals.openModal === 'resultInvitation'}
        onOpenChange={(isOpen) => !isOpen && page.modals.closeModal()}
        result={page.modals.bulkInviteResult ?? { successCount: 0, failCount: 0, rows: [] }}
        title="구성원 일괄 초대 결과"
        onDownload={
          page.modals.bulkInviteResult?.failListKey
            ? () => page.handleBulkFailDownload(page.modals.bulkInviteResult!.failListKey!)
            : undefined
        }
        isDownloading={page.isBulkFailDownloading}
      />

      <SelectEventPopup
        open={page.modals.openSelectEventPopup}
        progressStatusCheckboxLimit="partial"
        onOpenChange={(isOpen) => {
          if (!isOpen) page.modals.setOpenSelectEventPopup(false)
        }}
        checkedStatus={page.modals.checkedStatus}
        onStatusChange={page.modals.handleStatusChange}
        onReset={page.handleSelectEventPopupReset}
        onSearchRequest={page.handleSearchRequest}
        eventList={page.eventList}
        eventTotalCount={page.eventListTotalCount}
        gridSkip={page.eventListGridSkip}
        onGridPageChange={page.handleEventListGridPageChange}
        onSelectEvent={page.modals.handleSelectEvent}
      />

      {page.modals.activePermission === '정보수정' && (
        <MemberEditPopup
          open
          onOpenChange={page.modals.closePermission}
          onConfirm={page.handleMemberEditConfirm}
          confirmDisabled={page.updateMemberPending}
          detailLoading={page.isEditDetailFetching && !page.editDetail}
          form={page.modals.editForm}
          selectedAuthRole={page.editDetail?.userRole ?? page.editTargetRow?.userRole}
        />
      )}

      <InviteMemberPopup
        open={page.modals.openModal === 'inviteMember'}
        onOpenChange={(isOpen) => {
          if (!isOpen) page.modals.closeModal()
        }}
        onConfirm={page.handleInviteConfirm}
        onPackageConfirm={page.modals.onBulkInviteSuccess}
        confirmDisabled={page.sendInvitePending}
        form={page.modals.inviteForm}
        onOpenSelectEvent={() => page.modals.setOpenSelectEventPopup(true)}
        onClearSelectEvent={page.modals.handleClearSelectEvent}
        targetClientNo={orgnzClientNo}
      />
    </div>
  )
}

MemberList.displayName = 'MemberList'

export const MemberListMemo = React.memo(MemberList)
MemberListMemo.displayName = 'MemberListMemo'
