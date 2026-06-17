/**
 * pnpm clean — 환경 초기화용 node_modules / 빌드 산출물 삭제.
 *
 * 기존 root package.json 의 인라인 `node -e "..."` 한 줄을 분리.
 * 워크스페이스(webAdmin · appUser · packages/*)를 동적으로 스캔하므로
 * 새 패키지를 추가해도 이 스크립트를 수정할 필요가 없다.
 *
 * 삭제 대상:
 *   - 루트 + 모든 워크스페이스의 node_modules
 *   - @repo/design-token 의 dist (tsup 산출물 — prepare 로 재생성)
 *   - scripts/output (검증 스크립트 캐시·리포트 — pnpm openapi / design-token-diff 로 재생성. 평소엔 덮어쓰기라 삭제 불필요, 디스크 정리용)
 *
 * 실행 후: `pnpm install` 로 클린 재설치.
 */
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// pnpm-workspace.yaml 의 패턴(packages/* · webAdmin · appUser)과 동일하게 워크스페이스 디렉터리 수집
const packagesDir = path.join(root, 'packages')
const packageDirs = existsSync(packagesDir)
  ? readdirSync(packagesDir)
      .map((name) => path.join(packagesDir, name))
      .filter((p) => statSync(p).isDirectory())
  : []

const workspaceDirs = [root, path.join(root, 'webAdmin'), path.join(root, 'appUser'), ...packageDirs]

// 삭제 대상: 각 워크스페이스 node_modules + design-token dist + 검증 스크립트 생성물
const targets = [
  ...workspaceDirs.map((dir) => path.join(dir, 'node_modules')),
  path.join(root, 'packages', 'design-token', 'dist'),
  path.join(root, 'scripts', 'output'),
]

for (const target of targets) {
  if (!existsSync(target)) continue
  try {
    rmSync(target, { recursive: true, force: true })
    console.log('removed', path.relative(root, target) || target)
  } catch (error) {
    console.warn('skip   ', path.relative(root, target), '-', error.message)
  }
}
