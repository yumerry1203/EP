# @repo/icons

Moggoji 프론트엔드 모노레포 공유 SVG 아이콘 패키지. webAdmin · appUser가 동일 아이콘 세트를 사용합니다.

## 위치

```
fe/packages/icons/
├── src/
│   ├── {CODETYPE}/          # 공통코드 매핑 (SCREAMING_SNAKE_CASE)
│   │   └── {CODEID}.svg
│   ├── common/              # 범용 아이콘
│   │   └── {name}.svg
│   ├── types.ts             # IconProps, IconComponent (수동)
│   ├── svg.d.ts             # *.svg 모듈 선언
│   ├── index.ts             # named exports (자동 생성)
│   └── map.ts               # getCodeIcon · getCommonIcon (자동 생성)
├── scripts/
│   └── generate.ts
├── package.json
└── tsconfig.json
```

## package.json exports

| export | 파일 |
|--------|------|
| `.` | `src/index.ts` — named import |
| `./map` | `src/map.ts` — `getCodeIcon`, `getCommonIcon` |
| `./types` | `src/types.ts` — `IconProps`, `IconComponent` |

## 특징

- **번들 빌드 없음** — TypeScript/SVG 소스 직접 노출
- **코드 생성**: `pnpm generate:icons` (fe 루트) 또는 `pnpm -F @repo/icons generate` → `src/index.ts` + `src/map.ts`
- **`prepare`**: `pnpm install` 시 `tsx scripts/generate.ts` 자동 실행
- **type-check**: `pnpm -F @repo/icons type-check`
- **폴더 컨벤션**: `src/{CODETYPE}/{CODEID}.svg` — 서버 공통코드 codeType/codeId와 1:1

## 등록된 공통코드 아이콘

| 코드타입 | codeId | 비고 |
|----------|--------|------|
| `GENDER` | M, M_on, F, F_on | |
| `SCHEDULE_TYPE` | BQ, ED, ET, ML, MV, RM, TR | |
| `TRANSPORT_TYPE` | AIR, AIR_on, BUS, BUS_on | |
| `common/` | placeholder | 범용 |

`OFFICE_POSITION` · `OFFICE_DUTY` 등 SVG 없는 코드타입은 DataGrid `readFormat` 등 **텍스트 치환만** 사용.

## SVG 추가 절차

1. SVG 배치 — 공통코드: `src/{CODETYPE}/{CODEID}.svg` · 범용: `src/common/{name}.svg`
2. `pnpm generate:icons`
3. 생성된 `src/index.ts`, `src/map.ts` 커밋

> `index.ts`, `map.ts` **직접 수정 금지** — 항상 generate로 재생성.

## 사용법

### Named import (tree-shaking 권장)

```typescript
import { TransportTypeBus } from '@repo/icons'

<TransportTypeBus width={24} height={24} color="#333" />
```

네이밍: `{FolderPascalCase}{FilenamePascalCase}` — `TRANSPORT_TYPE/BUS.svg` → `TransportTypeBus`

### 동적 lookup

```typescript
import { getCodeIcon, getCommonIcon } from '@repo/icons/map'

const Icon = getCodeIcon('TRANSPORT_TYPE', 'BUS')
const Placeholder = getCommonIcon('placeholder')
```

### 공통코드 + 아이콘

```typescript
import { useCodeList } from '@repo/common-code'
import { getCodeIcon } from '@repo/icons/map'

const { data } = useCodeList('TRANSPORT_TYPE')
const options = data.map((item) => ({
  value: item.codeId,
  label: item.codeName,
  icon: getCodeIcon('TRANSPORT_TYPE', item.codeId),
}))
```

## 타입

```typescript
import type { IconProps, IconComponent } from '@repo/icons/types'
```

## 모듈 해석

| 호스트 | TypeScript | SVG → 컴포넌트 |
|--------|-----------|----------------|
| webAdmin | tsconfig paths | `vite-plugin-svgr` |
| appUser | tsconfig paths | `react-native-svg-transformer` |

## 주의

- `getCodeIcon`은 map.ts에서 **전체 아이콘 import** — 번들 크기 영향. 정적 UI는 named import 우선
- SVG 파일명은 서버 `codeId`와 **대소문자까지** 일치
