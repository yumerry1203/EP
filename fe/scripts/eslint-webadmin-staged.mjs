/**
 * lefthook pre-commit: webAdmin staged 파일 Prettier(--write) + ESLint(--fix).
 * lefthook은 {staged_files}를 git root(fe/) 기준 상대 경로로 전달하지만
 * Prettier/ESLint는 fe/webAdmin/ CWD에서 실행되므로 webAdmin/ 접두사를 제거한 뒤 넘긴다.
 *
 * Prettier 를 먼저(포맷·className 정렬), 그 다음 ESLint --fix(룰·import 정렬). 둘은 한 프로세스
 * 안에서 순차 실행 — lefthook parallel(도메인별 disjoint glob)을 유지하면서 같은 파일에 대한
 * 동시 쓰기 경쟁을 피한다. (.prettierrc·.prettierignore·prettier-plugin-tailwindcss 는 cwd 기준 해석)
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const webAdminDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'webAdmin')
// webAdmin/ 접두사를 제거 — fe/webAdmin CWD 기준 경로로 정규화.
// staged 목록의 삭제(D)·rename 된 파일은 실제 존재하는 것만 ESLint 에 넘긴다
// (없는 경로를 주면 "No files matching" exit 2 → merge/대량삭제 커밋에서 hook 깨짐).
const eslintFiles = process.argv
  .slice(2)
  .map((f) => f.replace(/^webAdmin[\\/]/, ''))
  .filter((f) => existsSync(path.join(webAdminDir, f)))
if (eslintFiles.length === 0) {
  process.exit(0)
}

// Node 22 는 win32 에서 .cmd/.bat 를 shell:false 로 spawn 하면 EINVAL (CVE-2024-27980 패치) →
// pnpm.cmd 대신 node 로 CLI(JS)를 직접 실행한다. node(.exe)는 EINVAL 없고,
// shell 미경유라 경로 메타문자(TanStack Router `$variant`·`(app)`·`[id]`)가 argv 로 그대로 안전 전달.

// 1) Prettier --write (생성 파일 routeTree.gen.ts 는 .prettierignore 로 자동 제외)
const prettierBin = path.join(
  path.dirname(require.resolve('prettier/package.json', { paths: [webAdminDir] })),
  'bin',
  'prettier.cjs',
)
const prettierResult = spawnSync(
  process.execPath,
  [prettierBin, '--write', '--ignore-unknown', ...eslintFiles],
  { cwd: webAdminDir, stdio: 'inherit' },
)
if (prettierResult.status !== 0) {
  process.exit(prettierResult.status ?? 1)
}

// 2) ESLint --fix
const eslintBin = path.join(
  path.dirname(require.resolve('eslint/package.json', { paths: [webAdminDir] })),
  'bin',
  'eslint.js',
)
const result = spawnSync(
  process.execPath,
  [eslintBin, '--fix', '--no-warn-ignored', ...eslintFiles],
  { cwd: webAdminDir, stdio: 'inherit' },
)

process.exit(result.status ?? 1)
