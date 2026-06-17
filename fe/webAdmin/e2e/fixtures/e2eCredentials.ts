/**
 * E2E 자격
 * - 비밀번호: E2E_PASSWORD (필수) — 쉘 또는 `e2e/.env.local`(playwright.config가 주입)
 * - 이메일: E2E_EMAIL_* / E2E_ADMIN_EMAIL 등 — **리포에 기본 주소 없음**. 미설정이면 `''` → 서버 E2E 실패(누락 표시). 실제 값은 팀·CI 시크릿·`e2e/.env.local`만.
 *
 * ROLE (서버 userRole → mapServerUserRoleToUserRole)
 * - O OWNER (총관리자)
 * - R REPRESENTATIVE_ADMIN (대표관리자)
 * - A ADMIN (관리자)
 * - P PARTNER (운영파트너·행사 운영에 준하는 웹 권한)
 * - U USER (일반/참가자) — webAdmin은 로그인 후 /auth/result/access 「앱에서 만나요!」
 */
const t = (s: string | undefined): string => (s?.trim() ?? '')

const env = (key: string, fallback: string): string => t(process.env[key]) || fallback

export const e2eCredentials = {
  get password() {
    return t(process.env.E2E_PASSWORD)
  },
  get adminEmail() {
    return env('E2E_ADMIN_EMAIL', env('E2E_EMAIL_OWNER01', ''))
  },
  get userEmail() {
    return env('E2E_USER_EMAIL', env('E2E_EMAIL_USER001', ''))
  },
  get multiClientEmail() {
    return env('E2E_MULTI_CLIENT_EMAIL', '')
  },
}

export const hasE2ePassword = (): boolean => e2eCredentials.password.length > 0

/** 서비스 ROLE 코드(프론트 UserRole) */
export type E2eRoleCode = 'O' | 'R' | 'A' | 'P' | 'U'

export type E2eRoleScenario = {
  role: E2eRoleCode
  /** 리포트·디버그용 한글 구분 (총관리자, 대표, 관리자, 운영파트너, 일반) */
  label: string
  email: string
  /** true: 참가자(U) → /auth/result/access, false: O·R·A·P → /event/list */
  expectAccessPage: boolean
}

/**
 * 권한별 10건 — 역할마다 2계정(다른 조직/라인)으로 스모크.
 * 각 `E2E_EMAIL_*` 는 `e2e/.env.local` 등에서 필수(미설정 시 빈 문자열).
 */
export const E2E_ROLE_SCENARIOS: E2eRoleScenario[] = [
  { role: 'O', label: '총관리자(O) — owner01', email: env('E2E_EMAIL_OWNER01', ''), expectAccessPage: false },
  { role: 'O', label: '총관리자(O) — owner18', email: env('E2E_EMAIL_OWNER18', ''), expectAccessPage: false },
  { role: 'R', label: '대표관리자(R) — rep01', email: env('E2E_EMAIL_REP01', ''), expectAccessPage: false },
  { role: 'R', label: '대표관리자(R) — rep02', email: env('E2E_EMAIL_REP02', ''), expectAccessPage: false },
  { role: 'A', label: '관리자(A) — admin02_1', email: env('E2E_EMAIL_ADMIN02_1', ''), expectAccessPage: false },
  { role: 'A', label: '관리자(A) — admin04_1', email: env('E2E_EMAIL_ADMIN04_1', ''), expectAccessPage: false },
  { role: 'P', label: '운영파트너/행사(P) — partner002', email: env('E2E_EMAIL_PARTNER002', ''), expectAccessPage: false },
  { role: 'P', label: '운영파트너(P) — partner022', email: env('E2E_EMAIL_PARTNER022', ''), expectAccessPage: false },
  { role: 'U', label: '일반·참가자(U) — user001', email: env('E2E_EMAIL_USER001', ''), expectAccessPage: true },
  { role: 'U', label: '일반·참가자(U) — user003', email: env('E2E_EMAIL_USER003', ''), expectAccessPage: true },
]
