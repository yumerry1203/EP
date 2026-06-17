import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { usePermissions } from '@/entities/auth/usePermissions'
import { useOrgnzDetail } from '@/entities/company/orgnz/useOrgnzDetail'
import { useScopedOrgnzTree } from '@/features/company/useScopedOrgnzTree'
import { BulkUploadResultPopup } from '@/shared/components/bulk-upload-result-popup'
import { SelectBox } from '@/shared/components/combobox'
import { type TreeDataItem, TreeList } from '@/shared/components/tree-list'
import { PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { NotificationUserIcon } from '@/shared/ui/icons'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

import { OrgnzProgressModal } from './excel/ui/popup/OrgnzProgressModal'
import { OrgnzUploadModal } from './excel/ui/popup/OrgnzUploadModal'
import { useOrgnzExcel } from './excel/useOrgnzExcel'
import { OrgnzMoveModal } from './member-move/ui/popup/OrgnzMoveModal'
import { OrgnzViewMembersModal } from './member-move/ui/popup/OrgnzViewMembersModal'
import { useOrgnzMemberMove } from './member-move/useOrgnzMemberMove'
import { OrgnzEditModal } from './name-edit/ui/popup/OrgnzEditModal'
import { useOrgnzNameEdit } from './name-edit/useOrgnzNameEdit'
import { OrgnzMemberTable } from './OrgnzMemberTable'
import { useOrgnzDelete } from './useOrgnzDelete'
import { useOrgnzManageModals } from './useOrgnzManageModals'
import { useOrgnzMemberPanel } from './useOrgnzMemberPanel'

type OrgnzManageListProps = {
  /** OWNER가 회사를 선택한 경우에만 전달 — `getOrgnzTree` 요청 body의 `targetClientNo` */
  requestClientNo?: number
  /** OWNER 회사 선택 시 좌측 상단 표시용 (없으면 currentClient·기본문구) */
  selectedCompanyName?: string
}

export const OrgnzManageList = ({
  requestClientNo,
  selectedCompanyName,
}: OrgnzManageListProps = {}) => {
  const currentClient = useAuthStore((s) => s.currentClient)
  const { hasRole } = usePermissions()
  const { treeData, countMap, isLoading: treeLoading } = useScopedOrgnzTree(requestClientNo)
  const listTitle = selectedCompanyName || currentClient?.clientName || '조직명'

  // 조직 엑셀 업로드·다운로드 대상 회사: OWNER=선택한 회사(requestClientNo), 그 외=본인 회사
  const targetClientNo = hasRole('O') ? requestClientNo : currentClient?.clientNo

  const {
    openModal,
    setOpenModal,
    selectedOrgnz,
    setSelectedOrgnz,
    selectedMoveOrgnz,
    setSelectedMoveOrgnz,
    closeModal,
  } = useOrgnzManageModals()

  const {
    editOrgnzName,
    setEditOrgnzName,
    handleEditOpen,
    handleEditClose,
    handleEditConfirm,
  } = useOrgnzNameEdit({ selectedOrgnz, setOpenModal })

  const { handleDelete } = useOrgnzDelete({ selectedOrgnz, setSelectedOrgnz })

  const { handleMoveConfirm, handleMoveCancel } = useOrgnzMemberMove({
    selectedOrgnz,
    selectedMoveOrgnz,
    setOpenModal,
    setSelectedMoveOrgnz,
  })

  const {
    uploadedFile,
    setUploadedFile,
    uploadResult,
    uploadProgress,
    handleUpload,
    handleProgressCancel,
    handleResultClose,
    handleExcelDownload,
    isDownloadingExcel,
    handleDownloadOrgnzTemplate,
    isDownloadingOrgnzTemplate,
    handleDownloadFailList,
    isDownloadingFailListExcel,
  } = useOrgnzExcel({ setOpenModal, targetClientNo })

  const [, startTransition] = useTransition()

  const handleOrgnzSelect = useCallback(
    (item: TreeDataItem | undefined) => {
      startTransition(() => {
        setSelectedOrgnz(item)
      })
    },
    [setSelectedOrgnz],
  )

  const selectedOrgnzNo = selectedOrgnz ? Number(selectedOrgnz.id) : null
  const { data: detail, isLoading: detailLoading } = useOrgnzDetail(selectedOrgnzNo)

  const {
    pageSize,
    tableSkip,
    totalCount,
    members,
    selectedMemberIds,
    setSelectedMemberIds,
    selectedIdsSet,
    membersFetching,
    handleGridPageChange,
    handlePageSizeChange,
  } = useOrgnzMemberPanel({ selectedOrgnzNo, selectedOrgnzId: selectedOrgnz?.id })

  /** 조직 이동 모달을 유지한 채 겹쳐 띄움 */
  const [viewMembersOpen, setViewMembersOpen] = useState(false)

  useEffect(() => {
    if (openModal !== 'moveOrgnz') setViewMembersOpen(false)
  }, [openModal])

  const viewMembers = useMemo(
    () =>
      members
        .filter((m) => selectedIdsSet.has(String(m.userClientNo)))
        .map((m) => ({
          id: String(m.userClientNo),
          userCode: m.userCode,
          userName: m.userName,
          officePosition: m.officePosition,
          officeDuty: m.officeDuty,
        })),
    [members, selectedIdsSet]
  )

  const renderOrgnzTreeItem = useCallback(
    ({ item, isSelected }: { item: TreeDataItem; isSelected: boolean }) => (
      <div className="flex items-center flex-1 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <Tooltip delayDuration={200} className="block w-full min-w-0">
            <TooltipTrigger asChild>
              <span className={cn('block min-w-0 w-full truncate text-body-1 text-gray-3', isSelected && 'text-primary-foreground')}>
                {item.name}
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-[360px] break-words !p-4">
              {item.name}
            </TooltipContent>
          </Tooltip>
        </div>
        <span
          className={cn(
            'text-title-8 ml-2 shrink-0 flex items-center',
            isSelected ? 'text-primary-foreground' : 'text-primary-100'
          )}
        >
          <NotificationUserIcon
            className={cn('w-8 h-8 text-point-gray', isSelected && 'text-primary-foreground')}
          />
          {countMap[item.id] ?? 0}
        </span>
      </div>
    ),
    [countMap]
  )

  return (
    <div className="flex gap-4 overflow-hidden">
      <div className="flex flex-col flex-1 border border-input rounded-xl overflow-hidden">
        <div className="flex justify-between items-center gap-1 border-b border-input px-6 py-5">
          <div className="flex-1 min-w-0">
            <Tooltip delayDuration={200} className="block w-full min-w-0">
              <TooltipTrigger asChild>
                <span className="block min-w-0 w-full truncate text-title-6">{listTitle}</span>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[360px] break-words !p-4">
                {listTitle}
              </TooltipContent>
            </Tooltip>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button
              variant="muted"
              size="default"
              aria-label="엑셀 다운로드"
              onClick={handleExcelDownload}
              disabled={isDownloadingExcel}
            >
              <img src="/images/common/icon_download.svg" alt="" className="w-5 h-5 mr-1" />
              엑셀 다운로드
            </Button>
            <Button variant="secondary" size="default" onClick={() => setOpenModal('upload')}>
              조직 일괄 업로드
            </Button>
          </div>
        </div>
        <div className="min-h-[560px] overflow-y-auto">
          {treeLoading ? (
            <div className="h-full flex flex-col items-center justify-center bg-muted py-10">
              <div className="text-body-1 text-gray-1">조직 목록을 불러오는 중...</div>
            </div>
          ) : treeData.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center bg-muted space-y-1">
              <div className="text-body-1 text-gray-1">아직 등록된 조직이 없습니다.</div>
              <div className="text-body-5 text-gray-1 flex items-center justify-center gap-2">
                <div className="rounded-sm px-3 py-1 bg-point-gray text-body-6 text-white">
                  조직 일괄 업로드
                </div>
                <span className="text-body-1 text-gray-1">버튼을 눌러 첫 조직을 등록해 주세요.</span>
              </div>
            </div>
          ) : (
            <TreeList
              data={treeData}
              onSelectChange={handleOrgnzSelect}
              renderItem={renderOrgnzTreeItem}
            />
          )}
        </div>
      </div>

      <div className="flex flex-col flex-1 w-[632px] border border-input rounded-xl p-6 pb-8">
        <div className="h-auto">
          <div className="flex items-start justify-between">
            <div className="inline-flex items-center gap-2 bg-muted px-5 py-2.5 rounded-full text-body-4">
              <span className="text-gray-1">조직코드</span>
              {detail?.orgnzCode && (
                <span className="text-gray-3">{detail.orgnzCode}</span>
              )}
            </div>
            {detail && (
              <div className="flex gap-2">
                <Button
                  variant="muted"
                  size="default"
                  onClick={() => handleEditOpen(detail?.orgnzName ?? '')}
                  disabled={!selectedOrgnz}
                  aria-label="조직명 수정"
                >
                  <img src="/images/common/icon_pencil.svg" alt="" className="w-4 h-4 mr-1" />
                  <span className="text-gray-2">수정</span>
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="muted"
                      size="default"
                      disabled={!selectedOrgnz}
                      onClick={() =>
                        handleDelete(countMap[selectedOrgnz?.id ?? ''] ?? 0)
                      }
                      aria-label="조직 삭제"
                    >
                      <img src="/images/common/icon_trash.svg" alt="" className="w-5 h-5 mr-1" />
                      <span className="text-gray-2">삭제</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>조직 삭제</TooltipContent>
                </Tooltip>
              </div>
            )}
          </div>
          <div className="mt-4">
            <Tooltip delayDuration={200} className="block w-full min-w-0">
              <TooltipTrigger asChild>
                <span className="block min-w-0 w-full truncate text-title-3">
                  {detailLoading && selectedOrgnz
                    ? '로딩 중...'
                    : (detail?.orgnzName ?? selectedOrgnz?.name ?? '조직을 선택해 주세요.')}
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[360px] break-words !p-4">
                {detailLoading && selectedOrgnz
                  ? '로딩 중...'
                  : (detail?.orgnzName ?? selectedOrgnz?.name ?? '조직을 선택해 주세요.')}
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="flex items-end justify-between mt-6 mb-4">
            <span className="text-body-4 text-gray-3">
              조회결과 <span className="text-primary-100">{totalCount}</span>건
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="common"
                size="default"
                onClick={() => setOpenModal('moveOrgnz')}
                disabled={!selectedOrgnz || selectedMemberIds.length === 0}
              >
                구성원 조직 이동
              </Button>
              <SelectBox
                items={PAGE_SIZE_OPTIONS}
                value={String(pageSize)}
                onChange={handlePageSizeChange}
                width="w-40"
                size="sm"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-1 min-h-0">
          <OrgnzMemberTable
            pageSize={pageSize}
            skip={tableSkip}
            totalCount={totalCount}
            members={members}
            selectedIds={selectedIdsSet}
            onSelectedIdsChange={setSelectedMemberIds}
            onPageChange={handleGridPageChange}
            isLoading={membersFetching}
          />
        </div>
      </div>

      <OrgnzUploadModal
        open={openModal === 'upload'}
        onOpenChange={(open) => !open && closeModal()}
        uploadedFile={uploadedFile}
        onFileChange={setUploadedFile}
        onUpload={handleUpload}
        onCancel={() => setUploadedFile(null)}
        onDownloadTemplate={handleDownloadOrgnzTemplate}
        isDownloadingTemplate={isDownloadingOrgnzTemplate}
      />

      <OrgnzProgressModal
        open={openModal === 'progress'}
        onOpenChange={(open) => !open && closeModal()}
        progress={uploadProgress}
        onCancel={handleProgressCancel}
      />

      <BulkUploadResultPopup
        open={openModal === 'result'}
        onOpenChange={(open) => {
          if (!open) handleResultClose()
        }}
        result={uploadResult ?? { successCount: 0, failCount: 0, rows: [] }}
        title="조직 일괄 등록 결과"
        onDownload={uploadResult?.failListKey ? handleDownloadFailList : undefined}
        isDownloading={isDownloadingFailListExcel}
      />

      <OrgnzEditModal
        open={openModal === 'edit'}
        onOpenChange={(open) => !open && closeModal()}
        orgnzName={editOrgnzName}
        onNameChange={setEditOrgnzName}
        onConfirm={handleEditConfirm}
        onCancel={() => handleEditClose()}
      />

      <OrgnzMoveModal
        open={openModal === 'moveOrgnz'}
        onOpenChange={(open) => !open && handleMoveCancel()}
        orgnzTreeData={treeData}
        selectedMoveOrgnz={selectedMoveOrgnz}
        onSelectMoveOrgnz={setSelectedMoveOrgnz}
        selectedMemberCount={selectedMemberIds.length}
        renderItem={renderOrgnzTreeItem}
        onViewMembers={() => setViewMembersOpen(true)}
        onConfirm={() => handleMoveConfirm(selectedMemberIds)}
        onCancel={handleMoveCancel}
      />

      <OrgnzViewMembersModal
        open={viewMembersOpen}
        onOpenChange={(open) => !open && setViewMembersOpen(false)}
        members={viewMembers}
        onRemoveMember={(id) => setSelectedMemberIds((prev) => prev.filter((x) => x !== id))}
        onConfirm={() => setViewMembersOpen(false)}
      />
    </div>
  )
}

OrgnzManageList.displayName = 'OrgnzManageList'
