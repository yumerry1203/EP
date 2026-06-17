# 공통코드 사용 가이드

> **패키지 `@repo/common-code`**: webAdmin · appUser가 동일한 store·hooks·actions를 공유한다. import는 `@repo/common-code` 단일 진입점.
>
> **정본:** `fe/packages/common-code/package.json`, `fe/packages/common-code/src/**` — API 계약은 `@repo/api`·서버 문서와 대조.

## 개요

서버 `/commonCode/getCommonCodeGroupedList` 응답을 Zustand store에 적재해 `useCodeList`로 소비한다.

`CommonCodeProvider` 타이밍: `isAuthenticated && clientNo !== null && authReady`일 때만 `fetchCommonCodes` 호출. 로그인·조직 선택 완료 시 자동 fetch, 조직 전환 시 `clientNo` 변경 감지로 재조회, 로그아웃 시 store 초기화.

### 패키지 구조 (`fe/packages/common-code/`)

| 파일 | 역할 |
|------|------|
| `packages/common-code/src/store.ts` | Zustand store + `CommonCodeMap` 타입 |
| `packages/common-code/src/actions.ts` | `fetchCommonCodes` · `refresh`（`fetchCommonCodes`와 동일 동작의 별칭）·`refreshAndReload`（캐시 갱신 API 후 `fetchCommonCodes`）·`resetCommonCodes` |
| `packages/common-code/src/useCodeList.ts` | 단일 코드타입 훅 |
| `packages/common-code/src/index.ts` | barrel export (`@repo/common-code` 진입점) |

`@repo/api`와 동일하게 빌드 단계가 없는 source-only 패키지입니다 (`exports` 가 `src/*.ts` 직접 참조).
react · zustand 는 `peerDependencies` 로 선언되어 호스트 앱의 인스턴스를 공유합니다 (singleton 보장).

---

## 비인증(guest) 화면용 정적 코드 (`useGuestCodeList`)

`CommonCodeProvider`는 `isAuthenticated && clientNo !== null && authReady`일 때만 서버 fetch를 수행한다. 따라서 회원가입(`/auth/sign-up`)·아이디/비밀번호 찾기 등 **비인증 화면**에서는 store가 비어 있어 `useCodeList(...)`가 빈 배열을 반환한다.

이 경우 해당 화면에서 필요한 코드만 **정적 상수(SSOT)** 로 보관하고 `useGuestCodeList`로 소비한다.

### 정본 / 훅 위치

| 파일 | 역할 |
|------|------|
| `webAdmin/src/shared/constants/guestCommonCodes.ts` | `GUEST_COMMON_CODES: Partial<Record<CommonCodeType, CommonCodeDto[]>>` — 서버 `commonCode` 테이블 원본 값(`codeName`/`codeDescription`/`codeNickname`/`useYn`/`displayYn`/`sortOrder`)과 정합 유지 |
| `webAdmin/src/shared/hooks/useGuestCodeList.ts` | `useCodeList`와 **동일 시그니처** `{ data, list, map, isLoading }` 반환. 서버 fetch 없이 위 상수에서 메모이즈 반환 |

현재 등록된 코드타입: `GENDER` (M=남성, F=여성). 새 비인증 화면에서 다른 코드가 필요해지면 `GUEST_COMMON_CODES`에 키만 추가한다.

### 사용 패턴

- **범용**: `useGuestCodeList('GENDER', true)` 직접 사용 → `{ list, map }` (정본: `shared/hooks/useGuestCodeList.ts`).
- **도메인 래퍼**: 인증/비인증 변형이 분리된 케이스는 `useGuestXxx`로 별도 export (예: `useGenderOptions`(인증) vs `useGuestGenderOptions`(비인증), `shared/hooks/useGenderOptions.ts`).

### 규칙

- **인증 화면**: `useCodeList` (서버 SSOT) 사용. `useGuestCodeList` 금지.
- **비인증 화면**: `useGuestCodeList` 사용. `useCodeList`는 빈 결과만 반환되므로 사용 금지.
- 도메인 래퍼 훅(`useGenderOptions` 등)에 비인증 변형이 필요하면 **`useGuestXxx` 형태로 별도 export** — 호출 위치만 보고 어느 소스인지 분간할 수 있게 한다. 두 변형은 매핑·아이콘 규칙 등 핵심 로직을 **순수 함수로 추출해 공유**한다 (예: `toGenderRadioCardItems`).
- `GUEST_COMMON_CODES`는 서버 운영 변경이 잦지 않은 코드에 한해 사용한다. 자주 바뀌는 코드(예: `EVENT_PROGRESS_STATUS`)는 정적 보관 금지.
- 서버 `commonCode` 값이 변경되면 `GUEST_COMMON_CODES`도 **동시 갱신**한다.
- **등록 항목은 `useYn: 'Y'`만**. 서버 `getCommonCodeGroupedList`는 `useYn: 'N'` 항목을 응답에서 제외하므로 store에 들어오지 않는다. `useGuestCodeList`는 `useYn` 필터링을 하지 않아 정적 상수에 `'N'` 항목을 두면 인증/비인증 화면 간 데이터 불일치가 발생한다.

---

## 서버 제공 코드타입 목록

`CommonCodeType = string` — 서버 응답 `codeGroup` 키(UPPER_SNAKE_CASE)가 그대로 코드타입이며, 새 타입 추가 시 이 파일 수정 불필요. **전체 목록은 store(`CommonCodeProvider` 로드분)에서 동적 확인**하는 것이 정본이고, 아래 나열 스냅샷은 좌표용 참고에 불과하다.

핵심 4종(`webAdmin/CLAUDE.md` 공통코드 절): `GENDER`(성별) · `MEMBERSHIP_STATUS`(가입 상태) · `OFFICE_POSITION`(직급) · `EVENT_ROLE`(행사 권한). 그 외 자주 쓰는 enum 값이 명세된 타입: `SCHEDULE_CLASSIFICATION`(`NORMAL`/`OPTION` — `@repo/api/schedule` `normalizeScheduleListRow`로 보정, [ARCHITECTURE.md §10](./ARCHITECTURE.md)) · `OPTION_SCHEDULE_SELECTION_TYPE`(SL/AU/AD) · `CLIENT_TYPE`(C/I) · `SUBSCRIPTION_STATUS`(T/A/E/C) · `BILLING_CYCLE`(N/M/Y) · `ROOM_ASSIGNMENT_STATUS`(N/T/C) · `TRANSPORT_ASSIGNMENT_STATUS`(BF/IP/CP — `TransportSearchForm` 필터). `OPTION_APPLICATION_STATUS`(`W`/`O`/`C` — 옵션일정 목록 `applicationStatus` 라벨·`OptionScheduleHeader` `useCodeList` · API 레거시 `WAITING`/`OPEN`/`CLOSED`는 `@repo/api/schedule` `normalizeOptionApplicationStatus`가 `W`/`O`/`C`로 보정 · 뱃지 variant는 [optionApplicationStatusCanon.ts](../src/entities/event/optionApplicationStatusCanon.ts)).

---

## 파일별 역할

### `useCodeList(codeType)` — 단일 타입 조회

**패키지**: `@repo/common-code` (실제 파일: `fe/packages/common-code/src/useCodeList.ts`)

단일 코드타입에 대해 두 가지 형태를 모두 반환합니다.

- `data`: raw `CommonCodeItem[]` — `extension1~5`, `icon` 등 부가 필드 접근 필요 시
- `list`: `CodeListItem[]` — SelectBox / MultiSelectBox의 `items` prop에 바로 연결

```typescript
import { useCodeList } from '@repo/common-code'
// 반환 타입
export interface CodeListItem {
  value: string  // codeId
  label: string  // codeName
}
// useCodeList(codeType, excludeDisplayN?) → { data, list, map, isLoading }
//   data: CommonCodeItem[]            — 전체 코드 항목 (displayYn N 포함, 확장 필드 포함)
//   list: CodeListItem[]              — 기본: data 와 동일 범위를 {value,label}로 변환
//   map: Record<string, string>       — codeId → codeName (항상 전체, N 포함)
//   isLoading: boolean
//   excludeDisplayN: 기본 false. true 이면 list만 displayYn === 'N' 인 항목 제외 (Y만 가져온다는 표현 대신 «N 제외»)
```

### `excludeDisplayN` (두 번째 인자)

| 값 | `list` |
|----|--------|
| 생략(기본 `false`) | `data`와 같은 범위 — **displayYn `N` 포함** |
| `true` | **displayYn `N` 인 코드만 제외** (SelectBox·라디오 등 UI 노출용) |

`data`·`map`은 항상 store 전체를 기준으로 하며 두 번째 인자의 영향을 받지 않습니다. 데이터그리드에서 저장된 `codeId`가 `displayYn: 'N'` 인 코드여도 `map`으로 라벨 조회가 됩니다.

```tsx
const { list, map } = useCodeList('GENDER')           // list·map 모두 N 포함 가능
const { list: forUi } = useCodeList('GENDER', true)  // list 만 N 제외
```

(SelectBox 연결·extension 필드 접근 예시는 아래 §사용 패턴별 가이드 패턴 1·5 참조)

---

## 구조 분해 네이밍 컨벤션

> **공통 규칙 정본 = [`packages/common-code/README.md` §소비 규칙](../../packages/common-code/README.md)** (web+app). 이 절은 web 예시·web 전용 사례(readFormat·MemberList)를 보탠 상세판 — 규칙 변경은 README에서 먼저.

`useCodeList` 반환값을 구조 분해할 때 아래 규칙을 따른다. 페이지마다 다른 이름으로 소비하지 않도록 통일한다.

### `map` — 코드타입을 camelCase로

```tsx
const { map: role } = useCodeList('ROLE')
const { map: officePosition } = useCodeList('OFFICE_POSITION')  // UPPER_SNAKE → camelCase
```

변환 규칙: `UPPER_SNAKE_CASE` → `camelCase` (예: `OFFICE_POSITION` → `officePosition`)

### `list` — camelCase + `List`

### `data` — camelCase + `Data`

```tsx
const { list: roleList } = useCodeList('ROLE')                          // list → +List
const { data: scheduleTypeData } = useCodeList('SCHEDULE_TYPE')         // data → +Data
const { map: role, list: roleList } = useCodeList('ROLE')               // 복합: 각 alias 규칙 그대로
```

### raw codeId fallback 금지

`map[code]`가 `undefined`일 때 raw codeId를 노출하지 않는다 — 빈 칸이 "공통코드 적재 누락" 신호다(디버깅 유리).

```tsx
role[user.role] ?? user.role  // 금지 — raw codeId fallback
role[user.role] ?? ''         // 올바름 (빈 문자열 / 목록은 || '-')
```

**Badge 텍스트가 빈 칸인 버그**를 만나면 FE 매핑 로직보다 **공통코드 store/API 적재 상태**를 먼저 확인할 것.

### 표시는 codeName 만 사용 — codeNickname·codeDescription 폴백 금지

화면 라벨은 항상 `codeName`. `codeNickname`·`codeDescription`을 표시 폴백으로 쓰지 않는다 — 잘못된 데이터는 서버 codeName 수정이 정본, FE 별칭으로 가리지 않는다.

```tsx
const label = entry.codeName || entry.codeNickname || entry.codeDescription || raw  // 금지
const label = entry.codeName ?? ''                                                  // 올바름
```

**`codeNickname`은 서버 API 요청 값 변환 용도로만 허용**한다. 서버가 codeId 대신 ENUM 문자열을 요구하는 케이스에 한정. 표시·라벨 매핑에는 사용 금지. `shared/components/data-grid.tsx`의 `readFormat` 도 동일 원칙: `entry.codeName ?? ''`만 사용한다.

**구성원 목록(`MemberList`) `MEMBERSHIP_STATUS` 표시**: 서버 공통코드 `codeName`을 그대로 사용한다. FE에서 `codeId`별 표시 오버라이드(spread+override)는 하지 않는다. BE에서 `A`의 codeName이 UX와 맞지 않으면 **서버 codeName 수정**이 정본이다.

### UI 아이콘·variant 분기는 codeId(서버 enum) 직접 비교

알림 아이콘, Badge variant 등 **분기 키는 codeName이 아닌 codeId**(서버 enum)로 비교한다. codeName은 서버 데이터 운영자가 언제든 바꿀 수 있어 분기에 쓰면 깨진다.

```tsx
// 금지 — codeName 문자열 비교 (서버 라벨 변경 시 회귀)
if (category === '일정') return <CalendarIcon />

// 올바름 — codeId 비교 (안정적)
if (notificationType === 'EV') return <CalendarIcon />
```

서버 codeId 자체가 의미 단위라 회귀가 거의 없다. codeName이 바뀌어도 분기는 유지된다.

### 유틸 함수 파라미터

순수 함수에 map을 파라미터로 넘길 때도 동일한 이름을 사용한다.

```tsx
// 함수 정의
export const toOfficePositionDuty = (
  row: { officePosition?: string | null; officeDuty?: string | null },
  officePosition: Record<string, string>,  // ← map alias와 동일한 이름
  officeDuty: Record<string, string>,
) => { ... }

// 호출부
const { map: officePosition } = useCodeList('OFFICE_POSITION')
const { map: officeDuty } = useCodeList('OFFICE_DUTY')
toOfficePositionDuty(row, officePosition, officeDuty)
```

---

## 사용 패턴별 가이드

### 패턴 1: SelectBox / MultiSelectBox 옵션 (가장 일반적)

`useCodeList`의 `list`를 사용합니다. `{ value, label }[]`을 바로 `items`에 연결합니다.

```tsx
// features/company/group/invite/ui/popup/InviteMemberPopup.tsx 참고
import { useCodeList } from '@repo/common-code'

const { list: jobOptions }       = useCodeList('OFFICE_POSITION')
const { list: jobTitleOptions }  = useCodeList('OFFICE_DUTY')
const { list: eventRoleOptions } = useCodeList('EVENT_ROLE')

<SelectBox items={jobOptions} value={field.value} onChange={field.onChange} />
```

---

### 패턴 2: '전체' 옵션 앞에 prepend

`useMemo`로 `'전체'` 항목을 앞에 추가합니다.

```tsx
// features/company/group/useMemberListPage.ts 참고
import { useCodeList } from '@repo/common-code'

const { list: membershipStatusRaw } = useCodeList('MEMBERSHIP_STATUS')
const membershipStatusItems = useMemo(
  () => [{ value: '전체', label: '전체' }, ...membershipStatusRaw],
  [membershipStatusRaw]
)

<MultiSelectBox items={membershipStatusItems} value={selected} onChange={setSelected} />
```

---

### 패턴 3: 일부 항목 필터링

`useMemo`로 `list`를 `.filter()` — codeId로 추려낸다(codeName 비교 금지). 정본: `features/event/member/MemberListGrid.tsx`(`PARTICIPATION_STATUS`에서 `P`·`NP`만 허용).

---

### 패턴 4: 유틸 함수에 코드명 맵 전달

셀 렌더러가 쓰는 순수 함수에는 `map`을 파라미터로 넘긴다(네이밍은 §구조 분해 네이밍 컨벤션). 그리드 행은 서버 DTO 직접 소비(conventions.md §서버 필드 직소비)이므로 row 변환 매퍼가 아니라 **컬럼 factory에 맵을 주입**한다. 정본: `features/company/group/useMemberListPage.ts` + `MemberListColumns.tsx`.

```tsx
const { map: membershipStatus } = useCodeList('MEMBERSHIP_STATUS')
const columns = useMemo(
  () => getMemberListColumns(handlePermissionClick, membershipStatus, pending, width),  // 컬럼 factory에 map 주입
  [handlePermissionClick, membershipStatus, pending, width]
)
// 셀 렌더러: formatMembershipStatusDisplay(props.dataItem, statusLabelMap) — 라벨 + D-day 합성
```

---

### 패턴 5: 커스텀 로직 (icon 매핑, extension 필드)

`data`로 `extension1~5`·`icon` 등 부가 필드에 접근해 `{ value, label, icon }`로 매핑한다(`useScheduleTypeOptions` 패턴). `list`에는 부가 필드가 없다(아래 §하지 말아야 할 것).

---

## 하지 말아야 할 것

> 금지 카탈로그(하드코딩·thin-wrapper 훅·FALLBACK 배열·store 직접 접근 bad 예시)는 [`.claude/knowledge/webadmin.md` §공통코드 금지 카탈로그](../../.claude/knowledge/webadmin.md) — reviewer 가 집행한다.