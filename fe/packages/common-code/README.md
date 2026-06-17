# @repo/common-code

Moggoji 프론트엔드 모노레포의 공통코드 store · hooks 패키지. webAdmin · appUser가 **동일한 Zustand store 인스턴스**를 공유합니다.

## 위치

```
fe/packages/common-code/
├── src/
│   ├── store.ts         # Zustand store + CommonCodeMap 타입
│   ├── actions.ts       # fetchCommonCodes · refreshAndReload · refresh · resetCommonCodes
│   ├── useCodeList.ts   # 단일 코드타입 훅
│   └── index.ts         # barrel export
├── package.json
├── tsconfig.json
└── README.md
```

## package.json exports

| export | 파일 | 용도 |
|--------|------|------|
| `.` | `src/index.ts` | store · actions · hooks 일괄 |
| `./store` | `src/store.ts` | `useCommonCodeStore` 직접 |
| `./actions` | `src/actions.ts` | Provider·SSE 등 React 외부 호출 |
| `./useCodeList` | `src/useCodeList.ts` | 단일 타입 훅 |

## 특징

- **빌드 없음** — `exports`가 `src/*.ts` 직접 참조
- **peerDependencies**: `react` · `zustand` — 호스트 앱 singleton 공유
- **dependencies**: `@repo/api` (`getCommonCodeGroupedList`, `refreshCommonCodeCache`)
- **type-check**: `pnpm -F @repo/common-code type-check` (`tsc --noEmit`, `noUnusedLocals` · `noUnusedParameters` 적용)

## API

### 액션 (`actions.ts`)

| 함수 | 용도 |
|------|------|
| `fetchCommonCodes()` | `POST /commonCode/getCommonCodeGroupedList` → store 적재 |
| `refresh()` | `fetchCommonCodes` 별칭 (조직 전환 등) |
| `refreshAndReload(clientNo?)` | `refreshCommonCodeCache` 후 `fetchCommonCodes` |
| `resetCommonCodes()` | store 초기화 (로그아웃) |

각 호스트 앱은 인증 게이트와 연동된 Provider에서 `fetchCommonCodes` / `resetCommonCodes`를 호출합니다. webAdmin: `src/app/providers/CommonCodeProvider.tsx`.

### `useCodeList(codeType, excludeDisplayN?)`

```typescript
import { useCodeList } from '@repo/common-code'

const { data, list, map, isLoading } = useCodeList('GENDER')
// data: CommonCodeItem[]     — 원본 (extension 필드 접근)
// list: { value, label }[]   — SelectBox 등 (기본: displayYn 'N' 포함)
// map:  Record<codeId, codeName> — 항상 전체 codeId→label
// excludeDisplayN === true → list 에서만 displayYn === 'N' 제외

const { list: visible } = useCodeList('GENDER', true)
```

### Store 직접 접근 (Provider · 동기화 전용)

```typescript
import { useCommonCodeStore } from '@repo/common-code'

useCommonCodeStore.getState().setCodeType('OFFICE_POSITION', updated)
```

## 소비 규칙 (web + app 공통 — 이 절이 정본)

> 플랫폼 무관 규칙. 양쪽 앱 docs(`webAdmin/docs/COMMON-CODE-GUIDE.md` · `appUser/docs/COMMON-CODE-GUIDE.md`)는 이 절을 링크하고 플랫폼 예시만 보탠다.

### 구조 분해 네이밍

```typescript
const { map: officePosition } = useCodeList('OFFICE_POSITION')  // map  → codeType의 camelCase
const { list: roleList }      = useCodeList('ROLE')             // list → camelCase + List
const { data: scheduleTypeData } = useCodeList('SCHEDULE_TYPE') // data → camelCase + Data
```

순수 함수에 `map`을 파라미터로 넘길 때도 동일한 이름 사용 (`toOfficePositionDuty(row, officePosition, officeDuty)`).

### 표시·분기 규칙

- **표시는 `codeName`만** — `codeNickname`·`codeDescription` 표시 폴백 금지. 잘못된 라벨은 서버 codeName 수정이 정본. (`codeNickname`은 서버 API 요청 값 변환 용도로만 허용)
- **raw codeId fallback 금지** — `map[code] ?? code` ❌ → `map[code] ?? ''` (빈 칸이 "공통코드 적재 누락" 신호)
- **UI 분기(아이콘·Badge variant)는 codeId 비교** — codeName 문자열 비교 금지 (서버 라벨 변경 시 회귀)

### 금지 패턴

- 공통코드 값 하드코딩 배열 (`[{value:'A',label:'가입완료'}]` → `useCodeList('MEMBERSHIP_STATUS')`)
- 도메인별 thin-wrapper 훅 (`useMembershipStatusOptions = () => useCodeList(...)`)
- `data.length === 0` 대비 FALLBACK 배열 (인증 화면 한정 — 서버가 항상 제공)
- `list`를 raw 데이터로 사용 (`list`는 `{value,label}`만 — `extension1~5`·`icon`은 `data`)

## 모듈 해석

| 호스트 | TypeScript | 런타임 |
|--------|-----------|--------|
| webAdmin (Vite) | tsconfig paths | `optimizeDeps.exclude: ['@repo/common-code']` + exports |
| appUser (Metro) | tsconfig paths | babel alias → `packages/common-code/src` |

## 참고

- **공통 소비 규칙 정본 = 이 README §소비 규칙** (web+app)
- web 전용 상세(guest 정적 코드·web 패턴 예시·코드타입 스냅샷): `fe/webAdmin/docs/COMMON-CODE-GUIDE.md`
- 모노레포 규칙: `fe/CLAUDE.md` §`@repo/common-code`
