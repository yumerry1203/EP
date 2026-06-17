# fe — 작업 순서 로드맵

> **현황**: FE 리드 1인 + 앱 기능구현 위임 개발자 1인. 웹 QA 마무리 단계, 앱 기능개발 진행 중, 아키텍처·컨벤션은 리드가 양쪽 정의.
> **원칙**: 위임 개발자의 **신규 코드가 발산하기 전에 규칙을 박는 작업이 시간에 가장 민감** → 하네스·컨벤션 enforcement 가 1순위. 기존 코드 일괄 rename 은 머지 충돌 위험으로 핸드오프 후.
> **제외 확정(팀 결정)**: Sentry 등 관측성 SDK · Storybook · Detox — 도입 안 함.

## 순서

### 0. (상시) 웹 QA + 발견 버그 회귀 E2E 박기

- QA 중 발견·수정한 버그는 그 자리에서 `webAdmin/e2e/ui-event-*.spec.ts` 회귀 가드로 고정 (전체참가·일정취소 패턴).
- 이게 곧 유닛 감사 registry([`registry/unit-registry.yaml`](../registry/unit-registry.yaml)) 채우기 + 하네스 실전 검증. (감사 계획: [feature-audit.md](./feature-audit.md))

### 1. 하네스 점검·개선 ≡ web↔app 수렴 (지금, 최우선)

> 수렴 잔여 정본: [standards-upgrade/08](./standards-upgrade/08-convergence-remainder.md).

- 공통 컨벤션 SSOT(`.claude/knowledge/conventions.md`) 배선. 신규 코드 집행은 reviewer 상시.
- standards-upgrade 현황(정본: [standards-upgrade/README](./standards-upgrade/README.md)): **message catalog(06)=진행 중(appUser 잔여)**(app `shared/messages/ko.ts` 8도메인 배포, **webAdmin 전 도메인 이관 완료**). **commitlint(04)=도입 확정·마지막**(warn-first·CI 없이·공지 선행). **queryOptions(03)=보류**(트리거 게이트). **turbo(05)=도입 보류**(ROI 낮음).
- [수렴 잔여](./standards-upgrade/08-convergence-remainder.md) 참조.

### 2. 보안 quick win (잔여는 OWASP 정본 참조)

> **보안(OWASP Top 10 2025)**: A05 XSS는 FE 3중 방어(정제+CSP+네비 차단)+테스트. 잔여 = 서버 저장 시점 sanitize(BE 협의)·Maps 키 Console 제한(운영)·OTA 코드사이닝(§5). 정본: `fe/CLAUDE.md`·`webAdmin/CLAUDE.md`(인증/토큰)·`appUser/CLAUDE.md`·`server-docs`.

### 3. 웹측 자동화 (앱 안 기다림)

> 정본: [`.claude/knowledge/design-qa.md`](../.claude/knowledge/design-qa.md) (token diff·Code Connect·페이지 VR — Storybook·Chromatic 제외 반영).

- **Token diff**: `scripts/design-token-diff.mjs`(`pnpm design-token-diff`) — Figma Variables ↔ `@repo/design-token` equality 비차단 리포트. **차단 CI 게이트 보류**(ROI 부족 + 부분시드 거짓커버리지). 진짜 자동화 엔드게임은 **단일출처 생성**(Tokens Studio→DTCG→Style Dictionary)이며 **디자인 churn/디자이너 토큰소유/멀티브랜드 스케일** 트리거 전엔 보류.
- **우선순위**: 같은 예산이면 **Code Connect(Button→Input→Dialog)가 token-diff 보다 레버리지 높음** — 이미 쓰는 MCP design-to-code(`appUser-device-tester`·`/dt`·`unit-audit`)의 정확도를 직접 올리고 컴포넌트 드리프트(현재 무방비)를 잡음. 페이지 VR(Playwright `toHaveScreenshot`)은 최후·flaky 비용 고려.

### 4. 앱 E2E 자동화 (앱 안정화·핸드오프 후)

> **도구 결정** (계획 상세: [feature-audit.md](./feature-audit.md) §G): Detox ❌(EAS-only·Windows 한글경로·iOS=macOS 충돌) / **agent-device(MCP) AI 탐색** ✅(이미 `appUser-device-tester` + `/dt` 보유) / **Maestro** ☑(결정적 회귀) / **agent-browser(browser-use 류) ❌** — RN 네이티브는 DOM 없어 부적합, 네이티브는 agent-device+Maestro 가 정답.

- 트리거: 앱 기능개발 종료/QA 진입 시점. 그 전엔 계약 게이트(`pnpm openapi`)만 유지.
- 유닛 감사 registry 의 app 확장([feature-audit.md](./feature-audit.md) §G)과 함께.

### 5. OWASP 잔여 (후순위)

- **P1 — EAS OTA 코드사이닝 (A08)**: 배포 보안·팀 결정 의존. 키 생성 → `app.config.js` 설정 → 배포 절차 반영.

## 검증

```bash
pnpm check                  # lint + type-check + test
pnpm type-check:admin:e2e   # webAdmin E2E 스펙 TS
pnpm openapi                # @repo/api ↔ Gateway OpenAPI
```
