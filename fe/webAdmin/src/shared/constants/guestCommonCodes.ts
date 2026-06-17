import type { CommonCodeDto, CommonCodeType } from '@repo/api/common-code'

/**
 * 비인증(guest) 화면 전용 공통코드 SSOT
 *
 * 배경:
 *  - `CommonCodeProvider`는 `isAuthenticated && clientNo !== null && authReady`일 때만
 *    서버 공통코드를 fetch한다. 회원가입·아이디/비밀번호 찾기 등 비인증 화면에서는
 *    store가 비어 있어 `useCodeList(...)`가 빈 배열을 반환한다.
 *  - 해당 화면에서 필요한 코드만 정적 상수로 보관해 의존성 없이 즉시 사용한다.
 *  - 서버 코드 운영 변경이 잦지 않은 카테고리에 한해 사용한다(현재: GENDER).
 *
 * 확장 방법:
 *  - 새 비인증 화면에서 다른 공통코드가 필요해지면 아래 객체에 키를 추가한다.
 *  - 서버 `commonCode` 테이블 원본 값(`codeName`/`codeDescription`/`codeNickname`/
 *    `useYn`/`displayYn`/`sortOrder`)과 정합을 유지한다 — 변경 시 양쪽 동시 갱신.
 */
export const GUEST_COMMON_CODES: Partial<Record<CommonCodeType, CommonCodeDto[]>> = {
  GENDER: [
    {
      codeId: 'M',
      codeName: '남성',
      codeDescription: '남성 사용자',
      codeNickname: '남',
      useYn: 'Y',
      displayYn: 'Y',
      sortOrder: 1,
    },
    {
      codeId: 'F',
      codeName: '여성',
      codeDescription: '여성 사용자',
      codeNickname: '여',
      useYn: 'Y',
      displayYn: 'Y',
      sortOrder: 2,
    },
  ],
}
