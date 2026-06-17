import type React from 'react'
import type { SvgProps } from 'react-native-svg'

import type { NotiType } from '@/entities/notification/types'

export type NotiIconComponent = React.ComponentType<SvgProps>

/**
 * 알림 유형별 명세 (기획서 2026.02.09, Figma 0jeRDPYk2lGOm3Wq5MY5Pt page 81~84)
 *
 * 서버 notificationType (NOTI_TYPE_SPECS 키) → UI 라벨·아이콘 매핑.
 * 메시지 본문·발송 조건은 서버가 처리하고, 프론트는 서버 content 를 그대로 렌더링.
 *
 * @todo [SERVER-ENUM-PENDING] **현재 키는 한글 추측값** — 서버 응답 실값과 다를 가능성 큼.
 *
 *   ✅ 부분 확인된 사실 (api-docs):
 *   - `notificationType` 은 **공통코드 `NOTIFICATION_TYPE`** 의 codeId (2자리 코드)
 *   - 알려진 값: `EV` (Event), `SC` (Schedule), `SY` (System), …
 *   - 출처: `api-docs/01_docs/docs-api/biz/notification/notificationController.html`
 *
 *   ❓ 미확보:
 *   - `NOTIFICATION_TYPE` 공통코드의 **전체 codeId 목록**
 *   - 본 명세 15종(행사초대·일정공유 등)이 각각 어느 codeId 에 매핑되는지
 *
 *   🔧 후속 조치 (백엔드 확정 후):
 *   - 본 객체의 한글 키를 codeId(영문 2자리)로 일괄 교체
 *   - 매핑 누락 시 `DEFAULT_NOTI_META` 로 폴백 (현재 동작과 동일)
 *
 *   ⚠️ 영향: 한글 키가 매치되지 않는 동안 **모든 알림이 `DEFAULT_NOTI_META`** 로 표시됨.
 *   동일 아이콘으로 노출되는 현상이 보이면 서버 확정 전이므로 정상.
 */
export interface NotiTypeSpec {
  /** 카드 상단 type 라벨 (사용자 표시) */
  label: string
  /** 아이콘 컴포넌트 */
  IconComponent: NotiIconComponent
  /** 기획서상 "이동 화면" 명세 (실제 navigation 은 link 필드 우선) */
  destinationHint: string
}

export const NOTI_TYPE_SPECS: Record<string, NotiTypeSpec> = {
  행사초대: {
    label: '행사 초대',
    IconComponent: require('@assets/images/icons/icon_noti_invite.svg').default,
    destinationHint: '행사 메뉴',
  },
  행사초대마감임박: {
    label: '행사 초대 마감임박',
    IconComponent: require('@assets/images/icons/icon_noti_invite.svg').default,
    destinationHint: '행사 메뉴',
  },
  참가여부변경: {
    label: '참가 여부 변경',
    IconComponent: require('@assets/images/icons/icon_noti_attendance.svg').default,
    destinationHint: '행사 메뉴',
  },
  일정공유: {
    label: '일정 공유',
    IconComponent: require('@assets/images/icons/icon_noti_schedule.svg').default,
    destinationHint: '행사 메뉴',
  },
  일정변경: {
    label: '일정 변경',
    IconComponent: require('@assets/images/icons/icon_noti_schedule.svg').default,
    destinationHint: '행사 메뉴',
  },
  일정취소: {
    label: '일정 취소',
    IconComponent: require('@assets/images/icons/icon_noti_schedule.svg').default,
    destinationHint: '행사 메뉴',
  },
  단체복접수: {
    label: '단체복 접수',
    IconComponent: require('@assets/images/icons/icon_noti_uniform.svg').default,
    destinationHint: '행사 메뉴',
  },
  단체복마감일변경: {
    label: '단체복 마감일 변경',
    IconComponent: require('@assets/images/icons/icon_noti_uniform.svg').default,
    destinationHint: '행사 메뉴',
  },
  단체복접수마감임박: {
    label: '단체복 접수 마감임박',
    IconComponent: require('@assets/images/icons/icon_noti_uniform.svg').default,
    destinationHint: '행사 메뉴',
  },
  옵션일정선택: {
    label: '옵션 일정 선택',
    IconComponent: require('@assets/images/icons/icon_noti_option.svg').default,
    destinationHint: '행사 메뉴',
  },
  옵션일정마감일변경: {
    label: '옵션 일정 마감일 변경',
    IconComponent: require('@assets/images/icons/icon_noti_option.svg').default,
    destinationHint: '행사 메뉴',
  },
  옵션일정마감임박: {
    label: '옵션 일정 마감임박',
    IconComponent: require('@assets/images/icons/icon_noti_option.svg').default,
    destinationHint: '행사 메뉴',
  },
  옵션일정변경: {
    label: '옵션 일정 변경',
    IconComponent: require('@assets/images/icons/icon_noti_option.svg').default,
    destinationHint: '행사 메뉴 > 일정 상세 목록',
  },
  옵션일정취소: {
    label: '옵션 일정 취소',
    IconComponent: require('@assets/images/icons/icon_noti_option.svg').default,
    destinationHint: '행사 메뉴',
  },
  행사취소: {
    label: '행사 취소',
    IconComponent: require('@assets/images/icons/icon_noti_cancel.svg').default,
    destinationHint: '행사 메뉴',
  },
}

const DEFAULT_NOTI_META: NotiTypeSpec = {
  label: '알림',
  IconComponent: require('@assets/images/icons/icon_noti_invite.svg').default,
  /** SPECS 미등록 type 의 기본값 — destinationHint 는 명세 추적용 빈 문자열 */
  destinationHint: '',
}

/**
 * notificationType 으로 SPECS 조회. 알 수 없는 type 은 기본값.
 */
export const getNotiMeta = (type: NotiType): NotiTypeSpec =>
  NOTI_TYPE_SPECS[type] ?? DEFAULT_NOTI_META
