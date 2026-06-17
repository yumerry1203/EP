# 04 — 커밋 스코프 규칙 L1 승격 (commitlint + lefthook)

## 롤아웃 결정

**도입 확정이나 착수 순서는 마지막** — 다른 standards-upgrade 항목·코드 작업 정리 후. 코드가 아니라 **팀 워크플로 변경**이고, 가치 창은 *다인 커밋(리드+위임 개발자) 기간 한정*(1인 핸드오프 후 ROI 급락)이라 급하지 않다.

구현 시 아래대로 — **무겁게(error+CI) 가지 않는다**:
1. **severity = warn 우선**: `scope-enum` 을 `[1, ...]`(warning, 커밋 통과)로 soft-launch → 모두 인지한 뒤 `[2, ...]`(error/block)로 승격. 미인지 상태 hard-block 금지.
2. **CI 강제 추가 안 함**: 로컬 commit-msg 훅(넛지)으로 충분. 다인 커밋 창이 곧 닫히므로 MR CI 커밋 검사는 과투자.
3. **개발자 공지 선행**: 강제 켜기 전, 개발자가 보는 위치(루트 `CONTRIBUTING.md` 등 — `.claude/knowledge/conventions.md` 는 AI 리뷰용이라 개발자 미열람)에 커밋 스코프 한 장 요약 배포.
4. **`harness` 스코프 채택 여부**: 착수 시 결정 후 enum 확정(아래 §구현 주석과 동일).

## 배경

conventions.md §스코프 태깅(`feat(web):`·`fix(app):`·무scope=공유·패키지 scope·concern scope 금지)이 현재 **reviewer(L2) 집행** — 사람/AI가 봐야 잡힌다. 패턴화 가능한 규칙은 L1(기계, 토큰 0)로 내리는 게 이 레포 4계층 철학. 현업 표준 = commitlint.

## 구현 (0.5일)

1. 루트 devDep: `@commitlint/cli` + `@commitlint/config-conventional`
2. `commitlint.config.mjs` (fe 루트):

```js
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // 허용 scope = 워크스페이스 경계만 (conventions §스코프 태깅)
    'scope-enum': [2, 'always', ['web', 'app', 'api', 'common-code', 'design-token', 'icons', 'harness']],
    // 무scope 허용 (공유/양쪽 = 기본)
    'scope-empty': [0],
    'subject-case': [0],          // 한국어 제목
    'header-max-length': [2, 'always', 120],
  },
}
```

> `harness` scope 는 현재 브랜치 관례 — 채택 여부 결정 후 enum 확정. concern scope(`ui`·`design`·`auth`)는 enum 에 없으므로 자동 차단.

3. `lefthook.yml` 에 훅 추가:

```yaml
commit-msg:
  commands:
    commitlint:
      run: pnpm exec commitlint --edit {1}
```

4. CI 는 추가 불요(로컬 훅 + MR 커밋들은 이미 훅 통과분). 우회(`--no-verify`)는 기존 정책대로 금지.

## 수용 기준

- [ ] `feat(ui): x` 커밋 시도 → **차단** / `feat: x`·`fix(app): x` → 통과
- [ ] 한국어 제목·본문 통과 (subject-case off)
- [ ] conventions.md §스코프 태깅 "강제" 열을 reviewer → **commitlint(L1)** 로 갱신
- [ ] `.claude/README.md`·fe/CLAUDE.md 의 lefthook 절에 commit-msg 훅 1줄 반영

## 검증

```bash
echo "feat(ui): 잘못된 스코프" | pnpm exec commitlint   # 실패해야 함
echo "feat(web): 정상" | pnpm exec commitlint            # 통과
```
