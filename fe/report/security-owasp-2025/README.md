# 보안 — OWASP Top 10 2025 점검 남은 작업

> **범위**: `webAdmin` + `appUser` + `packages/*` **프론트엔드가 실제 책임지는 표면** — XSS 싱크·토큰 저장/전송·시크릿·공급망·OTA 무결성. ([owasp.org/Top10/2025](https://owasp.org/Top10/2025/) 기준)
> **기준**: 코드베이스 직접 정적 분석. PASS 카테고리·완료 항목·점수는 싣지 않는다 — *실제 남은 작업만*.
> **전제**: 실제 인가·서버측 인젝션(SQL 등)·세션 권위는 **서버(Gateway/`server-docs`) 책임**. "클라이언트 권한 체크는 우회 가능"류는 취약점으로 보지 않음(서버가 권한의 단일 출처).
> **정본**: [`fe/CLAUDE.md`](../../CLAUDE.md) · [`webAdmin/CLAUDE.md`](../../webAdmin/CLAUDE.md) 인증/토큰 · [`appUser/CLAUDE.md`](../../appUser/CLAUDE.md) · `server-docs`.

전수 점검 결과 PASS: A01(접근제어) · A03(공급망) · A04(암호) · A06(설계) · A09(로깅) · A10(예외처리). 아래는 **남은 작업이 있는 항목만**.

> **A05 appUser 약관 WebView Stored XSS — FE 방어 완료**: `sanitizeTermsWebViewHtml`(실행 요소·핸들러·위험 URL 제거, 반복 패스) + WebView CSP `default-src 'none'`(엔진 백스톱 — `injectedJavaScript`는 WKUserScript/evaluateJavascript 경로라 CSP 비적용, autoHeight 보존) + `onShouldStartLoadWithRequest` http(s) 차단 + `originWhitelist` 축소 3중 방어 + 악성 페이로드 테스트 9종. RN 은 DOM 부재로 DOMPurify 계열 불가(isomorphic-dompurify=jsdom 의존, sanitize-html=postcss/Node 내장 의존 Metro 리스크)해 정제+CSP 조합 채택.
> 잔여(낮음): **서버 약관 저장 시점 sanitize** — BE 협의 항목(서버가 정제 저장하면 FE 1층의 파서리스 한계 보완·webAdmin 과 완전 일원화). 아래 P1 뒤로.

---

## P1 — A08 Software/Data Integrity: appUser EAS OTA 코드사이닝 미설정

**문제**: OTA(EAS Update)가 preview·production에서 활성(`useOtaUpdates`)인데 `expo-updates` 코드사이닝 미설정 — 레포 전체 `codeSigning*` grep 0건. 클라이언트가 채널 번들을 **서명 검증 없이** 실행.

- 위치: `appUser/app.config.js` `updates`(`url: u.expo.dev/...`, `runtimeVersion.policy: 'appVersion'`) · `appUser/eas.json` 채널(development/preview/production)
- 악용: 채널/발행 크레덴셜(`EXPO_TOKEN`)·Expo 계정(`fingate-platform`) 탈취 시 악성 JS 번들을 전체 프로덕션 설치본에 푸시 → JS 런타임 RCE(SecureStore 토큰 탈취·API 리다이렉트·피싱 UI). 현재 유일 방어선=채널 접근통제.

**남은 작업**

- [ ] 코드사이닝 키 생성 → `app.config.js` `updates.codeSigningCertificate` + `codeSigningMetadata` 설정.
- [ ] 개인키로 서명 발행 파이프라인(`expo-updates codesigning:*`) — `appUser/docs/BUILD-AND-DEPLOY.md` 배포 절차에 반영.
- [ ] (운영) `EXPO_TOKEN`·Expo 계정 접근 통제 점검 — 이건 FE 코드 아님(배포 보안). 도입 여부 팀 결정.

---

## P2 — A02: Maps 키 Cloud Console 제한 (운영 — FE 코드 아님)

`webAdmin/.env` git 추적 해제는 **완료**(`git rm --cached`, `.gitignore:40` 발효 — 로컬 파일 유지, 신규 클론은 `.env.example` 참조).

- [ ] `VITE_GOOGLE_MAPS_API_KEY`를 Google Cloud Console에서 **HTTP 리퍼러 + API 제한** (브라우저 노출 JS 키의 실질 통제는 비밀유지가 아니라 이 제한). 정본 의도: `webAdmin/.gitignore:39` "시크릿은 Parameter Store에서 관리".
- [ ] **(2026-06-12 추가) appUser Geocoding 키** — `app.config.js` `extra.GOOGLE_MAPS_GEOCODING_API_KEY` 가 JS 번들에 임베드되고 `shared/lib/google-maps-geocode.ts` 에서 클라 `fetch` 로 직접 호출(`ScheduleMapPage` 주소→좌표 fallback). **webAdmin 의 위 VITE 키와 별개**이며, fetch 용이라 앱 서명으로 제한 불가 → Cloud Console 에서 **Geocoding API 전용 제한 + 일일 쿼터 캡 + 빌링 알림**(이상적: 게이트웨이 서버 프록시로 키를 클라에서 제거). FE 코드 보강은 완료(`extra` fallback 체인의 네이티브 SDK 키 2종 제거 — 번들 노출로 인한 네이티브 제한 무력화 차단).

---

## 의도적 비대상 / 용인된 트레이드오프 (작업 아님)

- **webAdmin RT가 localStorage 저장 (A07)** — 단기 AT뿐 아니라 장기 RT까지 `localStorage`(`store.ts` partialize · `shared/lib/auth/storage.ts`). XSS 시 노출 표면이나 `webAdmin/CLAUDE.md` 「인증/토큰 아키텍처」에 **명시된 의도적 트레이드오프**(httpOnly 미사용). 서버측 RT 1회용 회전+재사용 탐지(BIZ 31014~31019)로 창 제한. → **잔여 리스크 통제의 핵심은 XSS 표면 최소화(= P0 닫기)**. 저장 전략 변경은 별도 결정. (cf. [`../README.md`](../README.md) §의도적 비대상)
- **CSP·보안 헤더** — [`../README.md`](../README.md) §의도적 비대상대로 FE 코드 아님(리버스 프록시/배포 레이어). 관리자 SPA 방어심화로 검토 가능하나 본 트랙 작업 아님.
- **appUser 토큰 저장** — 네이티브 `expo-secure-store`(`core/storage.ts`). AsyncStorage 폴백은 Web/Expo Go 전용(프로덕션 비도달). 정상.

## 검증

```bash
# P0 (appUser)
pnpm -F appUser lint && pnpm -F appUser type-check
pnpm -F appUser test:run
# P1 (config 변경 시 — app.config.js plugins 변경은 prebuild 필요)
pnpm -F appUser type-check
# 전체
pnpm check
```

정본·스펙: `fe/CLAUDE.md` · `webAdmin/CLAUDE.md`(인증/토큰) · `appUser/CLAUDE.md` · `appUser/docs/BUILD-AND-DEPLOY.md` · `server-docs`.
