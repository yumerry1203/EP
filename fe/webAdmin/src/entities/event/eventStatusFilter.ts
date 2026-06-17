/**
 * 행사 선택·검색 UI의 진행상태 필터 계약 (features/event 도메인 루트).
 * company 등 타 도메인은 이 모듈만 import (서브도메인 직접 참조 금지).
 */

import {
  type EventProgressStatusCode,
} from '@/entities/event/eventProgressStatusCanon'

/** 체크박스 필터 키: 전체 + API 진행상태 코드 */
export type EventStatusFilterKey = 'all' | EventProgressStatusCode
