# moggoji 공통코드 사용 가이드

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

> **패키지**: `@repo/common-code` (`fe/packages/common-code/`)
>
> **공통 소비 규칙 정본**: [`packages/common-code/README.md` §소비 규칙](../../packages/common-code/README.md) — 구조분해 네이밍(`map:officePosition`/`list:roleList`/`data:*Data`)·codeName-only 표시·raw codeId fallback 금지·codeId 분기·하드코딩/thin-wrapper 금지. 이 문서는 RN 사용 예시만 보탠다.

---

## 개요

공통코드는 서버 `/commonCode/getCommonCodeGroupedList` 응답을 Zustand store에 적재하고, `useCodeList` 훅으로 공급합니다. webAdmin과 appUser가 동일한 `@repo/common-code` 패키지를 공유합니다.

---

## 1. Import 규칙

```typescript
// ✅ Good: @repo/common-code 에서 직접 import
import { useCodeList } from '@repo/common-code'

// ❌ Bad: shared·entities에서 공통코드 store 직접 import (금지)
import { useCommonCodeStore } from '@/shared/stores/commonCodeStore'

// ❌ Bad: entities에서 직접 import
import { useCommonCodeStore } from '@/entities/commonCode'
```

---

## 2. 라이프사이클 (CommonCodeProvider)

`src/shared/providers/CommonCodeProvider.tsx`가 인증 후 자동으로 공통코드를 로드합니다.

```
인증 완료 (isAuthenticated = true)
  → CommonCodeProvider 마운트
    → fetchCommonCodes() 호출 (서버에서 전체 공통코드 로드)
  → 로그아웃 시 resetCommonCodes() 호출
```

**별도 초기화 불필요** — Provider가 자동 처리합니다.

---

## 3. API

### useCodeList(codeType)

단일 코드 타입의 목록을 반환합니다.

```typescript
import { useCodeList } from '@repo/common-code'

const { data, list, map, isLoading } = useCodeList('GENDER')

// data: CommonCodeItem[] — 전체 코드 항목 (확장 필드 포함, displayYn N 포함)
// list: { value: string; label: string }[] — 기본은 data와 동일 범위. 두 번째 인자 참고
// map: Record<string, string> — codeId → codeName (항상 전체)
// isLoading: boolean

// useCodeList('GENDER', true) — list만에서 displayYn 'N' 인 항목 제외 (UI 노출용)
```

**두 번째 인자 `excludeDisplayN`** (기본 `false`): `true`이면 **`list`만** `displayYn === 'N'` 항목을 건너뜁니다. `data`·`map`은 변하지 않습니다.

**사용 예시: Radio 옵션**

```typescript
// entities/user/useGenderOptions.ts
import { useCodeList } from '@repo/common-code'

export const useGenderOptions = () => {
  const { list, isLoading } = useCodeList('GENDER')
  return { items: list, isLoading }
}

// features/auth/ui/SignupStepGender.tsx
const { items } = useGenderOptions()
<Radio items={items} value={gender} onChange={setGender} />
```

## 4. 주요 공통코드 타입

| 코드 타입 | 용도 | 사용처 | 맵 방식 |
|-----------|------|--------|---------|
| `ROLE` | 사용자 역할 | 내정보, 조직 선택, 조직 변경 | `map` (O→총관리자) |
| `GENDER` | 성별 | 회원가입, 프로필 편집 | `map` (M→남성) |
| `MEMBERSHIP_STATUS` | 구성원 상태 | 조직 관리 | `map` |
| `PARTICIPATION_STATUS` | 참가 상태 | 행사 참석 | `map` |
| `EVENT_PROGRESS_STATUS` | 행사 진행 상태 | 행사 목록 | `map` |

---

## 5. 금지 패턴

```typescript
// ❌ 하드코딩 금지
const GENDER_ITEMS = [
  { value: 'male', label: '남성' },
  { value: 'female', label: '여성' },
]

// ❌ 래퍼 훅 금지 (불필요한 추상화)
const useGenderList = () => useCodeList('GENDER')

// ❌ FALLBACK 배열 금지
const genderItems = list.length > 0 ? list : GENDER_FALLBACK

// ✅ 올바른 사용
const { list } = useCodeList('GENDER')
<Radio items={list} value={gender} onChange={setGender} />
```

---

## 6. 코드명 맵

`useCodeList`가 `map`(codeId→codeName)을 내장 제공합니다. 서버 API 필드(`userRole` 등)는 codeId를 전송하므로 `map` 하나로 모든 변환이 가능합니다.

```typescript
// ✅ Good: 내장 map 사용 — 라벨 매칭 실패 시 빈 값
const { map: roleLabelMap } = useCodeList('ROLE')
const label = roleLabelMap[user.userRole] ?? ''
// 예: roleLabelMap['O'] → '총관리자'

// ✅ Good: 성별 변환
const { map: genderMap } = useCodeList('GENDER')
const label = genderMap['M'] ?? ''
// 예: genderMap['M'] → '남성'

// ❌ Bad: 수동 Object.fromEntries (불필요 — map 사용)
const { list } = useCodeList('ROLE')
const roleMap = Object.fromEntries(list.map((o) => [o.value, o.label]))
```

### 6.1 raw codeId fallback 금지

`map[code]`가 `undefined`를 반환할 때 raw codeId를 보여주지 않는다. 사용자에게 `'O'`·`'A'` 같은 코드는 무의미하고, 빈 칸이 보여야 "공통코드가 안 들어왔구나"를 빨리 인지할 수 있어 디버깅에도 유리하다.

```tsx
// 금지 — raw codeId fallback
roleLabelMap[user.userRole] ?? user.userRole

// 올바른 방법
roleLabelMap[user.userRole] ?? ''     // 빈 문자열 (표시용)
roleLabelMap[user.userRole] || '-'    // 대시 표시 (목록 UI)
```

### 6.2 표시는 codeName 만 — codeNickname·codeDescription 폴백 금지

화면에 보여줄 라벨은 항상 `codeName`. `codeNickname`·`codeDescription`을 표시 폴백 체인으로 쓰지 않는다. 공통코드 데이터가 잘못돼 있으면 서버 codeName을 고치는 게 정본 — FE 별칭으로 가리지 않는다.

`codeNickname`은 서버 API 요청 값 변환 용도(서버가 ENUM 문자열을 요구하는 케이스)에만 허용한다. 표시·라벨 매핑에는 사용 금지.

### 6.3 UI 아이콘·variant 분기는 codeId 직접 비교

알림 아이콘, Badge variant 등 **분기 키는 codeName이 아닌 codeId**(서버 enum)로 비교한다. codeName은 서버 데이터 운영자가 언제든 바꿀 수 있어 분기에 쓰면 깨진다.

```tsx
// 금지 — codeName 문자열 비교 (서버 라벨 변경 시 회귀)
if (category === '일정') return <CalendarIcon />

// 올바름 — codeId 비교 (안정적)
if (notificationType === 'EV') return <CalendarIcon />
```

### Badge variant 상수 패턴

역할·상태 코드 → Badge variant 변환은 상수 Record로 정의하고 hooks에서 pre-compute합니다.

```typescript
// types.ts — 상수 정의 (서버 ROLE codeId 기준)
export const ROLE_BADGE_VARIANT: Record<string, BadgeVariant> = {
  O: 'primary',          // 총관리자
  R: 'primary',          // 대표관리자
  A: 'primary-light',    // 관리자
  U: 'default',          // 사용자
  P: 'secondary-light',  // 운영파트너
}

// hooks — pre-compute
organizationRoleVariant: ROLE_BADGE_VARIANT[ctx.currentUser.userRole] ?? 'default',

// UI — 직접 사용 (함수 호출 없음)
<Badge variant={myInfo.organizationRoleVariant}>{myInfo.organizationRole}</Badge>
```

---

## 참고

- [패키지 README](../../packages/common-code/README.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md) — 공통코드 Provider 위치
