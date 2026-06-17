/**
 * @repo/design-token
 *
 * Admin과 App에서 공유하는 디자인 토큰 및 Tailwind preset
 *
 * 사용법:
 * - import { colors, typography, radius, shadow, zIndex } from '@repo/design-token/tokens'
 *
 * API 유틸·공통 타입은 @repo/api 패키지 사용:
 * - import type { ServerResponse, BaseEntity } from '@repo/api/types'
 * - import { buildApiUrl, AUTH_ERROR_CODES } from '@repo/api'
 *
 * @see README.md — 전체 토큰·Tailwind preset 사용법
 */

export * from './tokens'
