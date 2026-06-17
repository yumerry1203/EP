/**
 * 옵션일정 접수 대상자 모달(OptionScheduleTargetModal)의 3개 모드 behavior 전략.
 *
 * 모드(호출 방식별):
 *  - A. staging  : 신규 세트 등록 — Target API 미사용. 후보 주입 + 개별선택 결과를 onConfirm 으로,
 *                  일괄(엑셀)은 onConfirmBulk(eventCode 기준 검증 업로드 → userCode 매핑)로 부모 반환.
 *  - B. tabs     : 기존 세트 등록 — Target API 조회/저장, 개별 + 일괄(엑셀) 탭.
 *  - C. noTabs   : 수정/조회 — 탭 없이 이중패널, Target API 전체 교체 저장.
 *
 * 컴포넌트(UI/조립)는 닫혀 있고(closed), 모드별 동작은 이 resolver 에서 확장한다(open).
 */
import type {
  EventOptionScheduleSetGetResponseV1,
  EventOptionScheduleSetUpdateRequestV1,
} from '@repo/api/event-option-schedule'

import type { OptionScheduleTargetBulkUploadOutcome } from '@/features/event/schedule/_shared/dual-panel/optionScheduleTargetBulkUploadOutcome'
import type { ParticipantInfo } from '@/features/event/schedule/types'

/**
 * 세트 단건 조회 응답(setData) + 새 대상자 목록 → updateEventOptionScheduleSet 요청 body 빌드.
 * useOptionScheduleTargetManagement · useOptionSchedulePersonnelManagement 두 훅의
 * "GET → 8필드 spread → targetUserCodeList 주입" 중복을 단일 출처로 통합(DUP-2).
 * DTO 필드 추가 시 이 함수와 useOptionScheduleSetForm(폼 입력값 직접 조합) 양쪽을 수정한다.
 */
export const buildSetTargetUpdatePayload = (
  setData: EventOptionScheduleSetGetResponseV1,
  targetUserCodeList: string[],
): EventOptionScheduleSetUpdateRequestV1 => ({
  optionScheduleNo: setData.optionScheduleNo,
  eventDate: setData.eventDate,
  optionScheduleName: setData.optionScheduleName,
  startDatetime: setData.startDatetime,
  endDatetime: setData.endDatetime,
  registrationDeadlineDate: setData.registrationDeadlineDate,
  guideMessage: setData.guideMessage,
  allTargetYn: setData.allTargetYn,
  targetUserCodeList,
})

export type RecipientTab = 'individual' | 'bulk'

/** confirm 가능 여부·확정 동작 계산에 필요한 런타임 컨텍스트 */
export interface TargetModalConfirmCtx {
  tab: RecipientTab
  scheduleParticipants: ParticipantInfo[]
  uploadedFile: File | null
  uploadedFileError: string
}

export interface TargetModalBehavior {
  participants: ParticipantInfo[]
  initialSelected: ParticipantInfo[]
  isLoading: boolean
  isSaving: boolean
  /** 좌측 풀에서 이동한 참가자 제거 여부(useParticipantDualPanel) */
  trackAvailable: boolean
  /** 개별/일괄 탭 노출 여부 */
  showTabs: boolean
  /** 모드별 confirm 비활성 조건(공통 prefix: isLoading/isSaving/isUploadingExcel 는 컴포넌트가 OR) */
  isConfirmDisabled: (ctx: TargetModalConfirmCtx) => boolean
  /** 확정 동작 */
  confirm: (ctx: TargetModalConfirmCtx) => void | Promise<void>
}

export interface ResolveTargetModalParams {
  hasTabs: boolean
  optionScheduleNo: number | undefined
  staging?: {
    candidates: ParticipantInfo[]
    initialSelected?: ParticipantInfo[]
    isLoading?: boolean
    /** 일괄(엑셀) 업로드 진행 중 여부 — confirm 버튼 비활성화용 */
    isBulkUploading?: boolean
    onConfirm: (selected: ParticipantInfo[]) => void
    /** 일괄(엑셀) 확정 — 파일을 업로드·검증 후 userCode 목록을 staging에 반영하고 모달을 닫는다 */
    onConfirmBulk?: (file: File) => Promise<OptionScheduleTargetBulkUploadOutcome>
  }
  /** Target REST 관리 훅(useOptionScheduleTargetManagement) 반환 */
  targetMgmt: {
    allParticipants: ParticipantInfo[]
    initialScheduleParticipants: ParticipantInfo[]
    isLoadingParticipants: boolean
    isSaving: boolean
    save: (targetUserCodeList: string[]) => Promise<void> | void
  }
  /** 일괄(엑셀) 업로드 — useOptionSchedulePersonnelManagement.uploadBulk */
  uploadBulk: (file: File) => Promise<OptionScheduleTargetBulkUploadOutcome>
  /** 모달 닫기 — () => onOpenChange(false) */
  closeModal: () => void
}

const toUserCodes = (rows: ParticipantInfo[]) => rows.map((p) => p.userCode)

export const resolveTargetModalBehavior = (
  params: ResolveTargetModalParams,
): TargetModalBehavior => {
  const { staging, targetMgmt, optionScheduleNo, hasTabs } = params

  // ── A. staging (신규 세트 등록) ──
  if (staging) {
    return {
      participants: staging.candidates,
      initialSelected: staging.initialSelected ?? [],
      isLoading: !!staging.isLoading,
      isSaving: !!staging.isBulkUploading,
      trackAvailable: true,
      showTabs: hasTabs,
      isConfirmDisabled: ({ tab, scheduleParticipants, uploadedFile, uploadedFileError }) =>
        tab === 'individual'
          ? scheduleParticipants.length === 0
          : !staging.onConfirmBulk || !uploadedFile || Boolean(uploadedFileError),
      confirm: async ({ tab, scheduleParticipants, uploadedFile }) => {
        if (tab === 'individual') {
          staging.onConfirm(scheduleParticipants)
          params.closeModal()
        } else if (uploadedFile && staging.onConfirmBulk) {
          await staging.onConfirmBulk(uploadedFile)
        }
      },
    }
  }

  const base = {
    participants: targetMgmt.allParticipants,
    initialSelected: targetMgmt.initialScheduleParticipants,
    isLoading: targetMgmt.isLoadingParticipants,
    isSaving: targetMgmt.isSaving,
  }

  // ── C. noTabs (수정/조회 — 전체 교체) ──
  if (!hasTabs) {
    return {
      ...base,
      trackAvailable: false,
      showTabs: false,
      // 수정 모드: 전원 제거(빈 목록) 저장 허용 → optionScheduleNo 유효성만 확인
      isConfirmDisabled: () => optionScheduleNo == null,
      confirm: ({ scheduleParticipants }) => targetMgmt.save(toUserCodes(scheduleParticipants)),
    }
  }

  // ── B. tabs (기존 세트 등록 — 개별 + 일괄) ──
  return {
    ...base,
    trackAvailable: true,
    showTabs: true,
    isConfirmDisabled: ({ tab, scheduleParticipants, uploadedFile, uploadedFileError }) =>
      optionScheduleNo == null ||
      (tab === 'individual'
        ? scheduleParticipants.length === 0
        : !uploadedFile || Boolean(uploadedFileError)),
    confirm: async ({ tab, scheduleParticipants, uploadedFile }) => {
      if (tab === 'individual') {
        if (scheduleParticipants.length === 0) return
        await targetMgmt.save(toUserCodes(scheduleParticipants))
      } else {
        if (!uploadedFile) return
        await params.uploadBulk(uploadedFile)
      }
    },
  }
}
