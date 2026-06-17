import { PERMISSIONS } from '@/shared/constants/permissions'

/**
 * 메뉴 아이템 인터페이스
 */
export interface MenuItem {
  id: string
  label: string
  path: string
  icon?: string
  badge?: string
  children?: MenuItem[]
  showInSidebar?: boolean  // 사이드바 표시 여부 (기본값: true)
  breadcrumbDepth?: 1 | 2  // Breadcrumb 표시 깊이 (기본값: 2)
  requiredPermissions?: string[]  // 사이드바 표시 권한 (없으면 전체 표시)
}

/**
 * IA 구조에 맞는 메뉴 (1차 우선순위) 
 */
export const menuItems: MenuItem[] = [
  {
    id: 'company',
    label: '운영관리',
    path: '/company',
    icon: 'operate',
    requiredPermissions: [PERMISSIONS.COMPANY_READ],
    children: [
      { id: 'company-list', label: '회사 정보', path: '/company/list'},
      { id: 'orgnz-list', label: '조직 관리', path: '/company/orgnz/list'},
      { id: 'company-group', label: '구성원 관리', path: '/company/group/list'},
      { id: 'hrCode-list', label: '직급/직책 관리', path: '/company/hrCode/list'},
    ],
  },
  {
    id: 'event',
    label: '행사 관리', 
    path: '/event',
    icon: 'event', 
    children: [
      { id: 'event-list', label: '전체 행사 조회', path: '/event/list' },
      { id: 'schedule-list', label: '일정 관리', path: '/event/schedule/list' },
      { id: 'event-today', label: '행사 인원 관리', path: '/event/member/list' },
      { id: 'room-assignment', label: '객실 배정 관리', path: '/event/room/list' },
      { id: 'transport-assignment', label: '교통수단 배정 관리', path: '/event/transport/list' },
    ],
  },
  {
    id: 'mypage',
    label: '마이페이지',
    path: '/mypage',
    icon: 'mypage',
    showInSidebar: false,  // 사이드바에는 숨김, Breadcrumb 전용
    breadcrumbDepth: 1,    // Breadcrumb에서 1depth만 표시
    children: [
      { id: 'mypage-userinfo', label: '회원정보', path: '/mypage/userinfo' },
      { id: 'mypage-password', label: '비밀번호 변경', path: '/mypage/password' },
    ],
  },
  {
    id: 'terms',
    label: '서비스 이용약관',
    path: '/terms/TermsOfServicePage',
    showInSidebar: false, 
    breadcrumbDepth: 1,  
  },
]

/**
 * 마이페이지 탭 (회원정보 / 비밀번호 변경). mypage children에서 끌어와 value/label/path만 넣어 반환 — docs §16.
 * 라우트는 이 상수만 import해 사용. 경로/라벨은 위 menuItems에서만 관리.
 */
export const mypageTabs = (() => {
  const mypage = menuItems.find((m) => m.id === 'mypage')
  if (!mypage?.children) return []
  return mypage.children.map((page) => ({
    value: page.id.replace(/^mypage-/, '') as 'userinfo' | 'password',
    label: page.label,
    path: page.path,
  }))
})()

/**
 * 사이드바에 표시될 메뉴 아이템 (showInSidebar가 false인 항목 제외)
 */
export const sidebarMenuItems = menuItems.filter(item => item.showInSidebar !== false)

/**
 * 모든 메뉴 아이템
 */
export const allMenuItems: MenuItem[] = [...menuItems]

