/**
 * lefthook pre-commit: appUser/* staged 파일을 Prettier(--write) + ESLint(--fix) 처리.
 * appUser cwd 기준 `src/...` 경로로 변환한다.
 *
 * Prettier 를 먼저(포맷·className 정렬), 그 다음 ESLint --fix(룰·import 정렬). 한 프로세스
 * 안 순차 실행으로 lefthook parallel(앱별 disjoint glob)을 유지하면서 동시 쓰기 경쟁을 피한다.
 * (.prettierrc·prettier-plugin-tailwindcss 는 cwd 기준 해석)
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const appUserDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'appUser')
// staged 목록엔 삭제(D)·rename 된 파일도 포함된다. 없는 경로를 ESLint 에 주면
// "No files matching" 으로 exit 2 → merge/대량삭제 커밋에서 hook 이 깨지므로 실제 존재 파일만 검사.
const eslintFiles = process.argv
  .slice(2)
  .map((f) => f.replace(/^appUser[/\\]/, ''))
  .filter((f) => existsSync(path.join(appUserDir, f)))
if (eslintFiles.length === 0) {
  process.exit(0)
}

// Node 22 는 win32 에서 .cmd/.bat 를 shell:false 로 spawn 하면 EINVAL (CVE-2024-27980 패치) →
// pnpm.cmd 대신 node 로 CLI(JS)를 직접 실행한다. node(.exe)는 EINVAL 없고,
// shell 미경유라 경로 메타문자(Expo Router `(auth)`/`(app)` 괄호·`[id]`·`$param`)가 argv 로 그대로 안전 전달.

// 1) Prettier --write
const prettierBin = path.join(
  path.dirname(require.resolve('prettier/package.json', { paths: [appUserDir] })),
  'bin',
  'prettier.cjs',
)
const prettierResult = spawnSync(
  process.execPath,
  [prettierBin, '--write', '--ignore-unknown', ...eslintFiles],
  { cwd: appUserDir, stdio: 'inherit' },
)
if (prettierResult.status !== 0) {
  process.exit(prettierResult.status ?? 1)
}

// 2) ESLint --fix
const eslintBin = path.join(
  path.dirname(require.resolve('eslint/package.json', { paths: [appUserDir] })),
  'bin',
  'eslint.js',
)
const result = spawnSync(
  process.execPath,
  [eslintBin, '--fix', '--no-warn-ignored', ...eslintFiles],
  { cwd: appUserDir, stdio: 'inherit' },
)

process.exit(result.status ?? 1)
