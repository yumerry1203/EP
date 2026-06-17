# webAdmin 디자인 토큰 가이드

> **대상**: webAdmin 개발자  
> **전체 토큰**: [@repo/design-token README](../../packages/design-token/README.md)  
> **정본**: `fe/webAdmin/tailwind.config.js` — 아래는 해당 파일과 **동일 축**이며, 세부(예: `point-gray-hover`)는 소스를 본다.

## 1. 설정 구조

webAdmin은 **`@repo/design-token`** 워크스페이스 패키지(`fe/packages/design-token`)의 **Web preset**(`tailwind/preset.js`)을 사용합니다. Tailwind 버전은 `fe/webAdmin/package.json`의 `tailwindcss`와 동일합니다(**3.4.19**).

핵심 배선(전체는 정본 `tailwind.config.js` — config 원문을 여기 복제하지 않는다):

- `presets: [designTokenPreset]` (`@repo/design-token/tailwind/preset.js`)
- 앱 자체 `theme.extend`는 `point-gray-hover`(= `colors.gray[1]`) 1건 + `tailwindcss-animate` 플러그인

`@repo/design-token`의 `tailwind/preset.js`가 토큰을 Tailwind `theme.extend`로 변환합니다.
- spacing: 표준 Tailwind 스케일 (1 unit = 0.25rem = 4px, 브라우저 기본 16px 기준) — preset에서 별도 override 없음
- fontSize·lineHeight: `typography.ts`의 px 값을 **÷16 → rem** (프리셋 내 `fontSize / 16`, `lineHeight / 16`)
- borderRadius: `radius.ts` px → 문자열 (`9999` → `9999px` 등)
- boxShadow: `shadow.ts` 각 키의 **`.web`** 문자열
- zIndex: `zIndex.ts` 숫자 그대로 (`z-dropdown`, `z-modal` 등)

---

## 2. Typography

`text-{variant}` className으로 fontSize + lineHeight + fontWeight가 한 번에 적용됩니다.

```tsx
// 제목류
<h2 className="text-title-3">행사 목록</h2>          // 24px, semibold
<h3 className="text-title-6">섹션 제목</h3>          // 18px, semibold
<h4 className="text-title-8">카드 제목</h4>          // 16px, semibold

// 모바일 호환 스케일 (app과 동일)
<p className="text-m-7">본문 (16px, medium)</p>
<p className="text-m-10">라벨 (14px, medium)</p>
<span className="text-m-11">보조 텍스트 (14px)</span>
<span className="text-m-12">최소 텍스트 (12px)</span>

// 바디
<p className="text-body-5">설명 (14px, regular)</p>
<p className="text-body-7">작은 설명 (12px, medium)</p>
```

### Tailwind 기본 text-* 클래스와 충돌 주의

| 클래스 | 의미 |
|--------|------|
| `text-sm` | Tailwind 기본 (0.875rem ≈ 14px) — **사용 금지** |
| `text-base` | Tailwind 기본 (1rem ≈ 16px) — **사용 금지** |
| `text-m-7` | design-token m-7 (16px, medium) — **사용** |
| `text-body-5` | design-token body-5 (14px, regular) — **사용** |

**규칙**: `text-sm`, `text-base`, `text-lg` 등 Tailwind 기본 폰트 클래스 사용 금지.
`text-m-*`, `text-title-*`, `text-body-*`만 사용.

---

## 3. 색상

모든 색상은 토큰 className으로 사용합니다.

```tsx
// 기본
<div className="bg-background text-foreground" />
<div className="bg-muted text-muted-foreground" />

// Primary
<div className="bg-primary text-primary-foreground" />      // 버튼, CTA
<div className="bg-primary-10" />                           // 극연한 민트 배경
<div className="bg-primary-20" />                           // 연한 민트 배경 (헤더 등)
<div className="bg-primary-gradient" />                     // 그라디언트 버튼

// Gray — 1(밝음)~4(어두움) 현업 관례
<span className="text-gray-4">강조 텍스트</span>           // #1A1A1A (가장 어두움)
<span className="text-gray-3">본문</span>                  // #444444
<span className="text-gray-2">보조</span>                  // #666666
<span className="text-gray-1">연한 보조</span>             // #999999 (가장 밝음)

// Semantic
<span className="text-danger">에러 메시지</span>
<div className="border border-input" />                     // 입력 테두리
<div className="border border-border" />                    // 카드 테두리
<div className="border border-line" />                      // 구분선

// Overlay (모달 딤)
<div className="fixed inset-0 bg-foreground-overlay" />     // 모달 오버레이

// Point
<span className="text-point-success">성공</span>
<span className="text-point-navy">강조</span>
```

### 금지 패턴

```tsx
// ❌ 하드코딩 색상
<div className="bg-[#11C5A7]" />
<div className="bg-[#1A1A1A66]" />    // bg-foreground-overlay 사용

// ❌ CSS에서 직접 rgba
.overlay { background-color: rgba(26, 26, 26, 0.8); }  // 토큰 사용

// ✅ 토큰
<div className="bg-primary" />
<div className="bg-foreground-overlay" />
```

---

## 4. Spacing

표준 Tailwind 스케일 (1 unit = 0.25rem = 4px, 브라우저 기본 16px 기준).

```tsx
// 기본 사용 — 표준 Tailwind 스케일
<div className="px-6 py-4 gap-2" />   // 24px, 16px, 8px
<div className="mt-8 mb-4" />          // 32px, 16px
<div className="h-14 w-full" />        // 버튼 높이 56px

// 예시: mt-1=4px, mt-2=8px, mt-4=16px, mt-6=24px, mt-8=32px
```

**주의**: 표준 Tailwind 스케일을 사용합니다.
- `mt-1` = 4px (0.25rem)
- `mt-4` = 16px (1rem)
- `mt-8` = 32px (2rem)

---

## 5. Border Radius

```tsx
<div className="rounded-sm" />    // 4px — 태그, 배지
<div className="rounded-md" />    // 8px — 인풋, 카드
<div className="rounded-lg" />    // 12px — 버튼(lg), 팝업
<div className="rounded-xl" />    // 16px — 바텀시트
<div className="rounded-card" />  // 20px — 행사 카드
<div className="rounded-2xl" />   // 24px — 라지 카드
<div className="rounded-3xl" />   // 32px — 대형 섹션
<div className="rounded-full" />  // 원형
```

**금지**: `rounded-[25.6px]`, `rounded-[20px]` 등 arbitrary 값.

---

## 6. Shadow

```tsx
<div className="shadow-sm" />        // 0 1px 4px (인풋 포커스 등)
<div className="shadow-card" />      // 0 2px 8px (카드 리스트)
<div className="shadow-default" />   // 2px 2px 16px (플로팅, 드롭다운)
<div className="shadow-md" />        // 0 4px 16px (모달)
<div className="shadow-lg" />        // 0 8px 24px (바텀시트)
```

---

## 7. Z-Index

```tsx
<div className="z-dropdown" />         // 1000 — 드롭다운, 툴팁
<div className="z-sticky" />           // 1020 — sticky 헤더
<div className="z-modal" />            // 1100 — 모달
<div className="z-dropdown-modal" />   // 1150 — 모달 내부 DatePicker, Combobox 등
<div className="z-toast" />            // 1200 — 토스트
<div className="z-alert" />            // 1300 — 알림
```

**권장**: 전역 레이어(모달·드롭다운·토스트) 순서는 위 토큰만 사용.

**예외**: 같은 스택킹 컨텍스트 안에서만 겹침 순서를 줄 때 `z-[1]`, `z-[2]` 등이 **소량** 쓰일 수 있다 (`DataGrid` 고정 열, 폼 카드 before/after 레이어 등). `z-[999]` 같은 큰 임의값·모달과 동일 레벨 경쟁은 피한다.

---

## 8. CVA variant 시스템

`shared/ui` 컴포넌트는 CVA(Class Variance Authority)로 variant를 관리합니다.

```tsx
// 직접 className 하드코딩 금지
<button className="bg-primary text-white px-16 h-40 rounded-md">

// variant 사용
<Button variant="default" size="default">확인</Button>
<Button variant="outline" size="sm">취소</Button>
<Button variant="muted">보조</Button>
```

variant 정의 위치: `src/shared/ui/styles/*.variants.ts`

---

## 9. 체크리스트

PR 전 확인:

- [ ] `text-sm`, `text-base` 등 Tailwind 기본 폰트 클래스 없음 → `text-m-*`, `text-title-*` 사용
- [ ] 하드코딩 hex/rgba 없음 → 토큰 className 사용
- [ ] `rounded-[...]` arbitrary 없음 → `rounded-sm` ~ `rounded-3xl` · `rounded-card` 사용
- [ ] `z-50`, `z-[...]` 없음 → `z-modal`, `z-dropdown` 등 사용
- [ ] `shadow-[...]` 없음 → `shadow-default`, `shadow-md` 등 사용
- [ ] `w-[...]`, `h-[...]` 최소화 → spacing 토큰으로 대체 가능한지 확인

---

## 10. 관련 문서

- [../../packages/design-token/README.md](../../packages/design-token/README.md) — 패키지 구조·토큰 소스
- [ARCHITECTURE.md](./ARCHITECTURE.md) — 프로젝트 구조
- [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) — 개발 패턴
