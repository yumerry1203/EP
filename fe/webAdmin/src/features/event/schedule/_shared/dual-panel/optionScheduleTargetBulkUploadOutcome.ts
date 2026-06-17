import type { ParticipantInfo } from '@/features/event/schedule/types'
import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'

/** 옵션일정 접수대상자 일괄등록 — BulkUploadResultPopup(Figma 9076-146441) 연동 */
export interface OptionScheduleTargetBulkUploadOutcome {
  /** true 면 등록 모달 닫기 (전체 성공) */
  completed: boolean
  /** 1건 이상 실패 시 결과 팝업용 */
  failed?: BulkUploadResultSummary
}

export interface StagingBulkUploadOutcome extends OptionScheduleTargetBulkUploadOutcome {
  /** staging 반영용 — 검증 통과 후보 */
  matched?: ParticipantInfo[]
}
