# 디자인 토큰 스캐너 (design-token-scan) — 심층

> 코드에서 **디자인 토큰을 벗어난 하드코딩**(arbitrary className·inline 스타일 값)과 **NativeWind 위반**을 **결정적으로(AI 토큰 0)** 검출하는 비차단 스캐너. `design-token-sync` 자동화 루프(스포크 #2)의 검출 엔진.

- 코드: `scripts/design-token-scan.mjs`(CLI) · `design-token-scan.rules.mjs`(규칙) · `design-token-scan.config.mjs`(allowlist) · `design-token-scan.test.mjs`(node:test 26)
- 설계 정본: `.claude/knowledge/design-qa.md` · `.claude/knowledge/design-token-sync.md`

---

## 1. 왜 필요한가

`rounded-[12px]`·`bg-[#11C5A7]`·`{ color: '#fff' }` 같은 하드코딩은 **완벽히 valid TypeScript** 라 **tsc가 침묵**한다. ESLint도 일반 룰로는 안 잡는다. 그래서 디자인 토큰(색·radius·typography)을 벗어난 값이 조용히 쌓여 **디자인 일관성이 무너진다.**

- `openapi-sync`는 서버 계약 드리프트를 **tsc가 공짜로** 잡아준다(틀린 필드=타입에러).
- 토큰 이탈은 tsc가 못 잡으므로 **코드측 스캐너가 그 "tsc 역할"** 을 한다. = 결정적 검출 엔진.

**원칙**: 검출은 100% 결정적(regex), AI 토큰 0. AI는 결과 위에서 해석·수정만(후속). 시작은 **비차단 리포트**(차단 게이트는 ROI 확인 후).

---

## 2. 어떻게 쓰나

```bash
# fe/ 루트에서
pnpm design-token-scan            # 리포트만 생성, exit 0 (비차단)
pnpm design-token-scan --strict   # 위반 있으면 exit 1 (CI 차단용 — 안정화 후)
```

산출물 (gitignore — `scripts/output/`):
- `design-token-scan.md` — 사람용 표 (rule · severity · file:line · found · suggested)
- `design-token-scan.json` — 기계용 `{ findings[], summary }`

**예외 처리 2가지:**
1. **인라인** — 위반 줄에 `design-token-ignore` 주석을 같은 줄에 두면 그 줄 스킵.
2. **중앙 allowlist** — `scripts/design-token-scan.config.mjs` 의 `ALLOWLIST` 배열: `{ file: '경로부분', rule?: '규칙명' }`. rule 생략 시 파일 전체. (시드: 토큰/래퍼 정의 출처 — `shared/config/theme`(색)·`shared/lib/haptic`(haptics-import)·`shared/components/*bottom-sheet`(bottomsheet-import))

> false-positive를 allowlist로 다스리지 않으면 "검출만 쏟아내는 도구"가 되어 아무도 안 쓴다(도구 사망원인 1위). allowlist는 선택이 아니라 필수.

---

## 3. 무엇을 검출하나 (규칙)

| 규칙 | 계층 | severity | 잡는 것 | 예시 | 제안 |
|------|------|----------|---------|------|------|
| `radius` | Tier-1 | high | arbitrary 모서리 | `rounded-[12px]` | px→토큰 (`rounded-lg`) |
| `color` | Tier-1 | high | arbitrary 색 className | `bg-[#11C5A7]` · `text-[rgb(..)]` | — |
| `typography` | Tier-1 | high | arbitrary 텍스트 크기 | `text-[15px]` | — |
| `spacing` | Tier-1 | warn | arbitrary 여백 | `mt-[13px]`·`gap-[7px]` | — |
| `inline-color` | Tier-2 | high | 스타일 객체 하드코딩 색 | `{ color: '#fff' }` | hex→`colors.xxx` (역인덱스) |
| `inline-radius` | Tier-2 | warn | 스타일 객체 radius | `{ borderRadius: 12 }` | px→토큰 |
| `inline-fontsize` | Tier-2 | warn | 스타일 객체 fontSize | `{ fontSize: 15 }` | — |
| `dynamic-classname` | NativeWind | warn | 템플릿 리터럴 className | `className={\`mt-${x}\`}` | — |
| `flatlist` | NativeWind | high | `<FlatList>` 직접 사용 | `<FlatList .../>` | AppList 사용 |
| `haptics-import` | NativeWind | high | `expo-haptics` 직접 import | `from 'expo-haptics'` | `shared/lib/haptic` |
| `bottomsheet-import` | NativeWind | high | `@gorhom/bottom-sheet` 직접 import | `from '@gorhom/bottom-sheet'` | AppBottomSheet |

- **severity**: `high` = 명확한 토큰/규약 위반 / `warn` = 권장 이탈(spacing·dynamic-classname 등 정당할 수 있음 → 검토 백로그).
- `color` vs `typography`: `text-[#fff]`(색)은 `color`만, `text-[15px]`(크기)은 `typography`만 (중복 없음).

### 베이스라인 (이 레포, 오늘)
```
위반 100 (high 0 · warn 100):  spacing 88 · dynamic-classname 9 · inline-radius 2 · inline-fontsize 1
inline-color 0 · flatlist 0 · haptics-import 0 · bottomsheet-import 0
```
→ **HIGH 규칙 위반 0** = 색상 토큰화·AppList·haptic 래퍼·AppBottomSheet 규약을 코드베이스가 잘 지키고 있다는 강한 신호. 나머지(warn)는 비차단 검토 백로그.

---

## 4. 어떻게 구현됐나

### 파일 구조
```
scripts/
├── design-token-scan.rules.mjs   # 순수 검출 함수 (테스트 대상) — RULES·scanContent·buildColorIndex·isAllowlisted
├── design-token-scan.config.mjs  # 중앙 allowlist
├── design-token-scan.mjs         # CLI — 파일 워크 → scanFiles → JSON/MD 리포트 → exit
└── design-token-scan.test.mjs    # node:test 26 케이스 (무의존)
```
- **무의존**: Node 22 내장만 사용(`node:fs`·`node:test`). 외부 패키지·AST 파서 없음 → 어느 레포에나 드롭 가능.

### 검출 엔진 (`scanContent`)
- `RULES` = `{ name, severity, re(전역 정규식), suggest(매치→토큰|null) }` 배열.
- `scanContent(content)` = 줄 단위로 모든 규칙의 정규식을 돌려 `{ rule, severity, line, col, found, suggested, fixable }` 수집. `design-token-ignore` 줄은 스킵.
- **줄 단위 문자열 스캔** — arbitrary `[...]`·스타일 객체 `prop: value` 모두 한 줄 정규식으로 잡힌다(AST 불필요). 정밀 AST는 후속(§7).

### 색상 역인덱스 (`buildColorIndex`)
- `packages/design-token/src/tokens/colors.ts` 를 읽어 **hex → 토큰 경로**(`#11c5a7` → `colors.primary`) 맵을 모듈 로드 1회 구축(중괄호 depth로 nested 그룹 추적).
- `inline-color` 검출 시 그 hex가 토큰에 있으면 `colors.xxx` 를 **제안**(`suggested`) + `fixable: true`.
- 경로는 `import.meta.url` 기준이라 cwd 무관. colors.ts 없으면 제안 없이 검출만(graceful).

### CLI (`scanFiles` / `main`)
- `SCAN_DIRS`(`webAdmin/src`·`appUser/src`) 워크 → `.ts/.tsx`(test·generated 제외) → `scanContent` → allowlist 적용 → 리포트 작성.
- 비차단(exit 0), `--strict` 시 위반>0이면 exit 1.

### 검증 (TDD)
- `node --test scripts/design-token-scan.test.mjs` — 26 케이스 (각 규칙·역인덱스·allowlist·인라인 ignore·CLI 스모크). 스모크는 `os.tmpdir` 임시파일 사용(커밋 fixture 불필요).

---

## 5. 확장 방법

**새 규칙 추가** (예: `shadow` inline 검출):
1. `rules.mjs` 의 `RULES` 배열에 `{ name: 'shadow', severity: 'warn', re: /.../g, suggest: () => null }` 추가.
2. `test.mjs` 에 검출/미검출 케이스 추가 → `node --test` 통과 확인.
3. 필요 시 `config.mjs` allowlist에 정의 출처 파일 추가.

**제안(suggest)** 이 가능하면(값→토큰 매핑이 결정적이면) `suggest` 함수로 토큰명 반환 → `fixable: true` → (후속) 자동수정 대상.

---

## 6. 다른 레포로 이식 (portability)

현재 **이 레포에 하드코딩**된 부분 — 다른 플랫폼 적용 시 파라미터화 필요:
- `SCAN_DIRS = ['webAdmin/src', 'appUser/src']` (CLI)
- 색상 토큰 경로 `../packages/design-token/src/tokens/colors.ts` (rules)
- NativeWind 규칙(flatlist·haptics·bottomsheet)은 RN(appUser) 전용 — 웹 전용 레포면 비활성/무매칭

> **이식은 프로젝트 #2가 실재할 때** — 그때 실제 구조에 맞는 설정(scan 경로·토큰 출처·규칙 on/off)이 정해진다. 지금 추측 파라미터화는 YAGNI(빈 케이스 추측). 규칙은 그대로 재사용 가능.

---

## 7. 한계 · 후속 (이 레포에선 미진행)

- **regex 기반(Tier-2-lite)** — 멀티라인 import·복잡 스타일 객체는 일부 놓칠 수 있음. 정밀 AST(typescript 컴파일러 API)는 후속.
- **자동수정(`--fix`)** — exact value match + allowlist 한정. 위반이 실제로 쌓이는 프로젝트에서 ROI 확인 후.
- **Figma write-back** — 디자이너가 Figma서 색/타이포 변경 → 토큰 동기화 (MCP `get_variable_defs`).
- **dead/impact 패스** — 역인덱스 구축 시 usage 인덱스 동시 구축 → 미사용 토큰·"이 토큰 바꾸면 N파일 영향".
- **validate-nativewind 훅 단일화** — PostToolUse 훅을 스캐너 lib 호출로 통합(현재 규칙은 스캐너에 흡수, 훅 자체는 별개 유지).

후속은 **프로젝트 #2의 실제 마찰이 우선순위를 정의**한다 (README §4 ROI 가드).
