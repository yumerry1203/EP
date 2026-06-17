import { Plus } from 'lucide-react'

import { ScheduleDayContent } from '@/features/event/schedule/list/ui/ScheduleDayContent'
import { ScheduleSelectEventGuide } from '@/features/event/schedule/list/ui/ScheduleSelectEventGuide'
import { ScheduleStatusSummary } from '@/features/event/schedule/list/ui/ScheduleStatusSummary'
import { formatScheduleDateCardLabel } from '@/features/event/schedule/schedule.utils'
import { ScheduleListModals } from '@/features/event/schedule/ScheduleListModals'
import {
  ScheduleShareSyncedBanner,
  ScheduleShareToolbar,
} from '@/features/event/schedule/share/ui/ScheduleShareStatus'
import { useScheduleListPage } from '@/features/event/schedule/useScheduleListPage'
import { SelectEvent } from '@/features/event/SelectEvent'
import { cn } from '@/shared/lib/utils'
import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionTrigger,
} from '@/shared/ui/accordion'
import { Button } from '@/shared/ui/button'
import { Switch } from '@/shared/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

// 선택 없는 날짜에 대해 매 렌더마다 새 Set을 생성하지 않도록 안정적 참조 사용
const EMPTY_SET = new Set<string>()

export const ScheduleList = () => {
  const {
    selectedEventCode,
    isShared,
    sharedDate,
    showCanceledSchedules,
    setShowCanceledSchedules,
    selectedByDate,
    setSelectedByDate,
    toggleSchedule,
    scheduleDates,
    modal,
    closeModal,
    handleOpenOptionScheduleSet,
    handleAdminNoticeClick,
    handlePublicNoticeClick,
    handleParticipantInfoClick,
    handleAddSchedule,
    handleEditSchedule,
    handleAddOptionSchedule,
    handleOptionScheduleRecipientInfo,
    handleDeleteSchedule,
    handleCancelSchedule,
    handleDeleteOptionScheduleItem,
    handleCancelOptionScheduleItem,
    handleDeleteOptionScheduleSet,
    handleFullParticipation,
    handleShare,
    isSharing,
  } = useScheduleListPage()

  return (
    <div
      className={cn(
        'flex min-h-0 flex-col gap-[60px]',
        !selectedEventCode &&
          'h-[calc(100dvh-13.75rem)] max-h-[calc(100dvh-13.75rem)] overflow-hidden',
      )}
    >
      <div className="flex shrink-0 flex-col gap-5">
        <div className="flex items-center justify-between">
          <SelectEvent />
          {selectedEventCode ? (
            <ScheduleShareToolbar
              isShared={isShared}
              onShare={handleShare}
              isSharing={isSharing}
            />
          ) : null}
        </div>
        {selectedEventCode ? (
          <ScheduleShareSyncedBanner isShared={isShared} sharedDate={sharedDate} />
        ) : null}
      </div>
      {!selectedEventCode ? (
        <ScheduleSelectEventGuide />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <ScheduleStatusSummary />

          <div className="mt-10 space-y-4 pb-20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <h2 className="text-title-6">세부일정</h2>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex h-8 cursor-help items-center justify-center gap-1 rounded-md bg-muted pl-2 pr-3">
                      <img
                        src="/images/common/icon_tooltip_gray.svg"
                        className="h-6 w-6"
                      />
                      <span className="text-body-5 text-gray-3">일정관리 이렇게 해보세요!</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-[360px]" side="bottom" align="start">
                    <ul className="list-disc space-y-1 pl-3">
                      <li>날짜별 [일정 추가]로 일정을 등록해 주세요.</li>
                      <li>일정별 참가 인원 등록은 필수입니다.</li>
                      <li>
                        필요 시 옵션일정 세트를 등록해 참가자가 앱에서 일정을 선택하게 할 수 있어요.
                      </li>
                      <li>
                        일정 공유 후에는 삭제가 불가하며, 일정 취소만 가능합니다.
                      </li>
                    </ul>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="flex items-center gap-6">
                {isShared && (
                  <Switch
                    id="show-canceled-switch"
                    checked={showCanceledSchedules}
                    onCheckedChange={setShowCanceledSchedules}
                    label="취소일정 함께 보기"
                  />
                )}
                <Button variant="muted" size="default" disabled>
                  <img
                    src="/images/common/icon_download.svg"
                    alt="엑셀 다운로드"
                    className="mr-1 h-5 w-5"
                  />
                  엑셀 다운로드
                </Button>
              </div>
            </div>

            <Accordion type="multiple" className="w-full">
              {scheduleDates.map((scheduleDate) => (
                <AccordionItem
                  key={scheduleDate.id}
                  value={scheduleDate.id}
                  className="group mb-4 rounded-xl border border-input data-[state=open]:border-2 data-[state=open]:border-primary-100 data-[state=open]:shadow-default"
                >
                  <AccordionHeader asChild>
                    <div className="m-0 p-0">
                      <AccordionTrigger asChild>
                        <div
                          className={
                            'flex w-full min-w-0 cursor-pointer select-none items-center justify-between ' +
                            'border-0 bg-transparent p-10 text-left outline-none ' +
                            'focus-visible:ring-2 focus-visible:ring-primary'
                          }
                        >
                          <div className="flex h-8 min-w-0 items-center gap-6">
                            <span className="text-title-7">
                              {formatScheduleDateCardLabel(scheduleDate)}
                            </span>
                            <div className="flex h-8 shrink-0 items-center justify-center rounded-full border border-input bg-muted px-3 text-body-5 text-gray-3 group-data-[state=open]:invisible">
                              일정 <span className="text-body-6">&nbsp;{scheduleDate.scheduleCount}</span>건
                            </div>
                          </div>
                          <div className="flex items-center gap-6">
                            <div
                              className="pointer-events-none flex items-center gap-2 opacity-0 transition-opacity duration-200 group-data-[state=open]:pointer-events-auto group-data-[state=open]:opacity-100"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button
                                variant="common"
                                size="default"
                                onClick={() => { handleOpenOptionScheduleSet(scheduleDate) }}
                              >
                                옵션일정 세트 등록
                              </Button>
                              <Button
                                variant="secondary"
                                size="default"
                                className="flex items-center"
                                onClick={() => { handleAddSchedule(scheduleDate) }}
                              >
                                <Plus className="mr-1 h-4 w-4" />
                                일정 추가
                              </Button>
                            </div>
                            <img
                              src="/images/common/icon_arrow_down.svg"
                              alt="화살표"
                              className="h-6 w-6 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180"
                            />
                          </div>
                        </div>
                      </AccordionTrigger>
                    </div>
                  </AccordionHeader>
                  <AccordionContent className="p-10 pt-0">
                    <ScheduleDayContent
                      scheduleDate={scheduleDate}
                      showCanceledSchedules={showCanceledSchedules}
                      isShared={isShared}
                      selectedSet={selectedByDate[scheduleDate.id] ?? EMPTY_SET}
                      setSelectedByDate={setSelectedByDate}
                      toggleSchedule={toggleSchedule}
                      handleOpenOptionScheduleSet={handleOpenOptionScheduleSet}
                      handleAdminNoticeClick={handleAdminNoticeClick}
                      handlePublicNoticeClick={handlePublicNoticeClick}
                      handleParticipantInfoClick={handleParticipantInfoClick}
                      handleEditSchedule={handleEditSchedule}
                      handleAddOptionSchedule={handleAddOptionSchedule}
                      handleOptionScheduleRecipientInfo={handleOptionScheduleRecipientInfo}
                      handleDeleteSchedule={handleDeleteSchedule}
                      handleCancelSchedule={handleCancelSchedule}
                      handleDeleteOptionScheduleItem={handleDeleteOptionScheduleItem}
                      handleCancelOptionScheduleItem={handleCancelOptionScheduleItem}
                      handleDeleteOptionScheduleSet={handleDeleteOptionScheduleSet}
                      handleFullParticipation={handleFullParticipation}
                    />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          <ScheduleListModals modal={modal} closeModal={closeModal} />
        </div>
      )}
    </div>
  )
}
ScheduleList.displayName = 'ScheduleList'
