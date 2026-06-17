import { useCodeList } from '@repo/common-code'
import * as React from 'react'

import { SelectBox } from '@/shared/components/combobox'
import type { TreeDataItem } from '@/shared/components/tree-list'
import { TreeMultiSelect } from '@/shared/components/tree-multi-select'
import { Checkbox } from '@/shared/ui/checkbox'
import { Popup } from '@/shared/ui/popup'
import { RadioGroup, RadioGroupItem } from '@/shared/ui/radio'

import {
  DEFAULT_MEMBER_LIST_FILTER,
  type MemberListAssignmentKey,
  type MemberListFilterValues,
} from './participantFilter'

export interface FilterModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void

  value: MemberListFilterValues
  onApply: (next: MemberListFilterValues) => void

  orgnzTreeData?: TreeDataItem[]
  onClose?: () => void
}

export const FilterModal = ({
  open,
  onOpenChange,
  value,
  onApply,
  orgnzTreeData = [],
  onClose,
}: FilterModalProps) => {
  const [draft, setDraft] =
    React.useState<MemberListFilterValues>(value)

  const idPrefix = React.useId()

  const { list: eventRoleList } = useCodeList('EVENT_ROLE', true)
  const { list: genderList } = useCodeList('GENDER', true)
  const { list: positionItems } = useCodeList('OFFICE_POSITION')
  const { list: jobItems } = useCodeList('OFFICE_DUTY')
  const { list: roomAssignmentStatusList } = useCodeList('ROOM_ASSIGNMENT_STATUS', true)

  React.useEffect(() => {
    if (open) {
      setDraft(value)
    }
  }, [open, value])

  const allAssignmentChecked = draft.assignment === 'all'

  const isAssignmentChecked = (
    key: MemberListAssignmentKey,
  ) =>
    draft.assignment === 'all' ||
    (Array.isArray(draft.assignment) && draft.assignment.includes(key))

  const setAssignmentAll = () => {
    setDraft((prev) => ({
      ...prev,
      assignment: 'all',
    }))
  }

  const toggleAssignment = (
    key: MemberListAssignmentKey,
    checked: boolean,
  ) => {
    setDraft((prev) => {
      if (prev.assignment === 'all') {
        if (!checked) {
          const next = roomAssignmentStatusList
            .map((item) => item.value as MemberListAssignmentKey)
            .filter((k) => k !== key)
          return { ...prev, assignment: next }
        }
        return prev
      }

      const next = checked
        ? [...prev.assignment, key]
        : prev.assignment.filter((v) => v !== key)

      if (next.length === roomAssignmentStatusList.length) {
        return { ...prev, assignment: 'all' }
      }

      return { ...prev, assignment: next }
    })
  }

  const handleReset = (): false => {
    setDraft(DEFAULT_MEMBER_LIST_FILTER)
    onApply(DEFAULT_MEMBER_LIST_FILTER)
    return false
  }

  const handleApply = () => {
    onApply(draft)
    onOpenChange(false)
  }

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="필터"
      size="sm"
      cancelText="초기화"
      confirmText="검색"
      onCancel={handleReset}
      onConfirm={handleApply}
      onClose={onClose}
    >
      <div className="flex flex-col gap-5">
        {/* 배정 상태 */}
        <div className="flex items-start gap-6">
          <div className="text-body-1 min-w-20">
            배정 상태
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <div className="flex items-center gap-3">
              <Checkbox
                id={`${idPrefix}-assignment-all`}
                checked={allAssignmentChecked}
                onCheckedChange={(checked) => {
                  if (checked === true) setAssignmentAll()
                  else setDraft((prev) => ({ ...prev, assignment: [] }))
                }}
              />
              <label htmlFor={`${idPrefix}-assignment-all`} className="cursor-pointer select-none">
                전체
              </label>
            </div>

            {roomAssignmentStatusList.map((item) => {
              const key = item.value as MemberListAssignmentKey
              return (
                <div key={key} className="flex items-center gap-3">
                  <Checkbox
                    id={`${idPrefix}-${key}`}
                    checked={isAssignmentChecked(key)}
                    onCheckedChange={(checked) =>
                      toggleAssignment(key, checked === true)
                    }
                  />
                  <label htmlFor={`${idPrefix}-${key}`} className="cursor-pointer select-none">
                    {item.label}
                  </label>
                </div>
              )
            })}
          </div>
        </div>

        {/* 행사 권한 */}
        <div className="flex items-start gap-6 min-h-10">
          <div className="text-body-1 min-w-20">
            행사 권한
          </div>

          <RadioGroup
            value={draft.eventRole ?? ''}
            onValueChange={(value) =>
              setDraft((prev) => ({
                ...prev,
                eventRole:
                  value as MemberListFilterValues['eventRole'],
              }))
            }
          >
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <RadioGroupItem value="all" id={`${idPrefix}-role-all`} />
                <label htmlFor={`${idPrefix}-role-all`} className="cursor-pointer select-none">전체</label>
              </div>

              {eventRoleList.map((item) => (
                <div key={item.value} className="flex items-center gap-2">
                  <RadioGroupItem
                    value={item.value}
                    id={`${idPrefix}-role-${item.value}`}
                  />
                  <label htmlFor={`${idPrefix}-role-${item.value}`} className="cursor-pointer select-none">
                    {item.label}
                  </label>
                </div>
              ))}
            </div>
          </RadioGroup>
        </div>

        {/* 성별 */}
        <div className="flex items-start gap-6 min-h-10">
          <div className="text-body-1 min-w-20">
            성별
          </div>

          <RadioGroup
            value={draft.gender ?? ''}
            onValueChange={(value) =>
              setDraft((prev) => ({
                ...prev,
                gender:
                  value as MemberListFilterValues['gender'],
              }))
            }
          >
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <RadioGroupItem value="all" id={`${idPrefix}-gender-all`} />
                <label htmlFor={`${idPrefix}-gender-all`} className="cursor-pointer select-none">전체</label>
              </div>

              {genderList.map((item) => (
                <div key={item.value} className="flex items-center gap-2">
                  <RadioGroupItem
                    value={item.value}
                    id={`${idPrefix}-gender-${item.value}`}
                  />
                  <label htmlFor={`${idPrefix}-gender-${item.value}`} className="cursor-pointer select-none">
                    {item.label}
                  </label>
                </div>
              ))}
            </div>
          </RadioGroup>
        </div>

        {/* 조직 */}
        <div className="flex items-start gap-6 min-h-10">
          <div className="text-body-1 min-w-20">
            조직
          </div>
          <div className="min-w-[134px]">
            <TreeMultiSelect
              data={orgnzTreeData}
              value={draft.organizationIds}
              onChange={(next) =>
                setDraft((prev) => ({
                  ...prev,
                  organizationIds: next,
                }))
              }
              placeholder="조직 전체"
              width="min-w-[134px] w-max max-w-[416px]"
              contentHeight="max-h-[336px]"
            />
          </div>
        </div>

        {/* 직급/직책 */}
        <div className="flex items-start gap-6 min-h-10">
          <div className="text-body-1 min-w-20">
            직급 / 직책
          </div>

          <div className="flex gap-4">
            <SelectBox
              items={positionItems}
              value={draft.officePosition}
              placeholder="직급 전체"
              onChange={(value) =>
                setDraft((prev) => ({
                  ...prev,
                  officePosition: value,
                }))
              }
              size="sm"
              width="min-w-[134px]"
            />

            <SelectBox
              items={jobItems}
              value={draft.officeDuty}
              placeholder="직책 전체"
              onChange={(value) =>
                setDraft((prev) => ({
                  ...prev,
                  officeDuty: value,
                }))
              }
              size="sm"
              width="min-w-[134px]"
            />
          </div>
        </div>
      </div>
    </Popup>
  )
}

FilterModal.displayName = 'FilterModal'
