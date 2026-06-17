/** Mock 데이터 공통 상수 — cross-domain ID·코드 정합 */

export const MOCK_CLIENT_NO = 101
export const MOCK_CLIENT_CODE = 'C001'
export const MOCK_CLIENT_NAME = '모꼬지주식회사'

export const MOCK_PRIMARY_EVENT_CODE = 'EVT2026001'

export const MOCK_ORGS = {
  dev: { orgnzNo: 301, orgnzName: '개발팀', orgnzCode: 'ORG-DEV' },
  ops: { orgnzNo: 302, orgnzName: '운영팀', orgnzCode: 'ORG-OPS' },
  marketing: { orgnzNo: 303, orgnzName: '마케팅팀', orgnzCode: 'ORG-MKT' },
} as const

export const MOCK_ORG_LIST = [MOCK_ORGS.dev, MOCK_ORGS.ops, MOCK_ORGS.marketing]
