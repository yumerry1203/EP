import { useCodeList } from '@repo/common-code'
import { useMemo, useState } from 'react'

import { useOrgnzList } from '@/entities/company/orgnz/useOrgnzList'
import { filterParticipants } from '@/features/event/schedule/_shared/dual-panel/scheduleParticipant.utils'
import type { ParticipantInfoModalProps } from '@/features/event/schedule/types'
import { useEventScopedClientNo } from '@/features/event/useEventScopedClientNo'
import { SelectBox } from '@/shared/components/combobox'
import { DataGrid } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { InfoCardHeader } from '@/shared/ui/info-card-header'
import { Input } from '@/shared/ui/input'
import { Popup } from '@/shared/ui/popup'

import { makeParticipantColumns } from '../../ParticipantColumns'
import { useScheduleParticipantInfo } from '../../useScheduleParticipantInfo'
export const ParticipantInfoModal = ({
  open,
  onOpenChange,
  schedule,
}: ParticipantInfoModalProps) => {
  const scheduleCode = schedule?.scheduleCode
  const { participants } = useScheduleParticipantInfo(scheduleCode, open)

  const [searchName, setSearchName] = useState('')
  const [scheduleDepartment, setScheduleDepartment] = useState('')
  const { map: positionMap } = useCodeList('OFFICE_POSITION')
  const { map: dutyMap } = useCodeList('OFFICE_DUTY')

  // 조직 옵션은 조직 설정(getOrgnzList)과 일치 — 참가자 목록에서 추출하지 않는다.
  // 선택된 행사의 주관 회사로 스코핑 (OWNER만 cross-client)
  const orgnzScopeClientNo = useEventScopedClientNo()
  const { data: orgnzData } = useOrgnzList(open, orgnzScopeClientNo)

  const columns = useMemo(
    () => makeParticipantColumns(positionMap, dutyMap),
    [positionMap, dutyMap]
  )

  const filteredParticipants = useMemo(
    () => filterParticipants(participants, searchName, scheduleDepartment),
    [participants, searchName, scheduleDepartment]
  )

  const departmentOptions = useMemo(() => {
    const names = Array.from(new Set((orgnzData?.list ?? []).map((o) => o.orgnzName).filter(Boolean)))
    return [{ value: '', label: '조직 선택' }, ...names.map((name) => ({ value: name, label: name }))]
  }, [orgnzData?.list])

  const headerItems = useMemo(
    () => [
      {
        icon: <img src="/images/icons/icon_calendar_circle.svg" className="h-6 w-6" />,
        title: '일정',
        value: schedule?.title ?? '-',
      },
      {
        icon: <img src="/images/icons/icon_clock_circle.svg" className="h-6 w-6" />,
        title: '일정일시',
        value: schedule?.time ?? '-',
      },
      {
        icon: <img src="/images/icons/icon_people_circle.svg" className="h-6 w-6" />,
        title: '인원',
        value: `${participants.length}명`,
      },
    ],
    [schedule?.time, schedule?.title, participants.length]
  )

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="참가자 정보"
      size="lg"
      hideCancel
      hideConfirm
    >
      <div className="mr-3 flex h-full flex-col space-y-6 pb-4">
        <InfoCardHeader items={headerItems} />

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto">
          <div className="flex items-center">
            <span className="text-body-1">전체 참가자 목록</span>
          </div>
          <div className="flex flex-col overflow-hidden rounded-xl border border-input bg-muted">
            <div className="flex items-center justify-between px-6 py-4">
              <span className="text-body-4 text-gray-3">
                총 <span className="ml-2 text-primary-100">{filteredParticipants.length}</span>건
              </span>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="참가자명(별명) 검색"
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  size="sm"
                  wrapperClassName="w-[180px]"
                  className="w-[180px] pr-10 focus-visible:pr-10"
                  endIcon={<img src="/images/icons/icon_search_black.svg" alt="search"/>}
                />
                <SelectBox
                  items={departmentOptions}
                  value={scheduleDepartment}
                  onChange={setScheduleDepartment}
                  placeholder="조직 선택"
                  size="sm"
                  width="w-[120px]"
                />
              </div>
            </div>
            <DataGrid
              data={filteredParticipants}
              columns={columns}
              dataItemKey="userClientNo"
              pageable={false}
              borderless
              bordered
              className="h-[420px] overflow-y-auto"
            >
              <DataGridEmpty message="조회 결과가 없습니다." className="h-[420px]" />
            </DataGrid>
          </div>
        </div>
      </div>
    </Popup>
  )
}
ParticipantInfoModal.displayName = 'ParticipantInfoModal'
