/**
 * 직급/직책 SortableList 항목 ID 규약 (hrCode 도메인 implicit shared)
 *
 * 서버(getHrCodeList)에서 내려온 기존 항목은 `id = 서버 codeId`.
 * 화면에서 새로 추가한 항목은 아직 서버 codeId 가 없으므로 임시 클라이언트 ID 를 부여한다.
 * 저장(insertInitBulkHrCodeList) 시 임시 ID 항목은 codeId 를 생략해 서버가 신규 INSERT 하도록 한다.
 * (server-docs hrCodeController: codeId == null/empty → 신규 INSERT(UUID 발급).
 *  위변조 codeId 전송 시 33003 CODE_NOT_FOUND)
 */

const NEW_HR_CODE_ID_PREFIX = 'new:'

/** SortableList 신규 항목용 임시 클라이언트 ID 생성 (서버 codeId 아님) */
export const createNewHrCodeId = (): string => `${NEW_HR_CODE_ID_PREFIX}${Date.now()}`

/** 임시 ID(신규 추가 항목) 여부 — true 면 저장 시 codeId 생략 */
export const isNewHrCodeId = (id: string): boolean => id.startsWith(NEW_HR_CODE_ID_PREFIX)
