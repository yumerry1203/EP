# landing

모꼬지(Moggoji) 랜딩 페이지입니다. 번들러 없이 HTML + CSS + 바닐라 JS로 구성됩니다.

## 페이지

| 파일 | 설명 |
|------|------|
| `index.html` | 메인 랜딩 (히어로·섹션 스크롤 애니메이션) |
| `inquiry.html` | 도입 문의 폼·모달 |

두 페이지 모두 `css/style.css`를 공통으로 사용합니다.

## 폴더 구조

```
landing/
├── index.html
├── inquiry.html
├── favicon.svg
├── fonts/                  # Pretendard woff2 (로컬 웹폰트)
├── images/
├── js/
│   ├── main.js             # 헤더 스크롤 상태
│   ├── gsap-init.js        # PC/모바일 GSAP 전환 오케스트레이터
│   ├── gsap-pc.js          # PC(≥1025px) ScrollTrigger 애니메이션
│   ├── gsap-mobile.js      # 모바일 GSAP 스텁 (추가 시 확장)
│   └── vendor/             # npm install 시 복사되는 GSAP 빌드
├── css/
│   ├── style.css           # CSS 진입점 (@import)
│   ├── fonts.css           # @font-face (Pretendard)
│   ├── variables.css       # :root 디자인 토큰
│   ├── common.css          # reset·베이스·공통 컴포넌트
│   ├── layout.css          # 헤더·섹션·푸터 레이아웃
│   └── inquiry.css         # 문의 페이지 스타일
├── scripts/
│   └── vendor-gsap.cjs     # node_modules → js/vendor 복사
└── package.json
```

## 시작하기

```bash
cd landing
npm install          # GSAP → js/vendor/ 복사 (postinstall)
```

`index.html` 또는 `inquiry.html`을 브라우저에서 열면 됩니다. CSS는 빌드 없이 바로 반영됩니다.

## CSS

| 파일 | 역할 |
|------|------|
| `variables.css` | 색·간격 등 CSS 변수 (`:root`) |
| `common.css` | reset, 버튼, `.section-inner` 등 공통 |
| `layout.css` | 헤더·섹션·푸터 (데스크톱 기준 + `@media (max-width: 1024px)`) |
| `fonts.css` | 로컬 Pretendard `@font-face` |
| `inquiry.css` | 문의 폼·모달 |

반응형은 **데스크톱 우선**, 단일 브레이크포인트 **1024px**입니다.

## JavaScript

### `index.html` 로드 순서

1. `js/vendor/gsap.min.js`, `ScrollTrigger.min.js`
2. `gsap-pc.js` → `gsap-mobile.js` → `gsap-init.js`
3. `main.js`

`gsap-init.js`가 뷰포트에 맞춰 PC/모바일 모듈을 켜고 끕니다. 실제 스크롤 연출은 현재 **`gsap-pc.js`**에 있습니다.

### `inquiry.html`

- `main.js` — 공통 헤더 스크롤
- 페이지 하단 인라인 스크립트 — 동의 체크·모달

GSAP은 문의 페이지에서 사용하지 않습니다.

## GSAP 벤더 복사

`npm install` 시 `scripts/vendor-gsap.cjs`가 `node_modules/gsap/dist/`에서 `js/vendor/`로 파일을 복사합니다. GSAP 버전을 올린 뒤에는 다음을 다시 실행하세요.

```bash
npm run vendor:gsap
```

## npm scripts

| 명령 | 설명 |
|------|------|
| `npm run vendor:gsap` | GSAP·ScrollTrigger를 `js/vendor/`에 복사 |
