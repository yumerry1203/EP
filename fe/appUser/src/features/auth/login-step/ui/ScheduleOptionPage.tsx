import * as React from 'react'

import { scheduleOptionStepDataToSelectData } from '@/entities/event/optionScheduleSelect'
import { OptionScheduleSelectPopup } from '@/entities/event/ui/OptionScheduleSelectPopup'
import { useLoginStepSchedule } from '@/features/auth/login-step/useLoginStepSchedule'

/**
 * 옵션 일정 선택 화면 (로그인 Step5 · 시안 APP_INV_03)
 *
 * 공유 컴포넌트 `OptionScheduleSelectPopup`(Modal 풀스크린)을 Step5 라우트 화면으로 사용한다.
 * 데이터·제출은 로그인 Step5 응답(loginStepSnapshotStore)에서 가져온다.
 * - 선택 완료(onConfirm) → submit: updateScheduleOption → 다음 step / 로그인 완료
 * - 닫기·"나중에"(onOpenChange false) → skip: 보류하고 행사 탭 진입
 */
export const ScheduleOptionPage = () => {
  const { stepData, submitting, submit, skip } = useLoginStepSchedule()

  const data = React.useMemo(
    () => (stepData ? scheduleOptionStepDataToSelectData(stepData) : null),
    [stepData],
  )

  if (!stepData) {
    return null
  }

  return (
    <OptionScheduleSelectPopup
      open
      onOpenChange={(next) => {
        if (!next) skip()
      }}
      data={data}
      submitting={submitting}
      onConfirm={(optionScheduleItemNo) => submit(optionScheduleItemNo)}
    />
  )
}

ScheduleOptionPage.displayName = 'ScheduleOptionPage'
