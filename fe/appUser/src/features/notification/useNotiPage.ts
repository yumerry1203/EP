import { useRouter } from 'expo-router'
import { useMemo, useState } from 'react'

import { resolveNotiLink } from '@/entities/notification/notiLanding'
import { appendTabFrom, toHref } from '@/shared/lib/router'

import type { NotiFilterOption } from './types'
import { useGetNotificationList } from './useGetNotificationList'
import { useMarkNotiRead } from './useMarkNotiRead'

/**
 * 알림 페이지 상태 관리 hook
 *
 * [스켈레톤 정책] 데이터 로딩 중 NotiPageSkeleton 노출
 */
export const useNotiPage = () => {
  const router = useRouter()
  const { data, isLoading } = useGetNotificationList()
  const markRead = useMarkNotiRead()

  const notifications = useMemo(() => data?.list ?? [], [data])

  const filterOptions = useMemo<NotiFilterOption[]>(() => {
    const names = [...new Set(notifications.map((n) => n.title).filter(Boolean))]
    return [{ value: 'all', label: '전체 행사' }, ...names.map((n) => ({ value: n, label: n }))]
  }, [notifications])

  // ── 필터 ──────────────────────────────────────────────
  const [filter, setFilter] = useState('all')
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [pendingFilter, setPendingFilter] = useState('all')

  const filteredNotifications = useMemo(() => {
    if (filter === 'all') return notifications
    return notifications.filter((noti) => noti.title === filter)
  }, [filter, notifications])

  // 필터 버튼 클릭 → 팝업 열기, 현재 필터로 임시값 초기화
  const handleFilterButtonClick = () => {
    setPendingFilter(filter)
    setIsFilterOpen(true)
  }

  // 팝업 내 라디오 선택
  const handlePendingFilterChange = (value: string) => {
    setPendingFilter(value)
  }

  // 확인 버튼 → 필터 적용 후 팝업 닫기
  const handleFilterConfirm = () => {
    setFilter(pendingFilter)
    setIsFilterOpen(false)
  }

  /**
   * "자세히 보기" 클릭 시 동작
   *
   * 1. updateNotificationRead 단건 호출 — 서버 readYn 동기화
   *    (UI 상 읽음/안읽음 시각 차이는 디자인에 없음 — 현 단계 백엔드 상태만 정합)
   * 2. resolveNotiLink 로 link 필드 해석 → 성공 시 해당 경로로 push
   * 3. 파싱 실패/null → /(app)/events 행사 목록 fallback (기획서 "행사 메뉴")
   * 4. 동일 알림 카드를 두 번 눌러도 멱등 — 서버는 readYn='Y' 재호출 허용 가정
   */
  const handleDetailClick = (notiId: string) => {
    const noti = notifications.find((n) => n.id === notiId)
    if (!noti) return

    const notificationNo = Number(noti.id)
    if (Number.isFinite(notificationNo)) {
      markRead.mutate(notificationNo)
    }

    const parsedPath = resolveNotiLink(noti.link)
    const path = parsedPath ?? '/(app)/events'
    // @todo [SERVER-LINK-FORMAT] case(B) link 에 '?from=…' 가 포함돼 오면 appendTabFrom 이
    //   '&from=noti' 를 중복 추가한다. 서버 link 포맷 확정 시 from 파라미터 충돌 여부 검토.
    router.push(toHref(appendTabFrom(path, 'noti')))
  }

  return {
    isLoading,
    filter,
    filterOptions,
    notifications: filteredNotifications,
    isFilterOpen,
    pendingFilter,
    setIsFilterOpen,
    handleFilterButtonClick,
    handlePendingFilterChange,
    handleFilterConfirm,
    handleDetailClick,
  }
}
