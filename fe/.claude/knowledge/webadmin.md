# webAdmin 레퍼런스

> 현재 코드베이스 기준. 실제 코드가 항상 진실.

## shared import (배럴 없음)

- `fe/webAdmin/src/shared` 아래 **`index.ts` 재export 배럴 없음**.
- 항상 **구체 모듈**에서 import: 예) `@/shared/ui/button`, `@/shared/components/data-grid`, `@/shared/hooks/useAlert`, `@/shared/lib/validation/auth`, `@/widgets/layout/AdminLayout`.
- Jest `jest.mock` 도 동일하게 실제 파일 경로를 모킹한다.
- **Radix headless 원본(`shared/primitives`)은 `shared/ui` 래퍼를 통해서만** — `features`·`widgets`·`entities`에서 `@/shared/primitives` 직접 import 금지(ESLint `no-restricted-imports`로 차단). (사람용 상세: `docs/ARCHITECTURE.md` §4.1)

## Phase 4 도메인 네스팅

`features/` 최상위 **9개**: `account`, `auth`, `client`, `company`, `event`, `masking`, `mypage`, `notification`, `sms`

- `features/event/`: event-list, schedule, member, room, transport + 루트 `SelectEvent.tsx`
- `features/company/`: company-list, group, orgnz, hrCode
- `features/auth/`·`features/account/`·`features/client/`·`features/notification/`·`features/sms/`: flat (인증·계정·회사 상세·알림·SMS)
- `features/masking/`: PII 마스킹 해제 orchestration (cross-domain)
- `features/mypage/`: flat
- 자식→부모 루트 import: ✅ (schedule/ui/ → ../../SelectEvent)
- 형제 서브도메인 간 import: ❌
- 크로스 도메인 import: ❌
- 부모→자식 import: ❌

## 행사 도메인 라우트 진입 fresh data

> 상세 계약 전체는 아래 [§행사 도메인 — fresh data·옵션일정 계약](#행사-도메인--fresh-data옵션일정-계약-architecture-10-상세). 추가 팩트:

- **`selectedEventClientNo`**: `useEventSelectionStore`에 추가된 행사 주관 회사 PK. `getEvent` 응답 `clientNo`로 hydrate(`eventSelectionHydration.ts`). 모든 event 하위 도메인(transport·member·room·unsigned)의 조직 옵션/트리 OWNER 스코핑에 사용
- **`useEventScopedClientNo`** (`features/event/useEventScopedClientNo.ts`): event 하위 도메인용 공통 훅. OWNER면 `selectedEventClientNo`, 그 외 권한은 `undefined`(서버 토큰 회사 강제). transport(`useOrgnzList`)·member·room·unsigned(`useOrgnzTree`) 4곳에서 사용. unsigned는 조직 트리 스코핑 외에 **엑셀 다운로드 API `targetClientNo` 전달**에도 동일 반환값을 재사용(`useUnsignedParticipantModal.handleDownload`). 직접 `useAuthStore`+`usePermissions`+`useOrgnzTree` 합성 패턴 대신 이 훅으로 통일

## FSD 위반 패턴 (문서화된 예외)

- `MobileAuthPhoneBinding`·`MobileAuthCodeBinding`·`MobileAuthBinding` → `shared/types/mobileAuth.ts` 배치
- `MemberListFilterValues`에 도메인 필드 있어 `features/event/` 루트 배치 (shared 위반 방지)

## 헤더 조직 전환 (`getSwitchClient`)

- 성공 직후 **전환 응답 이전의 RT/AT로 롤백하지 않음** — 서버가 RT를 회전시키면 예전 토큰 복원이 연쇄 로그아웃을 유발.
- `getUserContext`는 `getUserContextAfterSwitchWithRetry`: 레이트리밋(429·`BIZ_ERROR_CODES.TOO_MANY_REQUESTS`=`13005`) 시 지수 백오프·최대 5회.
- 재시도 후에도 실패하면 응답 `stepData`가 LoginComplete 형태이고 AT가 전환 응답과 일치할 때만 `setAuth` + `revoke()` 폴백 — `ME_QUERY_KEY` invalidate 없음(authEpoch 증가 → useGetMe 자동 재조회).

## 공통코드

- `useCodeList(codeType, excludeDisplayN?)` 단일 진입점 (`data` + `list` + `map` 동시 반환). 두 번째 인자 `excludeDisplayN: true`이면 `list`만 `displayYn === 'N'` 제외 (`data`·`map`은 항상 전체)
- 그리드 유틸에 코드명 필요 시 `map` 을 **파라미터로 직접 주입**: `const { map: role } = useCodeList('ROLE')` → `toGridRow(m, role)` (네이밍 컨벤션: COMMON-CODE-GUIDE §구조 분해 네이밍 컨벤션)
- `list.map((o) => [o.value, o.label])`로 `map`을 수동 재구성하지 말 것 — `useCodeList`가 반환하는 `map`을 그대로 구조 분해 (`{ map: participationLabelMap } = useCodeList('PARTICIPATION_STATUS')`)
- `MembershipStatus`: codeId `'A'|'P'|'E'|'LR'|'L'|'IC'` (`MEMBERSHIP_STATUS_VALUES`, `@repo/api/member`. IC=INVITE_CANCELED)

## 알림 시스템

- **흐름**: `getNotificationList` + `POST /sys/v1/sse/connect`, body **`{}`** (Thin-event B). AT는 `auth-access-token` localStorage 공유. SSE 이벤트 시 목록 invalidate / 공통코드 jitter refresh.
- Gateway: 시스템 경로 `POST /sys/v1/sse/connect` (`buildSysApiUrl`, `@/shared/config/api` 경유). Bearer + `@microsoft/fetch-event-source`.
- 이벤트: `notification-arrived`, `client-notification-arrived`, `notification-read`, `common-code-changed`, `code-mapping-changed`, `force-logout`, … (`sseThinCatalog.ts`). **이벤트 상수**: `SSE_THIN_EVENT.*` (서버 카탈로그 기준) — `FORCE_LOGOUT_THIN_TYPE` 같은 로컬 상수 사용 금지
- `openWhenHidden: true`
- **`useNotificationSSE` `accessToken` dep**: `accessToken?: string | null`을 options에 포함하고 `useEffect` deps에 추가. F5 후 만료 AT → 인터셉터 refresh 성공 → `setTokens` → Zustand `accessToken` 갱신 → `useEffect` 재실행 → SSE 재연결. `NotificationInit`은 `useAuthStore(s => s.accessToken)` 구독으로 AT 변경을 반응형으로 감지해 넘긴다
- **`force-logout` 처리**: SSOT **`ef/server-docs`** — `fe` 루트 기준 `../server-docs/docs-api/event-catalog/force-logout-reason-messages.md` (9종 `RevocationReason`). `CLIENT_SWITCH`는 **SSE에서 noop** (AuthInit storage). **`WEB_SINGLE_SESSION`**: 조직 전환 직후 서버 신호 오탐 방지 — `isSwitchClientInProgress()` **또는** `singleSessionGrace`(`shared/lib/auth/singleSessionGrace.ts`). 그 외: `isAuthenticated` guard → `clearAuth` → `navigate('/')` → 확인용 `alert`. dedup 등은 `NotificationInit` / `useNotificationSSE` 주석 참고

## queryKeys 패턴 (2-tier)

entities 조회 훅과 sub-domain features의 queryKey 위치가 다르다:

- **entities 조회 훅**: 각 훅 파일에 **인라인 export** — `entities/event/useGetEventList.ts` → `EVENT_LIST_QUERY_KEY_BASE`, `useGetEventDetail.ts` → `EVENT_DETAIL_QUERY_KEY` + `eventDetailQueryKey(eventCode)`. entities 전용 `queryKeys.ts` 집중 파일은 두지 않는다.
- **sub-domain features** (15+ 파일 도메인): `features/<domain>/<sub-domain>/queryKeys.ts` 에 **키 factory**(예: `scheduleKeys`)·**여러 mutation이 공유하는 `invalidate*Queries(qc)` 비동기 함수**·선택적으로 **`useInvalidate<Domain>`** 훅을 둔다. 조회용 `*_QUERY_KEY` 문자열 배열의 **정본은 entities 훅 파일**이다.
  - 예: `invalidateRoomAssignmentDomainQueries`, `invalidateMemberQueriesForEvent`, `invalidateOrgnzQueries`, `invalidateGroupQueries`; 일정 도메인은 `scheduleKeys.all` 무효화 등.
- **flat 도메인** (account·mypage·client·notification·sms·hrCode·company-list): 보통 개별 훅 파일에 인라인 선언·무효화; 필요 시 소규모 `queryKeys.ts` 가능.
- **예외 (변경 금지)**: `entities/auth/useGetMe.ts`의 `ME_QUERY_KEY` / `meQueryKey(authEpoch)` — authEpoch 기반 세션 격리 특수 패턴. `invalidateQueries({ queryKey: ME_QUERY_KEY })`는 prefix 매칭으로 모든 epoch 쿼리 무효화

## useListPagination (서버 페이지네이션 표준 훅)

- 위치: `shared/hooks/useListPagination.ts`
- 리스트 화면 서버 페이지네이션 = `useListPagination()` 한 줄
- 반환: `{ pageNum, pageSize, skip, handlePageChange, handlePageSizeChange, resetPage, goToPage }`
  - `pageNum`: 1-based, API 요청에 직접 전달
  - `skip`: `(pageNum-1)*pageSize` 파생값, DataGrid `skip` prop 전달용
  - `handlePageChange`: DataGrid `onPageChange` (`DataGridPageChangeEvent`) 전달용
  - `goToPage(page)`: 커스텀 `Pagination` 컴포넌트 `onPageChange` 전달용 (1-based)
  - `resetPage()`: 필터 변경 시 1페이지 초기화 (`useEffect` deps에서 호출)
- **클라이언트 사이드 페이지네이션(DataGrid `pageable` 단독)에는 사용하지 않음**

## Pagination 컴포넌트 (1-based API)

- 위치: `shared/ui/pagination.tsx`
- `currentPage` prop: **1-based**
- `onPageChange` 콜백: 1-based 페이지 번호 수신
- 서버 페이지네이션과 연동 시 `useListPagination`의 `goToPage`를 `onPageChange`에 전달
- `currentPage={0}` 형태의 0-based 사용 금지
- 페이지 번호 표시: **고정 블록** 방식 — `maxPageButtons`(기본 9) 단위로 구간이 고정되어 현재 페이지를 눌러도 번호 위치가 이동하지 않음 (1~9 → 10~18 → …)

## PII 마스킹 해제

### 서버 API (`@repo/api/pii-mask-unlock`)

- `grantMaskUnlock`(10분 TTL), `refreshMaskUnlock`(TTL 재연장, SMS 불필요, grant와 rate limit 공유), `revokeMaskUnlock`(즉시, 멱등)
- 허용 역할: O/R/A/P. USER(U) 차단 (`36002`). Rate limit: 1시간 5회 (`38002`)
- SMS 인증 `authType=MU` → `insertAuthSmsAuth` / `updateAuthSmsAuthVerify` 후 `authKey`로 grant

### webAdmin 클라이언트 (권한 API 우선 → 로컬 세션 → 캐시)

**원칙**: 서버에서 마스킹 해제 **권한**을 발급/회수한 뒤에만, 로컬 UI 상태와 화면 데이터가 그에 맞춰진다. React Query 캐시 무효화는 OpenAPI·정적 HTML 명세에 없고 **FE 책임**이다.

| 파일 | 역할 |
|------|------|
| `features/masking/useMaskingToggle.ts` | MU 팝업·`grantMaskUnlock` / `refreshMaskUnlock`(연장) / 수동 `revokeMaskUnlock` orchestration |
| `features/masking/useRequireMaskingAuth.ts` | 보호 페이지/팝업의 **마운트 가드** — mount(또는 enabled false→true) 1회 체크 후 호스트에 트리거 요청 |
| `features/masking/useMaskingEnabled.ts` | 세션 활성 여부 wrapper — 다른 features는 **반드시 이 훅** 사용 (`entities/masking/store` 직접 import는 `*_CROSS_DOMAIN_STORE_BAN` 위반) |
| `features/masking/useMaskingCountdown.ts` | TTL 남은 시간(초) 카운트다운 — widgets/header 등 외부 소비처용 wrapper |
| `features/masking/maskingAuthHostStore.ts` | 가드 ↔ 호스트 연결 store (휘발성 트리거) |
| `features/masking/ui/MaskingAuthHost.tsx` | 글로벌 단일 인증 팝업 호스트(AppProviders에 1회 마운트; AlertProvider 패턴) |
| `entities/masking/store.ts` | `enabled`·TTL·`localStorage` persist, 크로스탭 동기화 (`withMaskingPersistWriteSuppressed` ping-pong 방지) |
| `app/providers/MaskingSessionProvider.tsx` | TTL 타이머·탭 복귀 만료·로그아웃 시 로컬 정리 |

**성공 순서 (수동 토글)**

1. **해제(grant)**: MU·사유 팝업 → `grantMaskUnlock` 성공 → `maskingGrant(response)` → `queryClient.invalidateQueries({ refetchType: 'active' })`
2. **연장(refresh)**: 헤더 "연장" 버튼(마스킹 활성 시만 표시) → `refreshMaskUnlock` 성공 → `maskingGrant(response)` → 동일 `invalidateQueries`. SMS 재인증 불필요. rate limit은 grant와 합산(1시간 5회). `38003 PII_MASK_UNLOCK_NOT_GRANTED` 시 grant 없음/만료 에러
3. **재마스킹(revoke)**: 확인 팝업 없음 — 헤더 스위치만 낙관적 OFF → `revokeMaskUnlock` 성공 → `maskingRevoke()` → 동일 `invalidateQueries` (API 실패 시 스위치 복귀·알림, Zustand 세션은 해제 유지)

**TTL 만료** (`MaskingSessionProvider`): `revokeMaskUnlock` 시도 후 → `revoke()` → `invalidateQueries({ refetchType: 'active' })` (서버 Redis는 이미 만료됐을 수 있어 회수 API는 감사·멱등 정리용으로 catch 허용)

**금지**: `resetQueries()`로 전 캐시 날리기(과도). Zustand `maskingRevoke`는 `revokeMaskUnlock` 성공 **후**에만 호출(스위치 표시만 revoke 직후 낙관적 OFF).

### 마운트 가드 (회사 상세 / 구성원 수정 팝업)

마스킹된 데이터가 폼에 채워진 상태에서 사용자가 모르고 저장하면 마스킹 문자열이 그대로 서버로 전송되는 사고 방지.

| 위치 | 호출 |
|------|------|
| `routes/_authenticated/company/detail.tsx` (페이지 컴포넌트) | `useRequireMaskingAuth()` |
| `features/company/group/list/ui/popup/MemberEditPopup.tsx` | `useRequireMaskingAuth({ enabled: open })` |
| `features/company/company-list/ui/CompanyForm.tsx` | `useMaskingEnabled()` 구독 + `<fieldset disabled={!maskingEnabled}>` 로 모든 입력·저장 버튼 감쌈 |
| `MemberEditPopup.tsx` | `useMaskingEnabled()` + `<fieldset disabled={!maskingEnabled}>` + Popup `confirmDisabled={... || !maskingEnabled}` + RadioCardGroup 명시 disabled |

**원칙**
- 진입 자체는 항상 허용(라우트 가드·클릭 인터셉트 없음) — 마스킹 데이터 그대로 표시해 컨텍스트 파악
- 미인증/만료 시 폼 전체 disabled — 조회만 가능, 수정·저장 차단
- 수정 시도는 서버가 마스킹 세션 기반으로 거부 → 전역 `MutationCache.onError` 핸들러가 알림
- TTL 만료 시 자동 재트리거 안 함 — 사용자가 닫은 팝업을 다시 띄우면 작업 흐름 방해. 재인증은 헤더 토글
- 마스킹과 무관한 버튼(목록보기 등)은 fieldset 밖에 둠

상세: `webAdmin/docs/FRONTEND-DEVELOPMENT-GUIDE.md` §4.7

## features/auth Lottie 애니메이션 패턴

### 파일 구조 (`features/auth/result/` 서브도메인 — lib/ 서브디렉토리 없음)

```
features/auth/result/
├── loadPublicLottieJson.ts        # public/ JSON fetch + module-scope Map 캐시 (중복 fetch 방지)
├── authLottieParticleSync.ts      # 파티클 버스트 임계치 상수 + src 기반 헬퍼
├── resultVariants.tsx             # ResultVariantMedia 타입·variant 데이터·파티클 상수
└── ui/
    ├── AuthResultIllustration.tsx # 히어로 + Confetti 오케스트레이션 (burstResetKey)
    ├── ResultAuthMedia.tsx        # 정적/Lottie 히어로 렌더러 (readyForSrc 가드)
    └── ResultAuthParticles.tsx    # Confetti Lottie 레이어 (scale×4, loop=false)
```

### 핵심 패턴 1 — `readyForSrc` 레이스 가드

src가 변경되면 `animationData` 로드가 비동기로 일어난다.
이 짧은 윈도우 동안 직전에 표시하던 Lottie 인스턴스에 새 threshold 리스너가 붙는 것을 막기 위해 `readyForSrc` 상태를 사용한다.

```typescript
const [animationData, setAnimationData] = useState<unknown>(null)
const [readyForSrc, setReadyForSrc] = useState<string | null>(null)

useEffect(() => {
  let cancelled = false
  void loadPublicLottieJson(src).then((data) => {
    if (!cancelled) { setAnimationData(data); setReadyForSrc(src) }
  })
  return () => { cancelled = true }
}, [src])

// enterFrame 리스너 부착 시 readyForSrc !== src 이면 붙이지 않는다
useEffect(() => {
  if (!onHeroFrameProgress || animationData == null || readyForSrc !== src) return
  // ... tryAttach()
}, [animationData, onHeroFrameProgress, readyForSrc, src])
```

### 핵심 패턴 2 — 동일 src variant 재마운트 (`key={burstResetKey}`)

R·A·P·U가 같은 Frecracker src를 공유할 때, `loop={false}` Lottie는 variant 전환 시 re-mount 없이는 애니메이션이 멈춘 채로 남는다.
`key={burstResetKey}` (`${illustrationKey}:${kind}:${src}`)를 `<ResultAuthMedia>`에 전달해 variant 전환마다 강제 re-mount한다.

```tsx
<ResultAuthMedia
  key={burstResetKey}   // ← same src라도 variant별 re-mount 보장
  heroLottieRef={...}
  media={media}
  onHeroFrameProgress={...}
/>
```

### 핵심 패턴 3 — 조기 threshold miss 방지 (`onFrame()` 즉시 호출)

Frecracker threshold = 0.09 (9%) — animation이 이미 임계치를 지나쳤거나 종료된 후 enterFrame 리스너가 붙으면 버스트가 발동하지 않는다.
리스너 부착 직후 `onFrame()`을 1회 수동 호출해 이를 방지한다.

```typescript
item.addEventListener('enterFrame', onFrame)
// ← 즉시 체크: loop=false 시 이미 종료된 경우 대비
onFrame()
```

### 핵심 패턴 4 — 파티클 버스트 리셋 (`burstResetKey` effect)

variant 전환 시 이전 파티클 잔여 재생을 정리하고 `burstFired` ref를 초기화한다.

```typescript
useEffect(() => {
  burstFired.current = false
  if (isStaticHero) {
    particleRef.current?.goToAndPlay(0, true)  // 정적: 즉시 재생
  } else {
    particleRef.current?.goToAndStop(0, true)  // Lottie: frame 0에서 정지 대기
  }
}, [burstResetKey, isStaticHero])
```

### 모듈 스코프 style 상수 패턴

컴포넌트 외부 고정 style 객체는 매 렌더 재생성을 막기 위해 모듈 스코프에 선언한다.

```typescript
const PARTICLE_BACKDROP_STYLE: CSSProperties = { height: 91, width: 90 }
const PARTICLE_SCALE_STYLE = { transform: 'scale(4)' } as const
```

### QR 플레이스홀더 정책

`VITE_APP_QR_URL` env가 없을 때도 QR 카드를 표시한다 (`qrUrl ?? ''`).
이는 스토어 출시 전 디자이너 UI 검수용 플레이스홀더이며, 출시 시 URL만 env에 설정한다.

```typescript
// ✅ qrText가 있으면 항상 카드 표시 (qrUrl은 빈 문자열 fallback)
{v.qrText && <AppDownloadQrCard qrText={v.qrText} qrUrl={v.qrUrl ?? ''} />}
```

## 서버 인가 아키텍처 (FE 참고)

> SSOT: `ef/server-docs/docs-claude/02_security/AUTHORIZATION.md`

서버는 **`@RequireXxxPermission` AOP**로 모든 CUD 엔드포인트에 Tenant Guard를 적용한다. FE에서 알아야 할 핵심만 요약:

### 도메인별 인가 특성

| 도메인 | 어노테이션 | Tenant Guard | FE 영향 |
|--------|-----------|-------------|---------|
| USER | `@RequireUserPermission` | ✅ (clientNo 격리) | 타 회사 유저 접근 시 에러 |
| ORGNZ | `@RequireOrgnzPermission` | ✅ | 타 회사 조직 접근 시 에러 |
| EVENT | `@RequireEventPermission` | ✅ | 타 회사 행사 접근 시 에러 |
| CLIENT | `@RequireClientPermission` | ❌ (NoTenantGuard) | 자사 데이터만 — 서버 implicit |
| CODE | `@RequireCodePermission` | ❌ (NoTenantGuard) | 공통코드 — 회사 무관 |
| **MYPAGE** | `@RequireMypagePermission` | ❌ (SELF mode) | 본인 데이터만 반환 (userNo 일치 검증) |
| **NOTIFICATION** | `@RequireNotificationPermission` | ❌ (SELF mode) | 본인 알림만 반환 |
| PII | `@RequirePiiPermission` | ❌ | PII 해제 권한 — USER(U) 차단 |

### OWNER(GLOBAL) cross-tenant 정책 (Option A)

- **`insertEvent`**: OWNER는 `clientNo` 필드에 타 회사 PK 지정 가능. CLIENT scope는 본인 회사만.
- 서버가 `tokenClientNo`로 자동 채우므로 FE가 `clientNo` 미전송 시 항상 본인 회사 등록.
- FE 폼에서 OWNER UI가 필요한 경우에만 `clientNo` 필드를 노출.

### 조직 목록/트리 회사 스코핑 (`targetClientNo` — OWNER 한정)

- `getOrgnzList`·`getOrgnzTree` 모두 `targetClientNo` 미전달 시 OWNER = **전사(전체 회사)** 반환. 그 외 권한은 서버가 토큰 회사 강제.
- `useOrgnzList(enabled, clientNo?)` — clientNo 전달 시 `targetClientNo`로 요청, queryKey에 포함해 회사 전환 시 캐시 격리.
- `useOrgnzTree(requestClientNo?)` — 동일 패턴.
- **event 하위 도메인**: `useEventScopedClientNo()`를 통해 `selectedEventClientNo`(getEvent 응답 clientNo)→`useOrgnzList`/`useOrgnzTree` 주입. 직접 합성(`useAuthStore`+`usePermissions`) 대신 이 훅 사용.
- **구성원 초대 orgnzClientNo**: `getOrgnz` 응답에 clientNo 없음. `GroupList` 행클릭 시 `OrgnzListDtoV1.clientNo`(조직 목록 행에는 있음)를 search param으로 전달 → `detail.tsx` → `MemberList.orgnzClientNo`로 연결.
- `insertInviteUser`에 회사 필드 없음 — orgnzNo로 서버가 회사를 파생. 행사-회사 불일치 시 code:-1 "선택한 행사가 대상 회사 소속이 아닙니다"(전용 BIZ 코드 없음).

### 목록 검색 API — searchList 전송 (server-docs 정본)

- `getEventList`, `getUserList`(구성원) 등 list API의 검색은 `searchList: [{searchKey, searchValue, searchType}]`가 서버 정본 경로. top-level 검색 필드(`eventCode`·`eventTitle`·`userName` 등)는 미문서화/deprecated.
- **searchType**: `E`=equals(정확일치) / `L`=like(부분검색). 강제 규칙:
  - `USER_NAME`·`EMAIL`·`MOBILE_NO` = **E only** (서버 해시 equals, LIKE 미지원)
  - `USER_CODE` = **L** (서버 "USER_CODE만 LIKE 지원")
  - `EVENT_CODE` = **E** (`@repo/api` 주석 "단건 분기")
  - `EVENT_TITLE` = **L** (server-docs 예시)
- **이미 정상**: `getClientList`(회사목록)·`getOrgnzList`(조직목록). **검색 미지원**: `getOrgnzMemberList`·`getHrCodeList`.
- **예외**: `getEventParticipantList`는 `EventParticipantSearchListItemV1`에 USER_CODE 없어(NICKNAME/EMAIL/MOBILE_NO만) `userCode`를 top-level 유지 — @repo/api 정본.

### CUD 경로 prefix 컨벤션 (서버 정책 — FE 참고용)

`update*` / `insert*` / `delete*` / `upload*` 4개만 사용. `cancel*`·`process*` 같은 비-컨벤션은 서버에서 거부됨. FE API 함수명도 이 규칙에 맞추면 혼동 없음.

## Sub-feature + Implicit Shared (15+ 파일 도메인)

> 정본: `webAdmin/docs/ARCHITECTURE.md` §2.B · `webAdmin/src/features/**`

도메인 총 파일 수 ≥ 15이면 use-case 단위 서브피처 폴더로 분리.

```
features/<domain>/<sub-domain>/
├── queryKeys.ts          ← <camelCaseDomain>Keys factory + useInvalidate<Domain>
├── types.ts / utils.ts   ← root file = implicit shared (모든 서브피처가 import 가능)
├── <Master>.tsx          ← assembly point (서브피처 자유 import)
├── <CrossSubFeatureUI>.tsx
├── *.test.ts             ← test co-location (소스 옆, __tests__/ 폴더 금지)
├── _mock/
└── <use-case-a>/ <use-case-b>/
    ├── use*.ts · *.utils.ts · *.test.ts
    └── ui/ <Page>.tsx · popup/ <Modal>.tsx
```

**4가지 핵심 룰**:
1. **root file = implicit shared** — 모든 서브피처 import 가능
2. **Master/cross-sub-feature 컴포넌트는 root** (assembly point)
3. **서브피처 간 형제 직접 import 금지** (ESLint 강제)
4. **cross-domain UI/유틸 → `entities/<domain>/`** (props injection 패턴 폐기)

**적용 도메인**: event/schedule·auth·company/group·event/transport·event/event-list·event/member·company/orgnz·event/room
**flat 유지 도메인**: account·mypage·client·notification·sms·company/hrCode·company/company-list

## useGuestCodeList (비인증 화면)

`CommonCodeProvider`는 `isAuthenticated && clientNo !== null && authReady` 조건이 충족될 때만 서버 fetch를 수행한다. 비인증 화면(`/auth/sign-up`, 아이디/비밀번호 찾기 등)에서는 `useCodeList`가 빈 배열을 반환한다.

- **비인증 화면**: **`useGuestCodeList`** (`shared/hooks/useGuestCodeList.ts`) 사용. `useCodeList`와 동일 시그니처 `{ data, list, map, isLoading }` 반환
- **SSOT**: `shared/constants/guestCommonCodes.ts` — `GUEST_COMMON_CODES` (현재: `GENDER`)
- **인증 화면에서 `useGuestCodeList` 사용 금지**. 비인증 화면에서 `useCodeList` 사용 금지 (빈 결과만 반환)
- 도메인 래퍼가 필요하면 `useGuestXxx` 형태로 별도 export (예: `useGuestGenderOptions`)

## mutation 패턴 (낙관적 업데이트 금지)

**표준**: try/catch handler + invalidateQueries (서버 응답 후 재조회)
**금지**: `queryClient.setQueryData` 선행 낙관적 업데이트 + 롤백 패턴 — SSE·polling 화면에서 불필요하고 실패 시 복잡도가 높아짐

**에러 alert 전역 위임**: `MutationCache.onError` 전역 핸들러(`shared/config/query-client.ts`)가 서버 `message`가 있는 에러를 `AlertProvider`로 자동 표시. 각 훅의 catch에서 `alert.error(getApiErrorMessage(...))` 호출 **금지** (이중 표시).

```typescript
// ✅ 표준 — try/catch handler + 에러는 전역 핸들러에 위임
export const useUpdateGroup = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const mutation = useMutation({ mutationFn: updateGroup })
  const handleUpdate = useCallback(async (data: GroupFormData) => {
    try {
      await mutation.mutateAsync(data)
      await alert.success(MSG.group.memberUpdated)  // 문구는 MSG 카탈로그 (shared/messages/ko.ts)
      queryClient.invalidateQueries({ queryKey: ['group'] })
    } catch {
      // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
    }
  }, [mutation, alert, queryClient])
  return { handleUpdate, isPending: mutation.isPending }
}

// ✅ 특수 비즈 에러 코드 분기가 필요한 경우 — meta: { silent: true } + onError 직접 처리
const mutation = useMutation({
  meta: { silent: true },
  mutationFn: someApi,
  onError: (error) => {
    const { code, message } = parseApiError(error)
    if (code === BIZ_ERROR_CODES.SOME_SPECIAL_CODE) { /* 특수 UI 처리 */ return }
    if (message) void alert.error(message)
  },
})

// ❌ 금지 — catch에서 alert.error(getApiErrorMessage(...)) (전역 핸들러와 이중 표시)
} catch (error) {
  alert.error(getApiErrorMessage(error, ''))  // ← 금지 (전역이 이미 표시)
}
```

**store 값 null guard (`mutationFn` 내부)** — store에서 읽은 값(예: `selectedEventCode`)이 `null`일 수 있으면 `?? ''` 폴백 대신 `Promise.reject` early return (에러는 전역 `MutationCache.onError`):

```typescript
// ✅ store null guard 패턴 — useInsertTransport·useUpdateTransport·useDeleteSchedule 등 동일 방식
const eventCode = useEventSelectionStore((s) => s.selectedEventCode)

const mutation = useMutation({
  mutationFn: (data: SomeRequest) => {
    if (!eventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
    return someApi({ ...data, eventCode })
  },
})

// ❌ 금지 — null 폴백 빈 문자열 (서버에 잘못된 요청 전송)
mutationFn: (data) => someApi({ ...data, eventCode: eventCode ?? '' }),
```

**meta: { silent: true } 사용 대상**: auth 뮤테이션(DEVICE_CONFLICT 등 특수 에러 자체 처리), 특수 비즈 에러 코드 분기 필요 뮤테이션(초대 accept/reject·`useInviteSignup`·`useGetInviteInfo` — SSOT `inviteApiError.ts`).

**초대 `INVITE_*` 분기 SSOT**: `features/auth/inviteApiError.ts` (+ `inviteApiError.test.ts`) — `resolveInviteGuestFlowError`(게스트), `shouldRemoveStaleInviteFromPendingList`(회사 선택). `31804`만 로그인 유도; 구성원 초대 API는 전역 핸들러.

**객실 불러오기 UI**: `getEventRoomStayList` → `EventRoomStayListDtoV1` 4필드만. OpenAPI 정본 · [ARCHITECTURE §13 객실 API](../../webAdmin/docs/ARCHITECTURE.md). 대시보드 인원 집계는 `getEventRoomDashboard` 별도.

**예외(문서화 필수)**: 알림 읽음 처리(`useNotificationActions`)는 SSE 지연 완화를 위해 낙관적 업데이트 유지. 추가 시 CLAUDE.md에 사유 명시.

### 다단계 mutation 레이어 분리 (옵션일정에서 정립 — 엑셀·staging 플로우 일반 규칙)

> 정본 사례: `features/event/schedule/option-schedule/` (`useOptionScheduleSetForm`·`useStagingBulkUpload`·`useOptionSchedulePersonnelManagement`)

1. **staging 분리** — 다단계 엑셀 플로우는 mutationFn 에서 upload+검증까지만. 저장 confirm 은 UI 대기 (`setQueryData` 선반영 금지).
2. **GET→UPDATE 갭 방어** — 부분 수정에 PATCH 전용 엔드포인트가 없으면 FE 가 GET 으로 기존값을 읽어 update payload 에 보존(`useOptionSchedulePersonnelManagement` 의 data-loss guard 주석 참조).
3. **staging 단계 서버 검증 실패는 비즈 분기** — `meta: { silent: true }` + UI 에서 failed 상태로 재편집 유도 (전역 alert 아님).
4. **성공 후 무효화는 도메인 `invalidate*` 헬퍼** — `invalidateQueries` 인라인 나열 금지.
5. try/catch+성공 alert 반복은 sub-domain root `runWithAlert` 형 헬퍼로 추출 (단일 훅이면 파일 내부 헬퍼).

## 공통 유틸 규칙

- **전화번호 unformat**: `.replace(/\D/g, '')` 직접 사용 금지 → `formatPhone.unformat()` 사용 (`@/shared/lib/format`)
- **파일 다운로드**: `URL.createObjectURL` + `createElement('a')` 인라인 패턴 직접 작성 금지 → `downloadBlob(blob, '파일명.xlsx')` 사용 (`@/shared/lib/downloadBlob`). features 코드에서 `downloadBlob` 직접 호출도 금지 (`onSuccess` 인라인·`async` 콜백 내부 모두) — 예외 없이 `useExcelDownload` (`@/shared/hooks/useExcelDownload`) 로 교체. vars 있는 경우: `useExcelDownload<string>({ mutationFn: (key) => downloadXxx(key), buildFilename: () => '파일명.xlsx' })` → `.mutate(key)`


---

## 설계 결정 배경 (Design Rationale — ARCHITECTURE §2.C 상세)


> 위 규칙들의 "무엇"이 아니라 **"왜"** — 인수인계 후에도 규칙을 바꿀 때 트레이드오프를 재평가할 수 있도록 남긴다.

**왜 도메인 네스팅인가 (표준 FSD flat slice 대신)** — 사이드바 2개 도메인(행사·운영) 아래 수십 파일이 모인다. flat slice 로 두면 형제 기능 간 임의 import 가 늘고, 그걸 막는 ESLint 제약이 slice 수만큼 늘어난다. `features/<도메인>/<서브>` 2단 구조는 "도메인 루트만 공개"라는 한 가지 규칙으로 경계를 강제할 수 있다. **포기한 것**: import 경로가 3-depth 로 길어짐. **얻은 것**: 경계가 lint 로 기계 강제됨, 대형 도메인 스케일.

**왜 15+ 파일이 sub-feature 분리 기준인가** — 10개 이하 도메인은 flat 이 오히려 단순하다(폴더 점프 비용 > 격리 이득). 15개를 넘으면 form/list/bulk 같은 use-case 가 자연 분리돼 폴더가 복잡도를 줄인다. 숫자는 경험칙 — 분리 "적합성"(use-case 경계 존재)이 우선 조건.

**왜 implicit shared (root file) 인가 (명시적 `shared/` 폴더 대신)** — sub-domain root 의 `types.ts`·`queryKeys.ts` 는 모든 sub-feature 가 쓰는 SSOT 다. `<sub-domain>/shared/` 폴더를 만들면 깊이만 늘고 "root = 공개"라는 위치 신호가 사라진다. **위치 자체가 공개성 선언**이 되도록 root 평탄 유지. 비용: 규칙을 모르면 root 파일의 의도가 안 보임 → §2.B 명문화로 상쇄.

**왜 `_shared/<cluster>/` 등급인가 (implicit shared 의 한계 보완)** — "공유되면 root 승격"만으로는 용량 상한·2차 분해 축이 없어 root 가 비대해지고 "root 만 보면 도메인 공개 계약이 보인다"는 신호가 무너진다. 비대의 주원인은 **가짜 cross**(assembly 가 조립하는 모달을 공유로 오판해 승격) — 룰 5(승격 전 질문)로 차단한다. 남는 **진짜 cross 구현물**(UI·훅 클러스터)은 계약과 달리 root 에 둘 이유가 없어 `_shared/<cluster>/` 에 둔다(룰 6). `_` 접두는 `_mock/` 와 동일한 "특수 등급" 위치 신호 — 무접두 `shared/` 는 sub-feature 폴더와 시각 구분이 안 된다. FSD segment(`ui/`·`model/`) 분해는 레포 flat 원칙과 충돌해 기각. **포기한 것**: 등급이 root·`_shared` 2개로 늘어 배치 판단이 한 단계 추가됨. **얻은 것**: root 가 계약+assembly 로 수렴하고, 역방향 의존(`SHARED_CLUSTER_REVERSE_BAN`)·형제 절대경로 import(sub-feature 폴더별 생성 블록)가 기계 강제됨.

**왜 배럴(index.ts) 전면 금지인가** — ① re-export 진입점이 생기면 sub-feature ↔ 도메인 루트 간 순환 고리가 쉽게 생긴다 ② 번들러 tree-shaking 이 약해진다 ③ 구체 경로는 IDE auto-import·grep 추적과 일치한다. 비용: 긴 import 경로 — 자동완성이 흡수.

**왜 queryKey 는 entities 훅 파일 인라인인가** — 쿼리 키는 "entity 데이터의 식별자"이므로 읽기 레이어(entities)에 속한다. 여러 mutation 의 공통 무효화만 features 의 `queryKeys.ts` `invalidate*` 로 올린다. 키 정의(읽기)와 무효화 묶음(쓰기)을 레이어로 분리해 read-only 원칙을 유지.

**왜 entities 는 read-only 인가** — 조회 훅·타입·포맷은 사이드이펙트가 없어 cross-domain 공유가 안전하다. mutation 은 성공 alert·무효화 범위 같은 도메인 정책이 붙어 도메인(features) 소유여야 한다. 같은 이유로 cross-domain 공유 UI(`SelectEventPopup`)는 props injection(역방향 주입) 대신 entities 로 이전했다 — FSD 정방향(features→entities)만 남기기 위해.

---


---

## 핵심 도메인 플로우 (로그인 · 조직 전환 · 약관 재동의 · 인증 만료)


### 로그인 플로우 (Step-based, LoginStepResolverV1)

서버는 stepNo 기반 단계별 응답(`LoginStepResponseV1`)을 반환한다.

```
[LoginForm] → useLogin → POST /login → LoginStepResponseV1 { stepNo, stepData, token... }

  stepNo === 2 (회사 선택 필요):
    tempToken 메모리 저장 + clientList → setPendingClientList
    navigate('/auth/select-client')  ← public route, isAuthenticated 불필요
      ↓
    [SelectOrgPage] → POST /step/getSelectClient (tempToken)
      → applySelectClientSuccess() → stepNo 99 or 3/4/5 처리로 이어짐
      ※ 실패 시: `useSelectClient.handleSelectClient`가 알림 후 **reject** — `useSelectClientHandlers`는 **성공 시에만** `setPendingClientList(null)` (tempToken·가드·목록 일관 유지)

  [SelectOrgPage 의 초대 카드] (Step 2 의 `inviteStatus === 'W'` 항목):
    초대 수락 → useSelectClientHandlers.handleAcceptInvite →
      POST /invite/updateAcceptInvite (TEMP 토큰, body { userInviteNo })
      → InviteAcceptLoginResponse (LoginCompleteStepData 필드 + accessToken/refreshToken **평탄화**)
      → mapLoginResultToUserContext(result) → setAuth(user, AT, RT, currentClient)
      → runLoginFollowUpOrRecover { refreshAuthContextFromServer → setPendingClientList(null) →
         alert.success(`${clientName} ${orgnzName}의\n초대를 수락하였습니다.`) →
         navigateAfterLoginByRole(user.userRole, navigate) }
      ※ 별도 `getSelectClient` 재호출 없음 — 수락한 회사로 즉시 로그인 전환.
      ※ stale(31801·31802·31805·31806) → pending 목록에서 제거 (`inviteApiError.shouldRemoveStaleInviteFromPendingList`).
    초대 거절 → useSelectClientHandlers.handleDeclineInvite →
      alert.confirm("초대 거절 시, 재수락이 불가합니다.") →
      POST /invite/updateRejectInvite (TEMP 토큰) → InviteRejectResponse({ clientName?, orgnzName? }) →
      removeInviteFromPendingList → alert.success(`${clientName} ${orgnzName}의\n초대를 거절하였습니다.`)

  stepNo === 99 (로그인 완료):
    runLoginFollowUpOrRecover(alert.error, () =>   ← getUserContext 실패 시 폴백 alert + clearAuth
      applyLoginComplete(stepData, at, rt, navigate, rememberMe))
        setAuth(user, at, rt, currentClient) + setPendingReagreeTerms
        refreshAuthContextFromServer()  ← getUserContext → setQueryData(meQueryKey(authEpoch)) + syncFromMe
        실패 시: invalidateQueries(ME_QUERY_KEY) (useGetMe 자동 재조회)
        termsReagreeRequired → navigate('/auth/terms-reagree')
        USER/U → /auth/result/$variant('access')
        그 외(ADMIN 등) → /event/list

  stepNo === 3/4/5 (app-specific — moggoji 앱 전용):
    webAdmin: AT가 있으면 runLoginFollowUpOrRecover(alert.error, () =>
      applyLoginFromContext(at, rt, navigate, rememberMe))
        setTokens(at, rt) → getUserContext() → setAuth + setQueryData(meQueryKey(authEpoch))
        navigate('/event/list')
```

### 조직 전환 플로우 (이미 로그인 상태, 헤더 SelectBox)

```
[Header] → useOrgSwitch → useSwitchClient.handleSwitchClient
  withSwitchClientLock { mutateAsync(POST /step/getSwitchClient) }
    onSuccess → applySwitchClientSuccess(response, navigate)
      in-flight guard(_switchClientInProgress) → localStorage 플래그 설정
      withPersistWriteSuppressed(setTokens(at, rt)) → persist 1회만 기록
      getUserContextAfterSwitchWithRetry() — 레이트리밋(429·BIZ_ERROR_CODES.TOO_MANY_REQUESTS=13005) 시 지수 백오프, 최대 5회
        실패 시: stepData가 LoginComplete 형태이고 getAccessToken()===at 이면
          mapLoginResultToUserContext → setAuth (구 RT/AT 롤백 없음; authEpoch 증가 → useGetMe 자동 재조회)
          약관·/event/list 동선. 그 외 throw
      stale guard(getAccessToken()!==at → bail) — 다른 전환이 AT 덮어쓰면 무효
      ctx.currentUser → 단일 setAuth(fullUser, at, rt, currentClient)
      setQueryData(meQueryKey(authEpoch), ctx)
      termsReagreeRequired(stepData에서 확인) → /auth/terms-reagree (early return)
      그 외 → navigate({ to: '/event/list' }) → 새 조직 행사 목록 fresh fetch
    finally: _switchClientInProgress = false + localStorage 플래그 제거
```

**다탭 조직 전환 보호:**
- **Web Lock 직렬화**: `withSwitchClientLock` (Web Locks `webadmin-switch-client`)으로 **POST `/step/getSwitchClient`부터 성공 처리(`applySwitchClientSuccess`) 완료까지** 한 임계구역(중첩 락 없음). `withRefreshLock`과 동일 팩토리 (`shared/lib/auth/withLock.ts`)
- **동일 탭 중복 방지**: `_switchClientInProgress` 모듈 플래그 + localStorage 타임스탬프(`webadmin-switch-client-in-progress`) 기반 `isSwitchClientInProgress()` — 현재 탭 플래그와 다탭 localStorage 둘 다 확인, 30초 TTL로 탭 크래시 보호
- **Atomic persist**: `setTokens(at, rt)`를 `withPersistWriteSuppressed`로 감싸 persist 기록을 `setAuth`에서 1회로 통합 — 중간 상태(`RT: 신규 + currentClient: 구`) storage 이벤트가 다른 탭에 전파되는 문제 차단
- **Force-logout 억제**: `NotificationInit`에서 `isSwitchClientInProgress()` true 시 문서 확정 `reason` **`WEB_SINGLE_SESSION`** 만 force-logout SSE noop (`../../../server-docs/docs-api/event-catalog/force-logout-reason-messages.md`). `CLIENT_SWITCH`는 항목과 별도로 항상 noop(AuthInit storage).

**`setTokens(at, rt)` 사용 이유**: `setAccessToken(at)`만 호출하면 Zustand의 RT가 구 토큰인 상태로 비동기 `getUserContext()` 대기 중 401 → refresh 인터셉터가 구 RT 사용 → 서버 거절("유효하지 않은 리프레시 토큰") → 강제 로그아웃. `setTokens`는 AT(localStorage+메모리+Zustand) + RT(Zustand+persist) 를 원자적으로 갱신하여 이 타이밍 갭을 방지한다. **`getSwitchClient` 성공 후에는 서버가 RT를 회전시키는 경우가 있어 구 RT로 롤백하지 않는다** — 롤백 시 동일 증상이 재발한다.

**`getUserContext` 재시도·폴백**: 일시 레이트리밋 대기 후 재호출한다. 모두 실패해도 응답 `stepData`가 로그인 완료 형태면 최소 사용자 정보로 `setAuth`하고 `ME_QUERY_KEY`만 invalidate하여 `useGetMe`가 수렴하게 한다.

**Stale call guard**: 빠른 연속 전환 시 getUserContext 비동기 대기 중 다른 전환이 AT를 덮어쓸 수 있다. `getAccessToken() !== at`이면 현재 호출은 무효 — 최신 전환이 처리하도록 bail out.

**전환 중 refresh 실패 로그아웃 방지**: `onAuthError`에 `isSwitchClientInProgress()` 가드 추가. `getUserContext` 재시도 대기(최대 ~30초) 중 다른 API의 AT가 만료되어 `POST /session/refresh`도 429를 받으면 `clearTokens` → `onAuthError` 호출. 가드 없으면 `clearAuth` → 강제 로그아웃. 전환 진행 중임이 확인되면 즉시 return — 전환 완료 후 정상 상태 복원.

**마스킹 세션 초기화**: `MaskingSessionProvider`의 `useAuthStore.subscribe()` 구독 → `currentClient.clientNo` 변경 시 `useMaskingSessionStore.getState().revoke()` 호출 (같은 탭 전환). 다탭 전환은 `AuthInit.tsx`의 `isOtherTabCompanyChange` 감지 시 동일하게 `revoke()` — 새 회사에서 구 회사 마스킹 권한이 남지 않도록 보장.

**마스킹 세션 크로스탭 동기화**: `entities/masking/store.ts`는 **`localStorage`** persist를 사용한다. `MASKING_SESSION_STORAGE_KEY` export + `withMaskingPersistWriteSuppressed` 억제 유틸로 ping-pong을 방지한다. `MaskingSessionProvider`의 `storage` 이벤트 리스너가 다른 탭의 grant/revoke를 수신 → `withMaskingPersistWriteSuppressed(setState)` + `invalidateQueries`. 신규 탭은 Zustand persist hydration으로 자동 반영(BroadcastChannel 불필요). TTL 타이머는 `expiresAt` 변경 시 자동 재계산되므로 추가 처리 불필요.

**도메인 쿼리 캐시 격리 설계**: 프로젝트의 모든 도메인 쿼리는 `clientNo`를 queryKey에 포함(`['event','list','EventListContent', clientNo, ...]` 등). 따라서 조직 전환 시 키 자체가 달라져 새 조직의 쿼리는 항상 캐시 미스 → fresh fetch, 구 조직의 쿼리는 observer가 없어져 `gcTime` 후 자동 GC. `removeQueries`/`invalidateQueries`를 **도메인 목록 전체에** 걸면 `setAuth` 직후 React flush로 이미 시작된 새 조직의 in-flight 쿼리를 취소해 로딩 무한 루프를 유발하므로 **금지**. **예외**: `getUserContext` 완전 실패 후 LoginComplete `stepData` 폴백일 때 `ME_QUERY_KEY` invalidate 없음 — `setAuth` → authEpoch 증가 → meQueryKey 변경 → useGetMe 자동 재조회.

### 약관 재동의 플로우

```
[로그인 또는 getSelectClient 응답] termsReagreeRequired: true
  reagreeTermsList → entities/auth/store setPendingReagreeTerms (persist)
         ↓
  navigate('/auth/terms-reagree')  [beforeLoad: isAuthenticated 체크]
         ↓
  features/auth/terms-reagree/useTermsReagreeForm (UI가 사용하는 단일 훅)
    └─ useReagreeTermsDetails: pendingReagreeTermsList → useQueries(getTermsDetail) → ReagreeTermRow[]
    └─ useTermsReagree: POST /terms/insertAgreeTerms → 성공 시 setPendingReagreeTerms(null) + 이동
         ↓
  TermsReagreeView → TermsAgreeItemCard(entities/terms/ui 공유) × N + TermsDetailPopup(전문보기)
    allRequiredChecked → "동의하고 계속하기" 버튼 활성화
```

- **게이트 강제**: 재동의 대기(`pendingReagreeTermsList` 존재) 중엔 `getAuthStateSync().reagreeRequired` 로 `authenticatedLayoutGuard`·`guestGuard`·`routes/auth/select-client` beforeLoad 가 모든 인증 라우트를 `/auth/terms-reagree` 로 되돌린다(회사선택보다 우선). 뒤로가기·직접 진입으로 동의를 건너뛸 수 없음 — 동의(`insertAgreeTerms` 성공 → `setPendingReagreeTerms(null)`) 후에만 통과(이동은 `replace`). `pendingReagreeTermsList` 는 persist되어 F5에도 게이트 유지. `getTermsDetail` 로드 실패 시엔 동의 불가 상태로 게이트에 갇히므로(F5 재시도가 탈출구) 의도적 미보강 — 서버 측 사안.

**DOMPurify**: 약관 전문(서버/FE HTML)은 반드시 `entities/terms/sanitizeTermsHtml.ts`(또는 이를 내부 사용하는 `entities/terms/ui/TermsContent`)를 통해 sanitize 후 렌더링.

### 인증 만료 플로우

```
[getHttpClient interceptor] 응답 JWT 에러 (11XXX) or UNAUTHORIZED (92001)
  └─ PUBLIC_API_PATHS → 리다이렉트 없이 에러만 reject (회원가입·공개 API)
  └─ 그 외 → handleTokenRefresh() (isRefreshing + failedQueue — **같은 탭**)
       isRefreshing=false 첫 번째 요청:
         wrapTokenRefreshExecution (webAdmin: Web Locks `webadmin-auth-refresh` + runRefreshOnce)
           안에서: getRefreshToken → POST /session/refresh (raw axios) → setTokens
           성공: processQueue(null, newAT) → 대기 요청 일괄 재시도
           실패: epoch 불일치면 `SESSION_SUPERSEDED` 큐 reject only
                 그 외 `peekRefreshTokenForSupersedeCheck`(동기, `pickRefreshTokenForApi`와 동일)로 POST에 실은 RT와 현재 RT 비교 → 불일치면 다른 탭 갱신으로 간주, `SESSION_SUPERSEDED`만
                 → 그 외 `clearTokens`(context: lastRefreshTokenUsed) + `onAuthError`→`clearAuth`(resync·스킵 플래그는 setup.ts)
       isRefreshing=true 이후 요청:
         failedQueue에 push → refresh 완료 시 새 AT로 재시도
```

**서버 SSOT**: RT 1회용·재사용 감지 등은 **ef/server-docs** `../../../server-docs/docs-claude/policies/auth-process.md` §10.10. SSE `force-logout`·`reason`/`message` 는 `../../../server-docs/docs-api/event-catalog/sse-event-catalog.md`, `force-logout-reason-messages.md`.

**새로고침(F5) 시 인증 복원:**
```
AuthInit: persist.hasHydrated() 대기 → authReady: true 설정
  ↓ AT: **localStorage(`auth-access-token`) + `_memoryAT` 동기** — 새 탭·다 탭이 동일 AT 공유 → 불필요한 refresh 압력 완화
  ↓ RT: refresh 시 getRefreshToken = 디스크(auth-storage) 우선; 다 탭은 AuthInit storage 동기화
isAuthenticated && authReady → useGetMe 활성화 → getUserContext 요청
  → AT 없거나 만료면 401 → 인터셉터 refresh → setTokens → LS+메모리+Zustand.accessToken 적재 → 재시도 → 200 ✅
  → AT 유효하면 직접 200 ✅
CommonCodeProvider → fetchCommonCodes 요청 → 동일 흐름
```

**같은 탭** 401 동시 발생 → 인터셉터 큐 → 단 1회 refresh → 대기 요청 일괄 재시도  
**다 탭** 동시 401 → Web Locks로 refresh 임계구역 직렬화 (RT 회전 경쟁 완화)

로그아웃·clearAuth → **AbortSignal**으로 진행 중 Axios 취소, **authEpoch**로 늦은 응답 폐기 (`SESSION_SUPERSEDED` / `REQUEST_ABORTED`)

AT는 `localStorage('auth-access-token')`에 두어 다 탭·새 탭 refresh 부하를 줄인다(XSS 시 노출 표면은 트레이드오프).

**다 탭 `auth-storage`**: 다른 탭에서 계정·조직·역할(또는 약관 재동의 플래그)이 바뀌면 `AuthInit`이 LS에서 읽은 persist 슬라이스를 **`withPersistWriteSuppressed`** 내부에서 Zustand에 병합한 뒤 `navigateToSessionAfterCrossTabSync`(`src/features/auth/authSessionNavigation.ts`)로 로그인·회사 선택 완료 직후와 동일한 목적지(재동의 → terms-reagree, 조직 없음 → select-client, 참가자 U → `/auth/result/access`, 그 외 → `event/list`)에 정렬한다. `withPersistWriteSuppressed`로 StorageEvent 수신 탭의 `setState`가 persist를 재기록해 원본 탭에 다시 StorageEvent가 발생하는 ping-pong을 차단한다.

---


---

## 행사 도메인 — fresh data·옵션일정 계약 (ARCHITECTURE §10 상세)


행사관리 4개 서브페이지(`/event/{schedule,member,room,transport}/list`)는 다중 관리자 환경에서 데이터 정합성이 우선이다. **행사 선택 상태의 진실(source of truth)은 URL search param** `eventCode` (+ 보조 필드 `eventNo`, `startDate`, `endDate`, 모두 optional)이며, store는 이 값에서 단방향으로 hydrate된다. 이 패턴은 company 도메인과 통일된 search 기반 설계이다.

### 전체 행사 조회 (`/event/list`) — 기능 버튼 노출 계약 (기획 5-5)

전체 행사 조회 그리드(`entities/event/ui/EventListColumns.tsx`)의 「기능」 컬럼 행 버튼(일정·인원·수정·삭제·취소)의 **노출 조건 SSOT는 서버 `EventListDto`(`@repo/api/event`) 의 `*AvailableYn` 플래그**다. 권한(대표관리자·관리자)·진행상태(준비중 `P`/진행중 `IP`)·연결 데이터(일정·인원 존재) 조건을 **서버가 계산**하므로, 프론트는 플래그를 그대로 소비하고 **클라이언트 재계산을 하지 않는다**(서버/클라 로직 분기 방지). 5개 플래그는 라이브 Gateway OpenAPI `EventListDtoV1`에 모두 정의돼 있다(`fe` 루트 `pnpm openapi` 대조 확인 — OpenAPI상 optional `string`이라 응답에서 누락되면 `=== 'Y'` 미충족으로 버튼이 숨겨지는 보수적 동작).

| 버튼 | 노출 소스 (`EventRow = EventListDto`) | 동작 (`useEventListActions`) |
|------|--------------------------------------|------------------------------|
| 일정 | 항상 (`show: true`) | `navigate('/event/schedule/list', { eventCode, … })` |
| 인원 | 항상 (`show: true`) | `navigate('/event/member/list', { eventCode, … })` |
| 수정 | `modifyAvailableYn === 'Y'` | `EventCreateEditPopup`('행사 정보 수정', `WEB_EM_0103_POP`) |
| 삭제 | `deleteAvailableYn === 'Y'` | `alert.confirm` → `updateStateEvent`(논리 삭제 — 서버 삭제 상태코드 보관, 화면 미노출) |
| 취소 | `cancelAvailableYn === 'Y'` | `alert.confirm` → `updateCancelEvent`(상태 '취소', 앱 목록 미노출) |

- DTO에는 `scheduleNavAvailableYn`·`participantNavAvailableYn`(탭 이동 가능 여부)도 있으나, 기획 5-5 상 일정·인원은 항상 노출이므로 현재 미소비(추후 비활성 처리 필요 시 연동 지점).
- **행사 등록 버튼**(`EventListContent.tsx`)은 행(row) 단위가 아니라 페이지 액션이라 서버 플래그가 없다. **총관리자(O)·대표관리자(R)·관리자(A)** 역할만 노출하도록 `usePermissions().hasAnyRole(['O', 'R', 'A'])`로 게이트한다(운영파트너 P·일반 U 제외).
- **금지(anti-pattern)**: `EventListDto.scheduleExistsYn`/`participantExistsYn`·`progressStatus`·역할 권한으로 수정/삭제/취소 노출을 **프론트에서 재계산**하는 것. 서버 `*AvailableYn`가 정본이다.

### 정책 요약

| 항목 | 내용 |
|------|------|
| 적용 라우트 | `/event/schedule/list`, `/event/member/list`, `/event/room/list`, `/event/transport/list` |
| 진실 | URL search param `eventCode` — F5·URL share·back/forward 모두 자연 동작 |
| search 스키마 | `eventRouteSearchSchema` (`features/event/eventRouteSearch`) — 4개 라우트 모두 `validateSearch: eventRouteSearchSchema` 선언 |
| hydration | 라우트 컴포넌트가 `Route.useSearch()` → `useEventSelectionFromSearch(search)` 호출 → 내부적으로 `applyEventSelectionFromSearchState` (`eventSelectionHydration.ts`)가 store를 갱신한다. **`eventCode`가 있으면 `getEvent` 응답 전에도** URL의 `eventCode`·`eventNo`·`startDate`·`endDate`를 즉시 반영하고, 제목은 `EVENT_DETAIL_PENDING_TITLE`(`eventSelectionConstants`) 후 `eventTitle`로 치환한다. 상세 응답의 `eventCode`가 URL과 다르면 무시한다. `eventCode` 없으면 `store.reset()` |
| 캐시 폐기 | `useFreshOnRouteEnter(FRESH_KEYS)` — 라우트 mount 1회(`didMountRef` guard, StrictMode 보호) 시 지정 query key prefix `removeQueries`. store hydration과 무관하게 항상 수행 |
| 로딩 UX | DataGrid `isLoading` 내장 오버레이(`LoadingSpinner` 절대 배치) + 비-그리드 영역은 도메인 컴포넌트에서 `LoadingSpinner` 직접 사용 |
| 회사 전환 시 정리 | 불필요 — `applySwitchClientSuccess`가 `/event/list`로 navigate → 4개 라우트가 다시 mount되어 정책 자동 적용 |

### 일정관리 (`/event/schedule/list`) — 목록 조회·옵션일정 표시 계약

- **목록 소스**: `features/event/schedule/list/useScheduleListByDate.ts` → `getEventScheduleList` (`@repo/api/schedule`).
- **`scheduleList` 통합 행**: `scheduleClassification`이 `NORMAL` 또는 `OPTION`이면 `EventScheduleUnifiedDtoV1` 분기 (`packages/api/src/modules/schedule.ts`). 레거시는 `eventScheduleNo` 중심 `ScheduleListItem` 한 줄. 공통코드 타입 `SCHEDULE_CLASSIFICATION` 과 대응한다.
- **응답 정규화**: 동일 모듈의 **`getEventScheduleList` 반환값** 직후, 일자별 `scheduleList[]` 각 원소에 `normalizeScheduleListRow` 적용(JsonInclude 등으로 빠진 `OPTION` 신호 접수 행 보정). webAdmin 외 **`@repo/api/schedule` 소비처(appUser 등)도 동일**하다.
- **등록 API 분리**: 옵션일정 **세트**만 `@repo/api/event-option-schedule` `insertEventOptionScheduleSet`; 일반 일정은 동일 패키지 `schedule.ts`의 `insertEventSchedule`.
- **UI 조립**: 날짜별 병렬 정렬은 `features/event/schedule/list/buildMergedDayRows.ts`; 옵션 세트 카드는 `ScheduleList.tsx` + `OptionScheduleHeader.tsx`(아이템에 순번 라벨). 단위 테스트: `packages/api/src/modules/schedule-row-normalize.test.ts`.
- **옵션일정 접수 상태 뱃지**: 통합 목록 OPTION 행의 `applicationStatus`를 `normalizeOptionApplicationStatus`로 공통코드 codeId `W`/`O`/`C`(`OPTION_APPLICATION_STATUS`)에 정규화한다. 레거시 `WAITING`/`OPEN`/`CLOSED`(`codeNickname`)도 `W`/`O`/`C`로 보정. 라벨은 `OptionScheduleHeader`에서 `useCodeList('OPTION_APPLICATION_STATUS').map` (`TransportManage`·`EVENT_PROGRESS_STATUS`와 동일). 뱃지 스타일·D-day는 `optionApplicationStatusBadge.tsx` + `optionApplicationStatusCanon.ts`. `shareYn`은 목록 API에 없으며 상세·타겟 API 전용이다.

### 옵션일정 접수 대상자 (Target REST · `OptionScheduleTargetModal`)

**API 정본** (`@repo/api/event-option-schedule`, 식별자 `optionScheduleNo`):

| 용도 | 엔드포인트 |
|------|-----------|
| 후보(전체 참가자) 목록 | `getEventOptionScheduleTargetCandidateList` (기존 세트 — `optionScheduleNo`) |
| 등록된 접수 대상자 | `getEventOptionScheduleTargetRegisteredList` |
| 저장 | **세트 등록/수정 API에 통합** — `insertEventOptionScheduleSet` / `updateEventOptionScheduleSet` 의 `targetUserCodeList` 동봉 (구 `updateEventOptionScheduleTarget` 는 2026-06-02 서버 폐지) |
| 엑셀 일괄 | `uploadExcelEventOptionScheduleTarget(file, eventCode, optionScheduleCode?)` (`@repo/api/schedule`) — **검증 전용(DB 미기록)**, `UploadPayloadResponse` 반환(전체성공 시 `validatedUserCodeList`, 레거시 `string[]`는 normalize; 부분 실패 시 `failRowList`+`redisKey` → `BulkUploadResultPopup`). server-docs `eventScheduleParticipantFileController.html` · OpenAPI `EventOptionScheduleTargetUploadRequestV1`(`eventCode`·`file` 필수, `optionScheduleCode` 선택). 신규 세트는 `optionScheduleCode` 미전달, 기존 세트는 정합 검증용 전달 |

일반 일정 참가자(`eventScheduleCode` + `/event/schedule/participant/*`)·옵션 **아이템** 참가자(`optionScheduleItemNo` + `/event/option-schedule/participant/*`)와 **별도** 계층이다.

**UI — `OptionScheduleTargetModal`** (`option-schedule/` sub-feature, `useOptionScheduleTargetManagement` + `_shared/dual-panel`의 `useParticipantDualPanel`, 행 키 `userCode`):

| Figma | 진입 | props 요약 |
|-------|------|------------|
| `WEB_EM_03010901_POP1` | `OptionScheduleSetModal` — 「일부 참가자」 라디오 | **등록(insert)**: `staging` + `confirmText` 「적용」, `eventCode` prop 없음(엑셀은 store `selectedEventCode` → `useStagingBulkUpload`). **수정(edit)**: Target REST tabs, `confirmText` 「등록」, `eventCode`/`optionScheduleCode` 전달. 공통: `title` 「옵션일정 세트 접수 대상자」, `hasTabs={true}` |
| `WEB_EM_030110_POP5` | 일정 목록 `OptionScheduleHeader` — 「접수 대상자 N명」 클릭 (`optionScheduleRecipientInfo`) | `title` 「…정보」, `hasTabs={false}`, `headerItems`(세트명·인원), `confirmText` 「수정」 |

- **전체 대상 세트(`allTargetYn==='Y'`)의 접수 대상자 표시**: `OptionScheduleHeader`의 `ParticipantInfoRow`(`isParticipantInfo={false}`)는 `isAllTarget={sourceOptionSet?.allTargetYn==='Y'}`를 받아 접수 대상자를 **「전체」로 표시하고 클릭(접수 대상자 정보 모달 진입)을 차단**한다. 전체 대상은 등록된 접수 대상자가 없어(`targetRegisteredCount=0`) 정보 모달(`optionScheduleRecipientInfo`, `OptionScheduleTargetModal` noTabs 수정 모드)에 진입하면 우측 「접수 대상자 목록」이 비고 「수정」 저장 시 등록 오류가 발생하기 때문이다. 전체→일부 전환은 세트 「수정」(`OptionScheduleSetModal` 라디오)에서만 한다. 일부 대상(`'N'`)은 등록 인원 > 0 일 때만 클릭해 모달을 연다. 가드: `ParticipantInfoRow.test.tsx`.
- **일반 일정 「참가자 등록」**은 `PersonnelManagementModal` + `/event/schedule/participant/*` (Target API 사용 안 함). **일괄등록** 실패 시 Figma `9076-146441` — 공용 `BulkUploadResultPopup`(`failRowList` 그리드·`redisKey` 실패 내역 다운로드). 전체 성공만 success alert + 모달 닫기. 이중패널: 좌측 후보 풀은 우측 이동 후에도 행을 **유지**하고, 우측에 등록된 `userCode`(`registeredKeys`)를 좌측 DataGrid `disabledKeys`로 넘겨 **체크박스만 비활성**(전체선택 제외). **좌측 헤더 전체선택**(`onAllHeaderSelectionChange`)은 `OptionScheduleTargetModal`과 동일하게 연결. **개별등록 「등록」** 시 좌측에만 선택된 행이 있으면 `mergeSelectedIntoSchedule`으로 우측 목록에 병합한 뒤 `participantScope:'SELECTED'` + `userClientNoList` 저장(이동 버튼 생략 가능 — QA 「전체선택 후 등록 불가」 회귀 가드). 개별 등록은 **0명(전원 해제)도 저장 가능** — `updateEventScheduleParticipant`의 `participantScope:'SELECTED'` + 빈 `userClientNoList`(서버 spec상 optional)로 전원 해제. 우측을 모두 비우고 「등록」하면 전원 해제가 반영된다. 일정 목록 **「전체 참가」**는 별도 `participantScope:'ALL'` (`useFullParticipation`).
- 옵션 **아이템** 참가자(`OptionScheduleItemParticipantModal` + `useOptionScheduleItemParticipantManagement`)는 Target REST 와 **별도 계층** — ITEM 레벨 API(`optionScheduleItemNo` 기준, `/event/option-schedule/participant/*`). `ScheduleItem`에서 `isOptionItem = hasDepthItems && optionScheduleItemNo != null` 조건으로 분기해 호출한다. 저장(`updateEventOptionScheduleParticipant`)의 필수 파라미터 **`optionScheduleNo`(부모 옵션세트 PK)는 child schedule 객체가 보유하지 않으므로** 렌더 지점(`ScheduleDayContent`)에서 `ScheduleItem`에 `optionScheduleNo` prop으로 **주입**한다(미주입 시 `save` early-return으로 「등록」 버튼이 silent 무반응). **이중패널 좌측 라벨은 「접수 대상자 목록」**(후보 풀 = 세트 접수 대상자 중 해당 아이템 배정 가능자), 우측은 「옵션일정 참가자 목록」.
- **서버 `disabledYn` 비활성 후보**(옵션 접수대상자·아이템): 후보 응답의 `disabledYn==='Y'`(동일 회사 미가입·참가 미수락 등 선택불가)는 `ParticipantInfo.disabled`로 매핑 → `registeredKeys`(우측 등록분)와 **합집합**으로 좌측 `disabledKeys` 구성(`useParticipantDualPanel`). 서버가 저장 단계에서 거절(`37166`/`37173`)하기 전 UI에서 선택을 차단한다. **후보·등록 목록 조회**는 `pageNum:0`/`pageSize:0`(server-docs "0=전체")로 보내 페이지 절단을 방지한다(일반일정 참가자 포함).
- **3모드 분기**(staging 신규등록 / tabs 기존등록 / noTabs 수정조회)는 순수 resolver **`optionScheduleTargetModes.ts`**(`resolveTargetModalBehavior`)로 분리 — 데이터 소스·`showTabs`·`trackAvailable`·`isConfirmDisabled`·`confirm`을 모드별 behavior로 반환. 컴포넌트는 조립만(OCP).
  - **staging(신규) 모드 개별·일괄 둘 다 동작**: 개별은 `onConfirm(선택)` 으로 부모(세트 등록 폼) 로컬 staging 반영, 일괄은 `onConfirmBulk(file)` → `useStagingBulkUpload` → `uploadExcelEventOptionScheduleTarget(file, selectedEventCode)` (**`optionScheduleCode` 미전달**, server-docs·OpenAPI와 동일) → 성공 시 `validatedUserCodeList` 를 후보(`useOptionScheduleTargetStageCandidates`)에서 매핑해 `stagedTargets` 반영(부분 실패 시 `BulkUploadResultPopup`). 두 경로 모두 세트 등록 시 `targetUserCodeList` 로 동봉(`OptionScheduleSetModal` → `useOptionScheduleSetForm`).
  - **tabs(기존) 모드 일괄**: `uploadBulk` → `uploadExcelEventOptionScheduleTarget(file, eventCode, optionScheduleCode)` → `getEventOptionScheduleSet` → `updateEventOptionScheduleSet` 동봉 저장(`useOptionSchedulePersonnelManagement`).
  - **적용/등록 버튼 비활성(`confirmDisabled`)**: `optionScheduleTargetModes.isConfirmDisabled` + `OptionScheduleTargetModal` 공통 OR(`isLoading`·`isSaving`·`isUploadingExcel`). **일괄 탭 + `!eventCode` prop** 가드는 **tabs 전용**(`!isStaging`) — staging은 prop 대신 store `selectedEventCode`로 API 호출하므로, 파일만 올려도 적용 가능해야 함(server-docs: 신규 세트는 `eventCode` multipart 필수·`optionScheduleCode` 선택).

**세트 수정 · 일정 공유 후 (`shareYn === 'Y'`)** — Figma `WEB_EM_030107_POP` / `9313-141777`:

- `isTargetLocked = isEdit && shareYn === 'Y'`
- 접수 대상 **RadioGroup은 유지**하되 `disabled` + 라벨 `text-gray-2` (텍스트만 노출하지 않음).
- RadioGroup 아래 안내: 「접수 마감까지 옵션을 선택하지 않을 경우, 잔여 인원은 가장 많은 옵션으로 자동 배정돼요.」
- 저장 payload `allTargetYn` 은 **필수**(2026-06-02 서버 required 전환) — 잠금 시 기존 값(`optionSetDetail.allTargetYn`) 유지, 그 외 폼 선택값(`useOptionScheduleSetForm`).

**세트 등록(insert) · partial 라디오**: `canOpenTargetModal = isEdit ? optionScheduleNo != null : !!selectedEventCode` — 신규 등록은 세트 PK가 없어 Target REST API 대신 **staging 모달**(후보=`getEventParticipantList`, 개별·일괄 모두 FE 로컬 보관)을 연다. 선택 결과(`targetUserCodeList`)는 `insertEventOptionScheduleSet` 요청에 동봉한다. 기존 세트 수정은 `optionScheduleNo` 확보 후 Target API 모달(tabs)을 연다.

### search 스키마 (`eventRouteSearchSchema`)

4필드 전부 optional — `eventCode`(string)·`eventNo`(`z.coerce.number()`)·`startDate`·`endDate`. 정본: `features/event/eventRouteSearch.ts` (+ `EventRouteSearch` infer 타입).

> **`<form>` Enter와 `validateSearch`**: 라우트에 `validateSearch`(Zod)가 있으면, `onSubmit` 없는 `<form>`에서 Enter 시 브라우저 GET 제출로 **스키마에 없는 쿼리만 URL에 남고** 필수 숫자 필드(`orgnzNo` 등)가 빠져 `z.coerce.number()` → `NaN` 런타임 에러가 날 수 있다. Popup·검색·페이지별 `onSubmit` 정본은 [FORM_VALIDATION_GUIDE §2.5.1](../../webAdmin/docs/FORM_VALIDATION_GUIDE.md).

### 라우트 적용 패턴

```typescript
// routes/_authenticated/event/member/list.tsx
import { createFileRoute } from '@tanstack/react-router'
import { eventRouteSearchSchema } from '@/features/event/eventRouteSearch'
import { useEventSelectionFromSearch } from '@/features/event/useEventSelectionFromSearch'
import { useFreshOnRouteEnter } from '@/features/event/useFreshOnRouteEnter'

const MEMBER_PAGE_FRESH_KEYS = [
  PARTICIPANT_LIST_QUERY_KEY,
  PARTICIPANT_DASHBOARD_QUERY_KEY,
  UNIFORM_SETTING_QUERY_KEY_PREFIX,
  EVENT_DETAIL_QUERY_KEY,
] as const

const MemberManagePage = () => {
  const cacheReady = useFreshOnRouteEnter(MEMBER_PAGE_FRESH_KEYS)  // 캐시 폐기 (mount 1회)
  const search = Route.useSearch()
  useEventSelectionFromSearch(search)                               // search → store hydrate
  // cacheReady 가 true 일 때만 데이터 조회 컴포넌트 마운트 (fetch 경쟁 조건 방지)
  // ...
  return cacheReady ? <DataComponent /> : null
}

export const Route = createFileRoute('/_authenticated/event/member/list')({
  component: MemberManagePage,
  validateSearch: eventRouteSearchSchema,         // URL search 파싱·검증
})
```

### `useFreshOnRouteEnter` 구현

`(domainKeys: readonly QueryKey[]) => boolean` — mount 1회 `removeQueries` 후 `ready=true`. 캐시 폐기 전담(store hydration은 `useEventSelectionFromSearch` 담당), `features/event` 도메인 정책 훅이라 `shared/hooks` 배치 불가(FSD 역방향). 구현 정본: `features/event/useFreshOnRouteEnter.ts`.

> **함정(경쟁 조건)**: TanStack Query v5는 commit 단계에서 observer를 구독해 fetch를 즉시 시작하는데, `useEffect`는 paint 이후 실행이라 `removeQueries`가 늦으면 이미 시작된 fetch와 경쟁한다. 소비처는 반드시 **`ready === true`일 때만 데이터 조회 컴포넌트를 마운트**한다.

### 그리드 → 도메인 페이지 navigate 패턴

`useEventListActions`의 `handleMoveToSchedule`·`handleMoveToMembers`는 `navigate({ to, search: { eventCode, eventNo, startDate, endDate } })`만 호출한다. store 직접 변경과 sessionStorage flag를 사용하지 않는다.

```typescript
const handleMoveToSchedule = useCallback(
  (row: EventRow) => {
    void navigate({
      to: '/event/schedule/list',
      search: {
        eventCode: row.id,
        eventNo: row.eventNo ?? undefined,
        startDate: row.startDate ?? undefined,
        endDate: row.endDate ?? undefined,
      },
    })
  },
  [navigate]
)
```

`SelectEvent` 컴포넌트도 동일하게 `navigate({ to: currentPath, search: (prev) => ({ ...prev, eventCode, eventNo, startDate, endDate }) })`로 현재 경로의 search를 갱신한다.

### 행사 단건 상세 조회 (`useGetEventDetail`)

`entities/event/useGetEventDetail.ts` — `POST /event/getEvent` 단건 조회. `useEventSelectionFromSearch`가 `eventCode`를 넘겨 호출한다. **Store 반영은 두 단계:** (1) URL만으로 즉시 `selectedEventCode` 등 설정·임시 제목 (`eventSelectionConstants`), (2) 응답 도착 시 `eventTitle`·누락 필드 보강.

queryKey: `EVENT_DETAIL_QUERY_KEY = ['event', 'detail']` + `eventDetailQueryKey(eventCode)`. `enabled: !!eventCode` gate(+ null이면 `Promise.reject` — `?? ''` 폴백 금지 패턴). 구현 정본: `entities/event/useGetEventDetail.ts`.

훅 소비처(`useGetEventDetail` 호출): `features/event/useEventSelectionFromSearch.ts`, `MemberManage.tsx`, `MemberListGrid.tsx`.
키 소비처(`EVENT_DETAIL_QUERY_KEY`): `event-list/useUpdateEvent.ts`, `useEditingEventDetail.ts`, 4개 라우트 `*_PAGE_FRESH_KEYS`.

### 이 패턴의 장점

- **F5 보존**: URL이 진실이므로 새로고침 후 자동 재조회
- **URL share**: 운영자끼리 특정 행사 페이지 URL 공유 가능
- **back/forward 자연 동작**: 브라우저 히스토리가 search를 복원
- **company 도메인과 통일**: 두 도메인 모두 search 기반 + Zod `validateSearch`

### 새 event 서브도메인 라우트 추가 시 체크리스트

- [ ] 라우트에 `validateSearch: eventRouteSearchSchema` 적용
- [ ] `Route.useSearch()` + `useEventSelectionFromSearch(search)` 호출
- [ ] `useFreshOnRouteEnter(FRESH_KEYS)` 호출 (캐시 폐기)
- [ ] FRESH_KEYS에 `EVENT_DETAIL_QUERY_KEY` 포함
- [ ] FRESH_KEYS는 module-level `const` 선언 (참조 안정성)

---


---

## 금지 패턴 (Anti-patterns — reviewer 집행)


| 패턴 | 왜 안 되나 | 올바른 대안 |
|------|-----------|-------------|
| `entities` UI에서 `useMutation`, `useAlert` 직접 사용 | entities는 read-only | 콜백 prop으로 위임 |
| `shared`에 `EVENT_STATUS_MAP` 등 도메인 상수 | shared는 도메인 지식 없어야 함 | `entities/event/eventProgressStatusCanon.ts` 또는 `entities/event/types.ts` (재export 전용 `types.ts` 금지 — 규칙 3) |
| DataGrid `cell` 내부 비즈니스 로직 분기 | 컬럼 정의가 비대해짐 | `readFormat` 또는 가공 후 data 전달 |
| `routes/` 컴포넌트에서 `axios` 직접 호출 | routes는 최소 로직만 | `features/` 훅으로 분리 |
| `@repo/api`, `@repo/design-token`에 앱 전용 로직 추가 | 공유 패키지는 앱 중립적이어야 함 | `shared/` 또는 해당 레이어에 배치 |
| `features/*/index.ts` barrel | 순환 참조·느린 빌드 | 직접 파일 경로 import |
| 서브도메인 → 형제 서브도메인 import | ESLint 차단, 불명확한 의존성 | 도메인 루트로 공통 코드 승격 |
| `features/` → `widgets/` 상향 import | 레이어 역전 | Render Prop 또는 도메인 루트로 이동 |
| `entities/A` → `entities/B` cross-import | ESLint 차단 | 공유 타입은 `shared/types/`로 |
| queryKey를 하드코딩 (`['auth', 'context']` 등) | invalidation 불일치 버그 | 각 entity 훅에서 export하는 `*_QUERY_KEY` 상수 사용 (auth: `ME_QUERY_KEY` in `useGetMe.ts`) |
| Fast Refresh: 컴포넌트 + 비컴포넌트 같은 파일 | HMR 미작동 | 타입·상수·훅 파일 분리 |
| `ROLE_PERMISSIONS[userRole]?.includes(permission)` 직접 접근 | 미등록 role 시 silent `undefined` — `console.warn` 방어 누락 | `usePermissions().hasPermission(permission)` 사용 |
| 닫힘/마운트 시 리셋 `useEffect` deps 에 **비memo 콜백**(`onReset` 등) 포함 | 매 렌더 새 참조 → effect 매 렌더 재실행 → 비멱등 setState(`new Set()`/`[]`)는 bailout 안 돼 무한루프("Maximum update depth exceeded") | effect 는 **신호값(`open`)에만 의존**, 콜백은 **ref(`onResetRef.current`)로 호출** — `ParticipantDualPanelModal` 정본. 소비처 `handleReset` 를 `useCallback` 으로 감싸도 동일 효과지만 셸이 방어 |

**Fast Refresh 분리 예시 — `MemberListGridProps`**:

```
// ❌ 금지 — MemberListGrid.tsx 에서 interface와 컴포넌트 동시 export
export interface MemberListGridProps { ... }   // ← 비컴포넌트
export const MemberListGridMemo = ...          // ← 컴포넌트

// ✅ 올바른 분리
// features/event/member/list/memberListGrid.types.ts — 타입 전용
export interface MemberListGridProps { ... }

// features/event/member/MemberListGrid.tsx — 컴포넌트 전용
import type { MemberListGridProps } from './list/memberListGrid.types'
export const MemberListGridMemo = ...
```

소비처는 타입과 컴포넌트를 각각 원본 파일에서 직접 import한다. 그리드 행 데이터는 별도 표시 VM 없이 서버 DTO(`EventParticipantListDtoV1`)를 직접 소비한다 — conventions.md §서버 필드 직소비.

---


---

## 부록 (공개 API 경로 · JWT skip · 서버 스펙 · BIZ 에러 패턴)


### PUBLIC_API_PATHS (인증 없이 호출하는 공개 API)

`src/app/api/setup.ts`의 `publicPaths` 기준 (prefix 매칭):

```
mobileAuth/          ← insertSmsAuth(SU/FI/FP), updateSmsAuthVerify, insertAuthSmsAuth(CP/CW/MU), updateAuthSmsAuthVerify (4 APIs)
signup/              ← insertClient 등
account/getFindId
account/updateResetPassword
login
invite/getInviteInfo
invite/updateAcceptInviteNoAuth
invite/updateRejectInviteNoAuth
invite/insertSignup
session/refresh                    ← 토큰 갱신 (AT 만료 시)
log/insertPageView                  ← 페이지뷰 로깅 (비로그인 페이지 포함, 401 인터셉터 우회)
```

### SKIP_REDIRECT_ON_JWT_PATHS (JWT 에러 시 리다이렉트·리프레시 없이 에러만 reject)

`CommonCodeProvider`에 `authReady` 체크가 있으므로 별도 skipPaths 설정은 불필요하다.

### API 서버 스펙 참고

- **로그인 Step 시스템** (`loginStepController`):
  - `LoginStepResponseV1 { stepNo: 2|3|4|5|99, stepData, accessToken?, tempToken? }`
  - Step 2: 회사 선택 (TEMP_TOKEN) — `/step/getSelectClient`
  - Step 3: 행사 참가 응답 대기, Step 4: 단체복 선택, Step 5: 옵션일정 선택 (app-specific, moggoji 전용)
  - Step 99: 로그인 완료 (LoginCompleteStepData)
  - 모든 로그인 응답은 `LoginStepResponseV1` 사용
  - URL: `/step/getSelectClient` (회사 선택), `/step/getSwitchClient` (조직 전환)
- **Session 컨트롤러**: `/session/getUserContext`, `/session/logout`, `/session/refresh` 유지
- **비밀번호 전송**: 평문 HTTPS
- **에러코드**: `13005 TOO_MANY_REQUESTS` (레이트리밋 — 조직 전환 `getUserContextAfterSwitchWithRetry` 재시도, `useGetMe` 에러 분기), `31006 SAME_CLIENT_SWITCH` (동일 회사 재선택)
- **HR 코드 API**: `/hrCode/*` (직책·직급 CRUD)
- **공통코드 ↔ HR 코드 병합**: `getCommonCodeGroupedList` 응답에 `OFFICE_POSITION` / `OFFICE_DUTY` 포함. HR 저장 후 `setCodeType`도 동일 키로 갱신
- **orgnz 구성원 조회**: `getOrgnzMemberList` → `POST /orgnz/manage/getOrgnzMemberList`
- **mypage 엔드포인트** (moggoji 앱용): `updateAcceptEventInvite`, `updateRejectEventInvite` — 단체복 옵션 변경은 **`updateParticipantUniform`** (`@repo/api/event-participant-self`, `event/participant/self/updateParticipantUniform`)
- **코드 매핑 API** (`codeMappingController.html`): `POST /{clientType}/{version}/code-mapping/*` — `@repo/api/code-mapping` (SSE `code-mapping-changed` 이벤트로 invalidate)
- **목록 응답 필드**: 모든 페이지네이션 응답의 카운트 필드 = `totalCount` (not `total`)

#### 구성원 일괄 초대 (`features/company/group/invite`)

- **API**: `@repo/api/user-file` — `downloadInviteTemplate(targetClientNo?)` · `uploadBulkInvite(file, targetClientNo?)` → `UploadPayloadResponse` (`success`, `totalCount`, `successCount`, `failCount`, `failRowList`, `redisKey?`).
- **FE SSOT**: `useInviteMemberFile(targetClientNo)` — 조직 상세 URL의 `orgnzClientNo`를 인자로 받는다.
- **`targetClientNo` 정책** (server-docs `userFileController.html`): **OWNER(O)만** cross-client로 전송. `useIsServiceOperator()`가 true일 때만 `effectiveTargetClientNo = targetClientNo`, 비-O(R/A 등)는 **양식·업로드 모두 미전송**(서버가 JWT 회사로 강제).
- **QA 계약**: O가 타 회사 조직 상세(`?clientNo=`)에서 일괄 초대 시 **양식 다운로드와 업로드가 동일 `targetClientNo`** 를 써야 조직/직급 드롭다운과 결과가 일치한다. 수정 전에는 업로드만 전송·양식은 본인 회사 기준이었음.
- **UI**: `InviteMemberPopup` 일괄 초대 탭 → `useInviteMemberFile` · 결과 팝업 `failRowList`/`redisKey` 실패 엑셀.


### BIZ_ERROR_CODES 사용 패턴

**에러코드 매직넘버 직접 사용 금지** — 반드시 `BIZ_ERROR_CODES.*` 상수를 사용한다.

#### 초대(`INVITE_*`) UX 분기

정본: server-docs `inviteAcceptController.html` · FE SSOT `features/auth/inviteApiError.ts` (auth 도메인 implicit shared — login·signup 양쪽 사용).

| 소비처 | 분기 |
|--------|------|
| `useGetInviteInfo` · `useInviteSignup` | `useMutation` + `meta: { silent: true }` + `resolveInviteGuestFlowError`. `31804 INVITE_ALREADY_REGISTERED` → alert 후 `/`(로그인). 그 외 서버 message alert |
| `useSelectClientHandlers` (accept/reject) | `meta: { silent: true }` + 직접 처리. `31801`·`31802`·`31805`·`31806` → pending 초대 목록에서 제거 |
| 구성원 초대(`insertInviteUser`)·재초대/철회 | 서버 message만 — 전역 `MutationCache.onError` |

```typescript
// ❌ 금지 — 매직넘버 직접 비교
if (String(error.code) === '13005') { ... }

// ✅ 올바른 방법
import { BIZ_ERROR_CODES, parseApiError, getApiErrorMessage } from '@repo/api'
import { resolveInviteGuestFlowError } from '@/features/auth/inviteApiError'

const action = resolveInviteGuestFlowError(error)
if (action.kind === 'redirect-login') {
  await alert.error(action.message)
  navigate({ to: '/' })
  return
}
if (action.kind === 'alert') await alert.error(action.message)

const { code, message } = parseApiError(error)
if (code === BIZ_ERROR_CODES.TERMS_VERSION_MISMATCH) {
  // 31703: 약관 버전 불일치 → 캐시 무효화(동작)는 유지, 문구는 서버 message 그대로
  queryClient.invalidateQueries({ queryKey: ['terms', 'SIGNUP'] })
  if (message) alert.error(message)
  return
}
if (code === BIZ_ERROR_CODES.TOO_MANY_REQUESTS) {
  // 13005: 레이트리밋 — useGetMe / useOrgSwitch 등 재시도 흐름에서 처리
}
// 서버 message 그대로 · FE 폴백 없음 (빈 message 면 표시하지 않음)
if (message) alert.error(message)
```

#### 객실 API 응답 필드 (OpenAPI 정본)

**정본 순서**: Gateway OpenAPI (`fe` 루트 `pnpm openapi` → `scripts/output/.cache-openapi.json`) → `@repo/api/event-room` → 화면. `server-docs/docs-api/biz/event/room/eventRoomController.html` HTML은 일부 필드명이 구버전일 수 있음 — OpenAPI + `@repo/api`를 정본으로 따른다.

| API | DTO | 필드 (OpenAPI) | FE 소비 |
|-----|-----|----------------|---------|
| `getEventRoomStayList` | `EventRoomStayListDtoV1` | `eventRoomStayNo`, `stayDate`, `roomCount`, `assignedCount` | `RoomInfoLoadModal` · `useReusableRoomList` — **잔여 객실** = `roomCount - assignedCount` (클라이언트 계산). `(임시)배정인원`·`미배정인원` 컬럼은 **이 DTO에 없음** |
| `getEventRoomDashboard` | `EventRoomDashboardResponseV1` | `totalRoomCount`, `fullRoomCount`, `remainingRoomCount`, `totalParticipantCount`, `unassignedCount`, `tempAssignedCount`, `confirmedAssignedCount` | `useGetEventRoomDashboard` — **행사·일정 단위 대시보드**. stay 목록 API와 필드·집계 단위가 다름 |
| `copyEventRoom` | — | `sourceEventRoomStayNo`, `targetEventRoomStayNo` | `useCopyEventRoom` — 객실 구성만 복사, 배정 정보 미복사 (server-docs §7) |

**날짜 선택 범위는 stay 목록 ∩ 행사기간**: `RoomAssignmentPage`의 날짜 피커(`scheduleDateMin`/`scheduleDateMax`)는 **`getEventRoomStayList` stay 목록과 행사기간의 교집합**으로 제한한다(`resolveRoomScheduleDateRange`: `min = max(첫 stayDate, 행사 startDate)`, `max = min(마지막 stayDate, 행사 endDate)`; stay 목록이 비면 행사 `startDate`/`endDate` 폴백). 숙박일(stay)은 "박" 단위라 **행사 마지막 날(체크아웃)은 stay 레코드가 없으므로**, 피커 max를 행사 종료일로 잡으면 마지막 날을 선택할 수 있으나 매칭되는 stay가 없어(`targetStay = roomStayList.find(stay => stay.stayDate === scheduleDateStr)` → `targetEventRoomStayNo === null`) **객실 등록·불러오기가 조용히 막힌다**(`RoomInfoRegisterModal`·`RoomInfoLoadModal`의 `confirmDisabled`, `NoRoomsGuide` 등록 버튼 무반응). 교집합 상한으로 **행사기간을 줄였을 때 남는 잔여(stale) stay**(행사기간 밖 날짜)도 노출되지 않는다. 서버는 stay를 **"숙박일 미존재 시" 행사기간 기반으로 1회 자동 생성**하므로(eventRoomController §1), stay 목록이 가용 숙박일의 SSOT다. **하루짜리 행사(0박)는 stay가 0개**라 객실 등록 자체가 불가능하며(서버 stay 미생성 + FE에 stay 생성 API 없음 — 숙박 모델상 정상), 이때 `NoRoomsGuide`는 무반응 등록 버튼 대신 **"이 행사는 숙박일이 없어 객실을 등록할 수 없습니다"** 안내를 표시한다(`targetEventRoomStayNo == null` 분기). 범위·하루행사 분기 단위테스트: `stayDateRange.utils.test.ts`·`NoRoomsGuide.test.tsx`.

**객실 엑셀 등록(`uploadExcelEventRoom`) — UploadPayloadResponse UI**: `RoomInfoRegisterModal` → `useEventRoomExcelRegister` → `mapRoomExcelUploadResult` → 공용 `BulkUploadResultPopup`(`failRowList` 그리드·`redisKey` 실패 내역 다운로드). 클라이언트 확장자 검증은 `validateXlsxFile` + `ExcelUploadField`(Figma 양식 불일치 인라인 에러). **전부 성공**(`failCount=0`)은 완료 Dialog만, **부분/전부 실패**는 결과 팝업. 구성원·조직 일괄 업로드와 동일 `BulkUploadResultPopup`·`useDownloadBulkFailList` 패턴.





---

## DataGrid 기능 상세·주의사항·소비처 (COMPONENT-GUIDE §7.4~7.6)


#### 컬럼 정의

```tsx
const columns: DataGridColumn[] = [
  { field: 'name', title: '이름', width: 200 },                                   // 기본
  { field: 'description', title: '설명', ellipsis: true },                         // 말줄임 + title 자동
  { field: 'status', title: '상태', cells: { data: (p) => <Badge>{p.dataItem?.status}</Badge> } }, // 커스텀 셀
  { field: 'date', title: '날짜', cells: { header: () => <div>📅 날짜</div> } },   // 커스텀 헤더
  { field: 'id', title: 'ID', width: 100, locked: true },                          // 좌측 고정
]
```

#### 선택 기능

제어 prop은 `selectedKeys`(다중) / `selectedKey`(단일) / `disabledKeys`. 도메인 행에 `selected` 필드를 두지 않고 `dataItemKey`와 동일한 문자열 id 집합으로 제어한다. 정본 예시: `entities/event/member/ui/MemberList`(다중), 위임 팝업(단일 라디오).

**함정 3종**:
1. **전체 목록 vs 현재 페이지 슬라이스** — 그리드는 `dataWithId` 전체와 `selectedKeys`를 맞춘다. `data`에 전체를 넘기면 타 페이지 id 체크도 유지되지만, **슬라이스만** 넘기면 타 페이지 id가 그리드에 없어 시각적으로 어긋난다 → 페이지 변경 시 선택 비우기 or 전체 데이터 전달.
2. **단일은 `selectedKey`만** 넘기면 `mode:'single'` 자동(`selectable` 생략 가능). 값은 `dataItemKey` 스케일(`null`/`''`=비움). 다중은 `selectable` + `selectedKeys`.
3. **`selectedKeys`·`selectedKey` 동시 전달 금지**(`selectedKeys` 우선). 하위호환: 둘 다 없고 `totalCount`(서버)만 있을 때만 행의 `selected`(`selectedField`로 변경) 읽음 — **신규 코드는 키 집합 사용**.

**체크박스 비활성화 (`disabledKeys`)**: 체크 불가 행 키 집합. `selectable`과 함께 쓰고, header 전체선택에서도 제외된다. 부모의 `onHeaderSelectionChange`도 동일 `disabledKeys` 기준으로 선택 집합을 구성해야 header checkbox 상태와 일치한다. **미준수(전체선택 핸들러가 disabled 키를 선택집합에 포함) 시**: 부모 `selectedKeys` ↔ 그리드 내부 `rowSelection`(disabled 제외)이 매 commit 반대로 동기화되어 2-cycle 진동 → **Maximum update depth exceeded 무한루프**(스택의 Radix `composeRefs`/`setRef`는 증상 위치). 정상 레퍼런스: `useTransportAssignmentPanel.handleParticipantHeaderSelection`(`.filter((p) => !disabledKeys.has(...))`).

> **반응성**: `disabledKeys` 값이 바뀌면 영향받는 행만 재렌더되어 즉시 반영된다(행별 `isDisabled`가 row memo 비교 대상 — 가상·비가상 그리드 모두). 예: 우측 패널에서 항목을 삭제해 더 이상 등록 대상이 아니게 되면 좌측 그리드의 해당 행 체크박스 disabled 가 자동 해제된다. (셀은 `disabledKeys`를 ref로 읽으므로, `data`·`selectedKeys`가 그대로고 `disabledKeys`만 바뀌는 경우에도 행이 재렌더되도록 `isDisabled`가 비교에 포함돼 있다.)

#### 컬럼 고정 (Sticky Pinning)

```tsx
const columns: DataGridColumn[] = [
  { field: 'id', title: 'ID', width: 100, locked: true },       // 좌측 고정 (locked | 'left')
  { field: 'name', title: '이름', width: 200 },
  { field: 'actions', title: '관리', width: 80, locked: 'right' }, // 우측 고정
]
```

#### 빈 상태 커스터마이징

```tsx
// 타입별 기본 설정 사용
<DataGrid data={[]} columns={columns}>
  <DataGridEmpty type="member" />  {/* 타입별 아이콘/메시지 적용 */}
</DataGrid>

// 완전 커스텀
<DataGrid data={[]} columns={columns}>
  <div>커스텀 빈 상태 UI</div>
</DataGrid>
```

#### 로딩 상태 (`isLoading`)

`isLoading={true}`를 넘기면 그리드 구조(헤더·빈 행)는 유지한 채, 절대 배치 오버레이로 `LoadingSpinner`를 표시한다. 그리드를 텍스트("로딩 중...")로 대체하지 않으므로 레이아웃 점프가 없다.

```tsx
<DataGrid
  data={data}
  columns={columns}
  isLoading={isLoading}
  pageable
/>
```

비-그리드 영역의 로딩에는 `LoadingSpinner`를 직접 사용한다 (`@/shared/ui/loading-spinner`).

#### 행 호버 밑줄 (그라데이션)

데이터 행에 포인터를 올리면, **해당 행 바로 아래**에 연한 그라데이션 밑줄이 나타난다. 구현은 `tbody` 제약 때문에 본문 행 `<tr>` 다음에 **보조 `<tr>` 한 줄**을 두고, 그 안의 단일 `colSpan` 셀에 그라데이션 바를 그린다. 보조 행은 `aria-hidden`으로 스크린 리더에서 제외한다. 데이터 행 `<tr>`에 Tailwind `peer` 클래스를 부여하고 보조 행에 `[tr.peer:hover_+_&]:opacity-80` arbitrary variant를 적용해 **CSS-only로 동작**한다 (React state 없음 — 회귀 시 hover마다 DataGrid 전체 재렌더 폭발).

시각 스펙(색·각도·불투명도)은 디자인 확정값을 쓰며 `data-grid.tsx` 모듈 상수로 둔다. **디자인 토큰 가이드의 일반 규칙과 달리** 이 밑줄만은 `#F4F4F4` 계열 고정값을 사용한다(토큰 `muted` 등과 수치가 다름). 열 너비·sticky 위치와 마찬가지로, 테이블 레이아웃·이 스펙 일부는 **인라인 `style`**을 허용한다.

#### 빈 값 표시 (plain 셀 SSOT)

**`readFormat` 없는 plain 필드**는 `ellipsis` 여부와 무관하게 `null`·`undefined`·`''` → **`-`** 로 표시한다(DataGrid 기본 셀 렌더 SSOT). 컬럼마다 `-` 폴백 커스텀 셀을 두지 않는다. `readFormat`(`date`/`tel`/공통코드/`number` 등)은 각 포맷터 규칙을 따른다(`number`·`percent` 빈 값은 `''` 등 — `format.ts` 정본).

#### 네이티브 셀 툴팁 (`title`)

**`ellipsis` 컬럼**의 텍스트 셀(커스텀 렌더러 **없는** 일반 값·`readFormat` 변환값)은 **행마다 네이티브 `title` 툴팁**이 자동 부여된다 — 말줄임(`…`)으로 가려진 전체 텍스트를 호버로 노출한다. 빈 값(`-`)·공통코드 lookup 실패(`''`)는 `title`을 생략한다. **비-`ellipsis` 셀은 전체가 보이므로 `title`을 달지 않는다**(중복 툴팁 노이즈 방지). 즉 툴팁의 기준은 "잘리는 셀"이며, 컬럼의 `ellipsis` 선언을 따른다(런타임 픽셀 측정 아님).

- **커스텀 `cell`/`cells.data` 셀**은 그리드가 표시 텍스트를 알 수 없어 자동 부여 대상이 아니다 — **잘리는 셀**이면 컬럼 정의에서 직접 `<span title={...}>`로 전체 텍스트를 노출한다. 짧은 고정값·Badge·버튼 셀은 달지 않는다. 단순 포맷/스타일용 커스텀 셀은 `readFormat`·`ellipsis`·`className`으로 기본 셀화하면 자동 부여 대상이 된다.
- **말줄임 셀은 `overflow-hidden overflow-clip text-ellipsis whitespace-nowrap`** (`truncate` 한 클래스 대신)로 작성한다 — `overflow-hidden` 말줄임 셀은 가로 스크롤 컨테이너라 텍스트 선택·트리플클릭 시 브라우저가 자동 스크롤해 `…`가 풀리고 텍스트가 밀린다. `overflow-clip`은 스크롤 컨테이너가 아니라 이 현상이 없다(선택·복사는 유지). **두 클래스를 함께** 두는 건 점진적 향상(progressive enhancement): Tailwind가 `.overflow-hidden`을 `.overflow-clip`보다 먼저 출력하므로 — `overflow:clip` 지원 브라우저(Chrome 90+/FF 81+/Safari 16+)는 `clip`이 이겨 클릭 풀림이 해소되고, 미지원 구형(예: Safari 15.x)은 `clip` 선언이 무효 처리돼 `hidden`으로 폴백한다(말줄임 유지·종전 동작, 회귀 없음). DataGrid `ellipsis: true` 기본 말줄임 셀은 이미 이렇게 돼 있어, 커스텀 셀이 자체 truncate 요소를 둘 때만 같은 두 클래스를 쓴다.
- 그리드 툴팁은 **네이티브(title)**, 그 외 영역은 Radix Tooltip — 두 패턴은 의도적으로 공존한다(통합하지 않음).

#### 행 확장 (accordion)

`accordion`을 켜면 토글 열이 추가되고, 행 클릭 시 `renderExpandedContent(row)` 영역이 펼쳐진다. 확장 토글 열·아이콘 크기는 `accordionColumnWidth`(기본 40)·`accordionIconSize`(기본 20)로 조정한다. `renderExpandedContent`는 소비처에서 `useCallback`으로 안정화한다(행 memo 비교에서 제외됨).

```tsx
<DataGrid
  data={rows}
  columns={columns}
  accordion
  renderExpandedContent={useCallback((row) => <DetailPanel row={row} />, [])}
/>
```

소비처: `features/event/transport/TransportManage.tsx`(교통편 카드 펼침).

#### 가상 스크롤 (virtualized)

대규모 목록은 `virtualized`로 `@tanstack/react-virtual` 기반 가상 스크롤을 켠다. 가상 모드에서는 **행 호버 밑줄·아코디언 확장 강조가 비활성**(가상화가 DOM 행 수를 overscan으로 제어). 일반 화면은 `<tr>`의 `content-visibility:auto`만으로 충분하므로 `virtualized` 없이 둔다.

```tsx
<DataGrid data={largeList} columns={columns} virtualized />
```

소비처: `features/event/transport/assignment/ui/popup/TransportAssignmentModal.tsx`.

### 7.5 주의사항

1. **import 경로**: `@/shared/components/data-grid` 등 **소스 파일**에서 import — `@/shared/ui/*` 아님
   ```tsx
   // ✅
   import { DataGrid, type DataGridColumn } from '@/shared/components/data-grid'

   // ❌ DataGrid는 shared/components 소스에 있음
   // import { DataGrid } from '@/shared/ui/button'
   ```

2. **readFormat 공통코드 치환**: `readFormat` 값이 `date`/`number`/`percent`/`string_removeZero`/`tel`가 아닌 문자열이면 공통코드 타입으로 간주해 codeId를 codeName으로 치환. DataGrid가 `useCommonCodeStore`를 직접 구독하므로 `CommonCodeProvider` 앱 주입만 있으면 별도 prop·Context 불필요.
   ```tsx
   // 이것만으로 충분 — 별도 hook·wrapper·prop 불필요 (공통코드 타입은 UPPER_SNAKE_CASE)
   { field: 'gender', title: '성별', readFormat: 'GENDER' }
   ```

3. **데이터 타입**: DataGrid는 `Record<string, unknown>` 제약이 있음. 커스텀 인터페이스는 `extends Record<string, unknown>` 추가 권장
   ```tsx
   interface MyRow extends Record<string, unknown> {
     id: string
     name: string
   }
   ```

4. **셀 렌더러**: `cell` 또는 `cells.data`는 `ReactNode`를 반환, `<td>` 태그를 반환하지 않음

### 7.6 사용처(소비처) — 40개 (정본: `grep "@/shared/components/data-grid"`)

도메인별 주요 소비처. 컬럼 정의 파일(`*Columns.tsx`)은 `DataGridColumn` 타입만 import한다.

| 도메인 | 컴포넌트(그리드 사용) |
|--------|----------------------|
| 행사 목록 | `entities/event/ui/EventList`, `entities/event/ui/SelectEventPopup` |
| 구성원 | `entities/event/member/ui/MemberList`(행사 참가자), `features/company/group/MemberList`·`list/ui/GroupList`(구성원), `features/event/member/unsigned/ui/popup/UnsignedParticipantModal` |
| 일정 참가자 | `features/event/schedule/ParticipantDualPanelSection`(이중패널 UI), `ParticipantDualPanelModal`(이중패널 모달 래퍼·엑셀 업로드), `participant/ui/popup/ParticipantInfoModal` |
| 객실 | `features/event/room/ui/room-assignment/ParticipantListColumn`, `manual-assign/ui/popup/ManualRoomAssignmentModal`, `info-load/ui/popup/RoomInfoLoadModal`, `excel-register/ui/popup/RoomInfoRegisterModal`(엑셀 등록·`BulkUploadResultPopup`) |
| 교통편 | `features/event/transport/TransportManage`(**accordion**), `assignment/ui/popup/TransportAssignmentModal`(**virtualized**) |
| 조직 | `features/company/orgnz/OrgnzMemberTable`, `member-move/ui/popup/OrgnzViewMembersModal` |
| 회사 | `features/company/company-list/ui/CompanyInfoList` |
| 공용 | `shared/components/bulk-upload-result-popup`(업로드 결과 — 구성원·조직·객실·참가자 일괄 등록) |

---


---

## 폼 `<form>` Enter 제출 패턴 (FORM_VALIDATION §2.5.1)


`<form>`에 `onSubmit`이 없으면 입력 중 **Enter** 시 브라우저가 **현재 URL로 GET 제출**한다(기본 `method="get"`). 폼 필드만 쿼리로 붙고, 라우트에 없는 키는 기존 `search`와 섞이거나 필수 파라미터가 사라진다.

TanStack Router `validateSearch`(Zod)가 있는 화면에서는 알 수 없는 쿼리만 남고 필수 숫자 필드가 `undefined` → `z.coerce.number()`가 **`NaN`** 이 되어 **라우트 매칭 단계에서 런타임 에러**가 난다.

| 사례 | 증상 URL 예 |
|------|-------------|
| 구성원 초대 팝업(`InviteMemberPopup`)에서 Enter | `/company/group/detail?email=...&userName=...` — **`orgnzNo` 누락** |

**`validateSearch`가 있는 대표 라우트**(GET 오염 시 영향 큼): `/company/group/detail`(`orgnzNo`), `/company/detail`(`clientNo`), `/event/{member,schedule,room,transport}/list`(`eventRouteSearchSchema`), `/company/orgnz/list`·`/company/hrCode/list`(optional `clientNo`), `/`(optional `redirect`).

#### 패턴 표 (정본)

| 유형 | `onSubmit` | Enter 동작 | 레퍼런스 |
|------|------------|------------|----------|
| **페이지** 로그인·회원가입·마이페이지 등 | `form.handleSubmit(onSubmit)` | Zod 검증 후 제출 | `LoginForm`, `SignUpForm`, `CompanyForm` |
| **목록 검색** 폼 | `e.preventDefault()` + `handleSearch()` | 검색 실행(버튼과 동일) | `EventSearchForm`, `MemberSearchForm` |
| **Popup** + RHF + 푸터 확인 | `e.preventDefault()` **만** | 확인은 **`Popup` `onConfirm`만** — Enter로 확인 연결 **금지** | `InviteMemberPopup`, `MemberEditPopup` |
| **Popup** + RHF, `<form>` 없음 | — (`div` + `FormProvider`) | 필드별 기본 동작; GET 제출 없음 | `TransportFormModal`, `EventCreateEditPopup` |
| 라디오·버튼만 (`type="button"`) | `e.preventDefault()` | GET 제출 방지(방어) | `SelectIdForm` |

```tsx
// ✅ Popup 내부 — RHF 필드 묶음용 form, 제출은 푸터 onConfirm
<form className="space-y-10" noValidate onSubmit={(e) => e.preventDefault()}>
  {/* Controller … */}
</form>
<Popup onConfirm={handleInviteConfirm} confirmDisabled={…} />

// ✅ 목록 검색
<form
  noValidate
  onSubmit={(e) => {
    e.preventDefault()
    handleSearch()
  }}
>

// ✅ 페이지
<form onSubmit={form.handleSubmit(onSubmit)} noValidate>

// ❌ 금지 — onSubmit 없는 form (Enter → GET, validateSearch 깨짐)
<form className="space-y-10" noValidate>

// ❌ 금지 — Popup에서 Enter를 onConfirm에 연결 (실수 제출·다필드·탭 UX)
<form onSubmit={() => onConfirm()} />
```

> Popup 확인 버튼은 `@/shared/ui/popup`에서 **`type="button"`** 이라 클릭만 안전하다. 위험은 **폼 안 텍스트 입력에서 Enter**일 때만 발생한다.


---

## queryKey 위치와 도메인 무효화 (FRONTEND-DEV §7.4 — 위 §queryKeys 패턴과 함께 참조)


#### (1) `entities/` 조회 훅 — 인라인 export

**각 조회 훅 파일**에 queryKey 상수·팩토리를 **인라인 export**한다(훅과 키가 함께 이동·삭제). 키 자체는 `[...X_QUERY_KEY, params]`로 조합, 파라미터화 키는 팩토리(예: `eventDetailQueryKey(eventCode)`). 소비 패턴:

```typescript
// entities 훅: 자기 파일에서 정의 + 사용
export const useGetEventParticipantList = (params) =>
  useQuery({ queryKey: [...PARTICIPANT_LIST_QUERY_KEY, params], queryFn: () => getEventParticipantList(params) })

// features 훅: 조회 훅 파일에서 import해 단일 키 무효화 (또는 아래 도메인 헬퍼)
import { COMPANY_MEMBER_LIST_QUERY_KEY } from '@/entities/company/group/useMemberList'
```

정본 키 파일: `useGetEventList.ts`(`EVENT_LIST_QUERY_KEY_BASE`·`EVENT_LIST_QUERY_STALE_MS`) · `useGetEventParticipantList.ts` · `useMemberList.ts` · `useGetEventDetail.ts`(+`eventDetailQueryKey`).

**팝업·모달 재마운트 — `staleTime` (2026-06-02)**

> 전역 기본이 `staleTime: 0` + `refetchOnMount: 'always'`(항상 fresh — conventions §staleTime)이므로, 캐시 opt-in 훅은 **`refetchOnMount: true`(stale 일 때만)를 병기**해야 의도가 유지된다.

| 훅 | staleTime | 무효화 |
|----|-----------|--------|
| `useGetEventList` | `EVENT_LIST_QUERY_STALE_MS` (60s) | 검색·필터 변경 시 queryKey 변경으로 자동 refetch |
| `useGetEventRoomCardList` · `useReusableRoomList` · `useGetEventRoomPreAssignedParticipants` | `EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS` (60s, `eventRoomQueryOptions.ts`) | `invalidateRoomAssignmentDomainQueries` |

`refetchOnMount: 'always'`는 위 객실 훅에서 제거했다. 라우트 진입 fresh 정책은 `useFreshOnRouteEnter`가 담당한다.

```typescript
queryClient.invalidateQueries({ queryKey: COMPANY_MEMBER_LIST_QUERY_KEY })
```

**`ME_QUERY_KEY` / `meQueryKey(authEpoch)`:** `entities/auth/useGetMe.ts`에 인라인 export — authEpoch 기반 세션별 캐시 격리 패턴.

#### (2) `features/<domain>/<sub-domain>/queryKeys.ts` — factory + 무효화 헬퍼

큰 서브도메인(예: `event/schedule`, `event/room`, `event/member`, `company/orgnz`, `company/group`)은 루트에 **`queryKeys.ts`** 를 둘 수 있다. **조회용 `*_QUERY_KEY`의 정본은 entities 훅 파일**을 유지하고, 여기서는 import 후 **여러 화면·뮤테이션에서 같은 무효화 묶음**을 재사용하는 것이 목적이다.

| 함수 | 파일 | 역할 요약 |
|------|------|-----------|
| `invalidateRoomAssignmentDomainQueries(qc)` | `features/event/room/queryKeys.ts` | 객실 배정·연동 쿼리(카드·대시보드·배정 리스트·stay 목록·사전배정·참가자 목록/대시보드 등) 일괄 무효화 |
| `useInvalidateRoom` | 동일 | 훅 래핑으로 위와 동일 |
| `invalidateMemberQueriesForEvent(qc, eventCode)` | `features/event/member/queryKeys.ts` | **특정 행사** 참가자 목록 + 참가자 대시보드 + 단체복 설정(`UNIFORM_SETTING_QUERY_KEY`) |
| `invalidateOrgnzQueries(qc)` | `features/company/orgnz/queryKeys.ts` | 조직 트리·상세·구성원 |
| `useInvalidateOrgnz` | 동일 | 훅 래핑 |
| `invalidateGroupQueries(qc)` | `features/company/group/queryKeys.ts` | 회사 구성원 목록 + 조직(그룹) 그리드 목록 + 대표관리자 위임 후보(`REPRESENTATIVE_DELEGATION_CANDIDATES_QUERY_KEY`) |
| `useInvalidateGroup` | 동일 | 훅 래핑 |
| `useInvalidateSchedule` 등 | 해당 sub-domain `queryKeys.ts` | `scheduleKeys.all` 등 도메인 정책에 맞는 일괄 무효화 |

**행사 일정 목록 특기:** `useScheduleListByDate`(일정관리)·기타 호출처가 같은 `getEventScheduleList`( `@repo/api/schedule` )를 쓰면, 패키지 쪽에서 목록 각 행을 직렬화 호환 차이까지 고려할 때 **`normalizeScheduleListRow`**로 보정된다. 통합 목록과 옵션 세트 등록 API 분리·화면 브레이크다운 구조는 [ARCHITECTURE.md](../../webAdmin/docs/ARCHITECTURE.md) 「§10 행사 도메인」내 **일정관리 — 목록 조회·옵션일정 표시 계약**을 정본으로 한다.

엑셀 업로드 등 **추가 키**가 필요하면 도메인 헬퍼 호출 뒤 `invalidateQueries`를 한 줄 더 호출한다(예: 조직 일괄등록 후 `GROUP_LIST_QUERY_KEY`).


---

## 공통코드 금지 카탈로그 (COMMON-CODE-GUIDE §하지 말아야 할 것)


**공통코드 값을 하드코딩하지 말 것** — `[{value:'A',label:'가입완료'},…]` 직접 배열 대신 `useCodeList('MEMBERSHIP_STATUS')`.

**도메인별 thin wrapper 훅 만들지 말 것** — `useMembershipStatusOptions = () => useCodeList(...)` 같은 단순 래퍼 금지. `useCodeList('OFFICE_DUTY')`처럼 코드타입을 직접 넣는다.

**FALLBACK 배열 추가 금지 (인증 화면 한정)** — 인증 화면은 서버가 항상 코드타입을 제공하므로 `data.length === 0` 대비 하드코딩 fallback 금지(`data.length > 0 ? … : [{value:'CEO',…}]` 금지).

> **비인증 화면**은 §「비인증(guest) 화면용 정적 코드」 규칙을 따른다 — `useCodeList`+하드코딩 fallback이 아니라 **`useGuestCodeList` + `GUEST_COMMON_CODES`**.

**`list`를 raw 데이터로 사용하지 말 것** — `list`는 `{ value, label }`만. `extension1~5`·`icon` 등 부가 필드는 `data` 사용(`list.map(x => x.icon)`은 undefined).
