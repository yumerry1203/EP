import { useCallback, useEffect, useMemo, useState } from 'react'

import type { RoomAssignmentRoomStatusCounts, RoomCardItem } from '@/features/event/room/types'
import { SelectBox } from '@/shared/components/combobox'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Input } from '@/shared/ui/input'
import { Switch } from '@/shared/ui/switch'

import { RoomAssignmentStatusBanner } from './StatusBanner'

/** 객실 리스트  검색 유형 */
const ROOM_LIST_SEARCH_FIELD_ITEMS = [
  { value: 'roomNo', label: '객실 번호' },
  { value: 'roomName', label: '객실명' },
  { value: 'roomType', label: '객실 유형' },
] as const

type RoomCardProps = {
  item: RoomCardItem
  isActive: boolean
  showCheckbox: boolean
  checked: boolean
  onCardClick: () => void
  onCheckedChange: (checked: boolean) => void
}

/** 객실 카드 */
const RoomCard = ({
  item,
  isActive,
  showCheckbox,
  checked,
  onCardClick,
  onCheckedChange,
}: RoomCardProps) => {
  const isHighlight = isActive && !showCheckbox

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onCardClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onCardClick()
        }
      }}
      className={cn(
        'flex cursor-pointer items-start gap-3 border-b border-line p-7 transition-colors',
        !isHighlight && 'hover:bg-muted',
        isHighlight && 'bg-primary-10',
      )}
    >
      {showCheckbox ? (
        <div
          className="flex shrink-0 pt-1"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <Checkbox
            checked={checked}
            onCheckedChange={(v) => onCheckedChange(v === true)}
            aria-label={`${item.hotel} 삭제 선택`}
          />
        </div>
      ) : null}
      <div className="min-w-0 flex-1 space-y-2 mr-1">
        <p
          className={cn(
            'text-title-7',
            isHighlight && 'text-title-6 text-primary',
          )}
        >
          {item.hotel}
        </p>
        <p className="text-body-5 text-gray-2">{item.roomType}{' '}({item.roomNum}호)</p>
      </div>
      <div className="flex h-7 w-[82px] shrink-0 items-center justify-end gap-2">
        {item.assigned > 0 && (
          <span className="shrink-0 rounded-full border border-input bg-background px-3 py-1 text-body-6 text-gray-3">
            {item.genderLabel}
          </span>
        )}
        <p className="shrink-0 text-body-5 tabular-nums text-foreground">
          <span
            className={cn(
              'text-body-3',
              isHighlight ? 'font-semibold text-primary-100' : 'text-primary',
            )}
          >
            {item.assigned}
          </span>
          <span>{` / ${item.capacity}`}</span>
        </p>
      </div>
    </div>
  )
}

/** 객실 현황 + 객실 리스트 */
export type RoomAssignmentRoomListColumnProps = {
  roomCards: RoomCardItem[]
  roomStatusCounts: RoomAssignmentRoomStatusCounts
  selectedRoomId: number | null
  onSelectedRoomIdChange: (id: number | null) => void
  /** 선택 ID 집합과 현재 roomCards로 confirm+삭제까지 처리하는 핸들러 (훅에서 주입) */
  onDeleteSelectedRooms: (
    checkedIds: Set<number>,
    roomCards: RoomCardItem[],
  ) => Promise<boolean>
  isDeletePending?: boolean
}

export const RoomAssignmentRoomListColumn = ({
  roomCards,
  roomStatusCounts,
  selectedRoomId,
  onSelectedRoomIdChange,
  onDeleteSelectedRooms,
  isDeletePending = false,
}: RoomAssignmentRoomListColumnProps) => {
  const [onlyRemaining, setOnlyRemaining] = useState(false)
  const [searchField, setSearchField] = useState<string>(ROOM_LIST_SEARCH_FIELD_ITEMS[0].value)
  const [keyword, setKeyword] = useState<string>('')
  const [checkedIds, setCheckedIds] = useState<Set<number>>(() => new Set())
  const [isDeleteMode, setIsDeleteMode] = useState(false)

  const handleCardActivate = useCallback(
    (id: number) => {
      if (isDeleteMode) {
        setCheckedIds((prev) => {
          const next = new Set(prev)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          return next
        })
        return
      }
      onSelectedRoomIdChange(id)
      setCheckedIds(new Set([id]))
    },
    [isDeleteMode, onSelectedRoomIdChange],
  )

  const handleCancelDeleteMode = useCallback(() => {
    setIsDeleteMode(false)
    setCheckedIds(new Set())
    onSelectedRoomIdChange(null)
  }, [onSelectedRoomIdChange])

  const handleDeleteSelectedRooms = useCallback(async () => {
    const deleted = await onDeleteSelectedRooms(checkedIds, roomCards)
    if (!deleted) return
    setCheckedIds(new Set())
    onSelectedRoomIdChange(null)
  }, [checkedIds, onDeleteSelectedRooms, onSelectedRoomIdChange, roomCards])

  const handleCheckedChange = useCallback((id: number, checked: boolean) => {
    setCheckedIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])

  /** 잔여만 보기: 배정 수 = 정원(만실)인 객실 제외 */
  const visibleRooms = useMemo(() => {
    const filteredByRemaining = onlyRemaining
      ? roomCards.filter((item) => item.assigned !== item.capacity)
      : roomCards

    const q = keyword.trim()
    if (!q) return filteredByRemaining

    return filteredByRemaining.filter((item) => {
      if (searchField === 'roomNo') return item.roomNum.includes(q)
      if (searchField === 'roomType') return item.roomType.includes(q)
      return item.hotel.includes(q)
    })
  }, [keyword, onlyRemaining, roomCards, searchField])

  useEffect(() => {
    if (!onlyRemaining) return
    if (selectedRoomId != null) {
      const row = roomCards.find((r) => r.id === selectedRoomId)
      if (!row || row.assigned === row.capacity) {
        onSelectedRoomIdChange(null)
      }
    }
    setCheckedIds((prev) => {
      const next = new Set<number>()
      for (const id of prev) {
        const row = roomCards.find((r) => r.id === id)
        if (row && row.assigned !== row.capacity) next.add(id)
      }
      return next
    })
  }, [onlyRemaining, onSelectedRoomIdChange, roomCards, selectedRoomId])

  useEffect(() => {
    if (selectedRoomId != null) return
    setCheckedIds(new Set())
  }, [selectedRoomId])

  return (
    <div className="flex h-full min-h-0 w-[416px] shrink-0 flex-col gap-10 overflow-hidden">
      <RoomAssignmentStatusBanner
        title="객실 현황"
        icon="/images/common/icon_key.svg"
        segments={[
          { label: '전체', value: roomStatusCounts.totalRegistered },
          { label: '완료', value: roomStatusCounts.assignmentCompleted },
          { label: '잔여', value: roomStatusCounts.remainingRooms },
        ]}
        segmentDensity="room"
      />

      <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-hidden">
        <div className="flex shrink-0 flex-col gap-4">
          <h2 className="text-title-6">객실 리스트</h2>
          <div className="flex gap-2">
            <SelectBox
              items={[...ROOM_LIST_SEARCH_FIELD_ITEMS]}
              value={searchField}
              onChange={setSearchField}
              placeholder="객실 번호"
              width="w-[140px]"
              size="sm"
              ariaLabel="객실 검색 기준"
            />
            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder='검색어를 입력해 주세요.'
              size="sm"
              endIcon={<img src="/images/icons/icon_search_black.svg" alt="search"/>}
              wrapperClassName="w-[268px]"
              className="w-[268px]"
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <div className="flex shrink-0 items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex gap-1">
                {isDeleteMode ? (
                  <>
                    <Button
                      variant="border"
                      size="sm"
                      onClick={() => void handleDeleteSelectedRooms()}
                      disabled={isDeletePending || roomCards.length < 1}
                    >
                      삭제
                    </Button>
                    <Button
                      variant="border"
                      size="sm"
                      onClick={handleCancelDeleteMode}
                    >
                      취소
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="border"
                    size="sm"
                    onClick={() => setIsDeleteMode(!isDeleteMode)}
                  >
                    선택 삭제
                  </Button>
                )}
              </div>
              <p className="flex items-center text-body-4 text-gray-3">
                조회결과
                <span className="text-primary text-body-3 ml-2">{visibleRooms.length}</span>건
              </p>
            </div>
            <Switch
              id="room-list-remaining-switch"
              checked={onlyRemaining}
              onCheckedChange={setOnlyRemaining}
              label="잔여 객실만 보기"
            />
          </div>

          <div className="h-[636px] overflow-y-auto rounded-xl border border-input">
            {visibleRooms.map((item) => (
              <RoomCard
                key={item.id}
                item={item}
                isActive={selectedRoomId === item.id}
                showCheckbox={isDeleteMode}
                checked={checkedIds.has(item.id)}
                onCardClick={() => handleCardActivate(item.id)}
                onCheckedChange={(checked) => handleCheckedChange(item.id, checked)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

RoomAssignmentRoomListColumn.displayName = 'RoomAssignmentRoomListColumn'
