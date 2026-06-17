/**
 * 사업자·회사·구성원 도메인 검증 스키마
 */
import * as z from 'zod'

/**
 * 회사 대표전화 형식 — 휴대폰(01X) + 유선(02·0XX) 포함.
 * 휴대폰 전용 폼(primitives.MOBILE_PHONE_FORMATTED_REGEX)과 의도적으로 분리 — 유선번호 허용(F-5).
 */
const BUSINESS_PHONE_REGEX = /^(01[0-9]{1}|0[2-9]{1,2})-?([0-9]{3,4})-?([0-9]{4})$/

/** 사업자 정보 폼 (10자리 숫자)
 *
 * 주소: 텍스트(`addr`) + 자동완성 선택 sentinel(`addrPlaceId`) 두 필드.
 *   각각 `.min(1)`로 표준 ZodObject 규칙 — superRefine 안 쓰면 RHF + zod-resolver 가 안정적으로 errors 에 반영.
 *   빈 addr → "주소를 검색해주세요" (errors.addr)
 *   addr 채워졌지만 placeId 빈 → "검색 목록에서 장소를 선택해 주세요." (errors.addrPlaceId)
 */
export const businessInfoFormSchema = z.object({
  bizRegNo: z.string().min(1, '사업자등록번호를 입력해 주세요.').regex(/^\d{10}$/, '사업자등록번호는 10자리 숫자입니다.'),
  companyName: z.string().min(1, '상호를 입력해 주세요.'),
  clientNameEnglish: z.string().min(1, '회사 영문명을 입력해 주세요.').max(200, '회사 영문명은 200자 이내로 입력해 주세요.').regex(/^[a-z0-9]+$/, '영문,숫자 외의 언어는 입력할 수 없어요.'),
  repName: z
    .string()
    .min(1, '대표자 성명을 입력해 주세요.')
    .min(2, '대표자 성명은 2자 이상 입력해 주세요.')
    .max(15, '대표자 성명은 15자 이내로 입력해 주세요.'),
  startDate: z.date({ message: '개업일자를 선택하세요' }),
  repTelNo: z.string().min(1, '대표전화번호를 입력해 주세요.').regex(BUSINESS_PHONE_REGEX, '올바른 전화번호 형식을 입력하세요. (예: 02-1234-5678)'),
  zipCode: z.string().optional(),
  addr: z.string().min(1, '주소를 검색해주세요'),
  addrDetail: z.string().optional(),
  /** Google Places placeId — 자동완성 선택 sentinel (UI hidden, 서버 전송 안 함) */
  addrPlaceId: z.string().min(1, '검색 목록에서 장소를 선택해 주세요.'),
})
export type BusinessInfoFormDataZ = z.infer<typeof businessInfoFormSchema>

/**
 * 회사 정보 폼 (CompanyForm — 회사 상세/수정)
 * 키는 `UpdateClientRequest` / 명세 `Client`(ClientVO)와 동일하게 맞춤 (의미 가공 없이 매핑 가능).
 * — `repTelNo`만 API `representativeTelephoneNumber`와 이름이 다름 (입력 UX용 별칭, 전송 시 숫자만 추출).
 * — `bizRegNo`는 회사 상세 화면에서 read-only 표시 전용(수정 불가). 스키마에 포함하지 않고,
 *    API 요청 시 `detail.bizRegNo`(서버 조회 원본)를 `toUpdateClientRequest`에 직접 전달한다.
 */
export const companyFormSchema = z.object({
  /** API `clientName` */
  clientName: z.string().min(1, '회사명을 입력해 주세요.'),
  /** API `clientNameEnglish` — 소문자 영문만, 1~200자 */
  clientNameEnglish: z.string().min(1, '영문 회사명을 입력해 주세요.').max(200, '영문 회사명은 200자 이내로 입력해 주세요.').regex(/^[a-z0-9]+$/, '영문,숫자 외의 언어는 입력할 수 없어요.'),
  /** API `representativeName` — 필수 2~15자 */
  representativeName: z
    .string()
    .min(1, '대표자 성명을 입력해 주세요.')
    .min(2, '대표자 성명은 2자 이상 입력해 주세요.')
    .max(15, '대표자 성명은 15자 이내로 입력해 주세요.'),
  repTelNo: z.string().min(1, '대표전화번호를 입력해 주세요.').regex(BUSINESS_PHONE_REGEX, '올바른 전화번호 형식을 입력하세요.'),
  zipCode: z.string().optional(),
  addr: z.string().min(1, '주소를 검색해 주세요.'),
  addrDetail: z.string().optional(),
  /** Google Places placeId — 자동완성 선택 sentinel (UI hidden, 서버 전송 안 함).
   *  initialData가 있는 수정 폼은 sentinel(`SERVER_RESTORED`)로 채워 기존 주소를 검증된 것으로 간주.
   *  사용자가 주소를 다시 타이핑하면 clear → 자동완성 재선택 강제. */
  addrPlaceId: z.string().min(1, '검색 목록에서 장소를 선택해 주세요.'),
})
export type CompanyFormData = z.infer<typeof companyFormSchema>

export const isBusinessInfoFormReady = (
  fields: { bizRegNo?: string; companyName?: string; clientNameEnglish?: string; repName?: string; repTelNo?: string; addr?: string; addrPlaceId?: string; startDate?: Date }
): boolean => {
  const { bizRegNo = '', companyName = '', clientNameEnglish = '', repName = '', repTelNo = '', addr = '', addrPlaceId = '', startDate } = fields
  return (
    bizRegNo.trim().length === 10 &&
    companyName.trim().length > 0 &&
    clientNameEnglish.trim().length > 0 &&
    repName.trim().length > 0 &&
    !!startDate &&
    repTelNo.trim().length > 0 &&
    addr.trim().length > 0 &&
    addrPlaceId.length > 0
  )
}
