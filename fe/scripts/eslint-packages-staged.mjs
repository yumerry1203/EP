/**
 * lefthook pre-commit: packages/* staged 파일을 webAdmin eslint로 검사.
 * webAdmin cwd 기준으로 ../packages/... 경로를 넘긴다.
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const webAdminDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'webAdmin')
// staged 목록의 삭제(D)·rename 된 파일은 실제 존재하는 것만 ESLint 에 넘긴다
// (없는 경로를 주면 "No files matching" exit 2 → merge/대량삭제 커밋에서 hook 깨짐).
const eslintFiles = process.argv
  .slice(2)
  .map((f) => path.join('..', f))
  .filter((f) => existsSync(path.join(webAdminDir, f)))
if (eslintFiles.length === 0) {
  process.exit(0)
}

// Node 22 는 win32 에서 .cmd/.bat 를 shell:false 로 spawn 하면 EINVAL (CVE-2024-27980 패치) →
// pnpm.cmd 대신 node 로 ESLint CLI(JS)를 직접 실행한다. node(.exe)는 EINVAL 없고,
// shell 미경유라 경로 메타문자(`$`·`()` 등)가 argv 로 그대로 안전 전달.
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
