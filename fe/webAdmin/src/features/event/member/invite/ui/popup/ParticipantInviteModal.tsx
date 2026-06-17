import type { EventRole } from '@repo/api/event-participant'
import { useCodeList } from '@repo/common-code'
import { CalendarDays } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { BulkUploadResultPopup } from '@/shared/components/bulk-upload-result-popup'
import { SelectBox } from '@/shared/components/combobox'
import { ExcelUploadField } from '@/shared/components/excel-upload-field'
import { useDownloadBulkFailList } from '@/shared/hooks/useDownloadBulkFailList'
import { formatDate } from '@/shared/lib/format'
import { validateXlsxFile } from '@/shared/lib/validateXlsxFile'
import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'
import { Input } from '@/shared/ui/input'
import { Popup } from '@/shared/ui/popup'
import { RadioCardGroup } from '@/shared/ui/radio-card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { Tooltip, TooltipContent } from '@/shared/ui/tooltip'

import { useEventParticipantBulkInvite } from '../../useEventParticipantBulkInvite'
import { useEventParticipantInvite } from '../../useEventParticipantInvite'
import { useParticipantInviteTemplate } from '../../useParticipantInviteTemplate'
type InviteTab = 'individual' | 'bulk'

interface ParticipantInviteModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventCode: string
}

const INVITE_TABS: Array<{ value: InviteTab; label: string }> = [
  { value: 'individual', label: '개별초대' },
  { value: 'bulk', label: '일괄초대' },
]
const DEADLINE_DAY_OPTIONS = Array.from({ length: 10 }, (_, index) => {
  const value = String(index + 1)
  return { value, label: `${value}일` }
})

const addDays = (date: Date, days: number) => {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export const ParticipantInviteModal = ({
  open,
  onOpenChange,
  eventCode,
}: ParticipantInviteModalProps) => {
  const { list: eventRoleOptions } = useCodeList('EVENT_ROLE', true)
  const { inviteParticipant, isInviting } = useEventParticipantInvite()
  const { uploadBulkInvite, isUploadingBulkInvite } = useEventParticipantBulkInvite()
  const { handleDownload: handleBulkFailDownload, isDownloading: isBulkFailDownloading } =
    useDownloadBulkFailList('참가자_일괄초대_실패내역.xlsx')
  const { handleDownloadTemplate, isDownloadingTemplate } = useParticipantInviteTemplate(eventCode)
  const [activeTab, setActiveTab] = useState<InviteTab>('individual')
  const [deadlineDays, setDeadlineDays] = useState('7')
  const [memberCode, setMemberCode] = useState('')
  const [memberName, setMemberName] = useState('')
  const [eventRole, setEventRole] = useState<EventRole>('P')
  const [eventNickname, setEventNickname] = useState('')
  const [bulkFile, setBulkFile] = useState<File | null>(null)
  const [bulkFileError, setBulkFileError] = useState('')
  /** 일괄 초대 결과 — `success === false` (1건 이상 실패) 시 공통 실패목록 modal 노출 */
  const [bulkResult, setBulkResult] = useState<BulkUploadResultSummary | null>(null)

  const inviteDeadlineLabel = useMemo(
    () => formatDate.dottedDate(addDays(new Date(), Number(deadlineDays))),
    [deadlineDays]
  )

  const canInvite =
    memberCode.trim().length > 0 &&
    memberName.trim().length > 0
  const canBulkSubmit = bulkFile != null && bulkFileError.length === 0

  useEffect(() => {
    if (!open) return
    setActiveTab('individual')
    setEventRole('P')
  }, [open])

  const resetIndividualForm = () => {
    setMemberCode('')
    setMemberName('')
    setEventRole('P')
    setEventNickname('')
  }
  const resetBulkForm = () => {
    setBulkFile(null)
    setBulkFileError('')
  }

  const handleCancel = () => {
    resetIndividualForm()
    resetBulkForm()
    onOpenChange(false)
  }

  const handleConfirm = async () => {
    if (!eventCode) return
    if (activeTab === 'individual' && !canInvite) return
    if (activeTab === 'bulk' && !canBulkSubmit) return
    const inviteDeadlineDate = formatDate.toYYYYMMDD(addDays(new Date(), Number(deadlineDays)))
    if (activeTab === 'individual') {
      const trimmedNickname = eventNickname.trim()
      const completed = await inviteParticipant({
        eventCode,
        userCode: memberCode.trim(),
        userName: memberName.trim(),
        eventRole,
        inviteDeadlineDate,
        ...(trimmedNickname ? { nickname: trimmedNickname } : {}),
      })
      if (!completed) return
    } else if (activeTab === 'bulk' && bulkFile) {
      const outcome = await uploadBulkInvite({
        file: bulkFile,
        eventCode,
        inviteDeadlineDate,
      })
      // 부분 실패 시 결과 모달 노출 + 초대 모달 유지 (사용자가 실패 내역 확인 후 재시도 가능)
      if (outcome.failed) setBulkResult(outcome.failed)
      if (!outcome.completed) return
    }
    resetIndividualForm()
    resetBulkForm()
    onOpenChange(false)
  }

  const handleBulkFilesChange = (files: File[]) => {
    const file = files[0]
    if (!file) {
      setBulkFile(null)
      setBulkFileError('')
      return
    }

    setBulkFile(file)
    setBulkFileError(validateXlsxFile(file) ?? '')
  }

  return (
    <>
      <Popup
        open={open}
        onOpenChange={onOpenChange}
        title={activeTab === 'bulk' ? '참가자 일괄 초대' : '참가자 초대'}
        size="sm"
        cancelText="취소"
        confirmText={activeTab === 'bulk' ? '등록' : '초대'}
        onCancel={handleCancel}
        onConfirm={handleConfirm}
        confirmDisabled={
          (activeTab === 'individual' ? !canInvite : !canBulkSubmit) ||
          isInviting ||
          isUploadingBulkInvite
        }
      >
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as InviteTab)}>
          <TabsList className="sticky -top-1 z-sticky bg-white">
            {INVITE_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="individual">
            <div className="pt-6 space-y-6">
              <div>
                <div className="text-body-1 mb-2 flex items-center gap-1">
                  초대 마감 기한
                  <Tooltip>
                    <TooltipContent className="max-w-[320px]" side="bottom" align="start">
                      초대 마감 기한은 초대일로부터 1~10일 내에서 설정 가능합니다. (기본 7일 설정)
                    </TooltipContent>
                  </Tooltip>
                </div>
                <div className="flex gap-2">
                  <SelectBox
                    items={DEADLINE_DAY_OPTIONS}
                    value={deadlineDays}
                    onChange={setDeadlineDays}
                    width="w-24"
                    className="whitespace-nowrap"
                  />
                  <div className="flex-1 rounded-sm border border-border bg-muted px-3 text-body-4 text-gray-3 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-gray-2" />
                    <span>{inviteDeadlineLabel}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="text-body-1">구성원 정보</div>
                <div>
                  <div className="text-body-4 mb-2">구성원 코드</div>
                  <Input
                    value={memberCode}
                    onChange={(e) => setMemberCode(e.target.value)}
                    placeholder="구성원 코드를 입력해 주세요."
                  />
                </div>
                <div>
                  <div className="text-body-4 mb-2">이름</div>
                  <Input
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="초대할 구성원의 이름을 입력해 주세요."
                  />
                </div>
                <div>
                  <div className="text-body-4 mb-2">행사 권한</div>
                  <RadioCardGroup
                    items={eventRoleOptions}
                    value={eventRole}
                    onChange={(value) => setEventRole(value as EventRole)}
                    columns={2}
                    variant="text"
                    className="mt-1"
                  />
                </div>
                <div>
                  <div className="text-body-4 mb-2">[선택] 참가자명(별명)</div>
                  <Input
                    value={eventNickname}
                    onChange={(e) => setEventNickname(e.target.value)}
                    placeholder="참가자명(별명)을 입력해 주세요."
                  />
                  <ul className="mt-3 list-disc pl-4 text-body-5 text-gray-2">
                          <li>
                            행사에서 사용할 별도 이름이 있는 경우에만 입력해 주세요.
                            <br />
                            (예 : 동명이인이 있을 경우 )
                          </li>
                        </ul>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="bulk">
            <div className="pt-6 pb-2 space-y-4">
              <div>
                <div className="text-body-1 mb-2 flex items-center gap-1">
                  초대 마감 기한
                  <Tooltip>
                    <TooltipContent className="max-w-[320px]" side="bottom" align="start">
                      초대 마감 기한은 초대일로부터 1~10일 내에서 설정 가능합니다. (기본 7일 설정)
                    </TooltipContent>
                  </Tooltip>
                </div>
                <div className="flex gap-2">
                  <SelectBox
                    items={DEADLINE_DAY_OPTIONS}
                    value={deadlineDays}
                    onChange={setDeadlineDays}
                    width="w-24"
                  />
                  <div className="flex-1 rounded-sm border border-border bg-muted px-3 text-body-4 text-gray-3 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-gray-2" />
                    <span>{inviteDeadlineLabel}</span>
                  </div>
                </div>
              </div>
              <ExcelUploadField
                onDownloadTemplate={handleDownloadTemplate}
                isDownloadingTemplate={isDownloadingTemplate}
                onFilesChange={handleBulkFilesChange}
                error={bulkFileError.length > 0}
                errorMessage={bulkFileError || undefined}
              >
                <div className="space-y-2 text-body-5 text-gray-2">
                  <p>• 참가자 정보를 엑셀 파일(.xlsx)로 업로드해 주세요.</p>
                  <p>• 엑셀 양식은 제공된 템플릿을 반드시 사용해야 합니다.</p>
                  <p>• 최대 5,000명까지 한 번에 업로드 가능합니다.</p>
                </div>
              </ExcelUploadField>
            </div>
          </TabsContent>
        </Tabs>
      </Popup>

      <BulkUploadResultPopup
        open={bulkResult !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setBulkResult(null)
        }}
        result={bulkResult ?? { successCount: 0, failCount: 0, rows: [] }}
        title="참가자 일괄 초대 결과"
        onDownload={
          bulkResult?.failListKey ? () => handleBulkFailDownload(bulkResult.failListKey!) : undefined
        }
        isDownloading={isBulkFailDownloading}
      />
    </>
  )
}

ParticipantInviteModal.displayName = 'ParticipantInviteModal'
