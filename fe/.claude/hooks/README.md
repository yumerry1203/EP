# `.claude/hooks/`

> 상위 인덱스: [`../README.md`](../README.md)

Claude Code **PostToolUse 훅 스크립트** 2개. Edit / Write / MultiEdit 직후 자동 실행.

## `lint-on-edit.mjs`

- 대상: `.ts` `.tsx` `.js` `.jsx` `.mjs` `.cjs` 확장자 파일
- 건너뜀: `node_modules`, `dist`, `build`, `.next`, `.expo`, `coverage`, `.turbo`
- `webAdmin/` 하위 → `pnpm -F webAdmin exec eslint --fix <file>`
- `appUser/` 하위 → `pnpm -F appUser exec eslint --fix <file>`
- 두 workspace 밖 파일 → 무시 (에러 없음)
- 실패(exit 2) → Claude 가 lint 오류를 받아 수정 후 재시도. `eslint-disable` 추가로 우회 금지.

## `validate-nativewind.mjs`

- 대상: `appUser/` 하위 `.tsx` 파일만 (테스트 파일 제외)
- 검사 규칙 5종:
  1. `className={\`...${...}\`}` — dynamic template literal className 금지
  2. `rounded-[...]` in className — arbitrary radius 금지
  3. `FlatList` import from `react-native` — `AppList` 사용
  4. `from 'expo-haptics'` — `@/shared/lib/haptic` 경유
  5. `from '@gorhom/bottom-sheet'` — `AppBottomSheet` 사용
- **예외(래퍼 파일)**: `@gorhom/bottom-sheet` 직접 import 는 아래 파일만 허용 — `appUser/src/shared/components/app-bottom-sheet.tsx`, `screen-bottom-sheet.tsx`, `appUser/app/_layout.tsx` (`BOTTOM_SHEET_WRAPPER_FILES` in `validate-nativewind.mjs`)
- 위반 시 exit 2 → Claude 가 오류를 받아 수정. 우회 금지.

PII 마스킹·React Query 동기화 같은 **앱 도메인 규칙**은 여기 두지 않는다 → `fe/.claude/knowledge/webadmin.md`(PII)·`webAdmin/docs/FRONTEND-DEVELOPMENT-GUIDE.md`(알림·SSE) 참고.
