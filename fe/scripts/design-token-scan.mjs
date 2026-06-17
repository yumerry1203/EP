/**
 * design-token-sync 스캐너 (Tier-1) — arbitrary className 검출 (비차단 리포트)
 *
 * 실행 (fe 루트):
 *   pnpm design-token-scan          (리포트만, exit 0)
 *   pnpm design-token-scan --strict (위반 있으면 exit 1)
 *
 * 결과: scripts/output/design-token-scan.{md,json}
 * 정본: .claude/knowledge/design-qa.md
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { ALLOWLIST } from './design-token-scan.config.mjs'
import { isAllowlisted, scanContent } from './design-token-scan.rules.mjs'

const ROOT = process.cwd()
const SCAN_DIRS = ['webAdmin/src', 'appUser/src']
const EXT = /\.(tsx|ts)$/
const SKIP = /(\.test\.|\.spec\.|\/generated\/|node_modules)/

function walk(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p, acc)
    else if (EXT.test(e.name) && !SKIP.test(p.replace(/\\/g, '/'))) acc.push(p)
  }
  return acc
}

export function scanFiles(files) {
  const findings = []
  for (const file of files) {
    const rel = relative(ROOT, file).replace(/\\/g, '/')
    const content = readFileSync(file, 'utf8')
    for (const f of scanContent(content)) {
      if (isAllowlisted(rel, f.rule, ALLOWLIST)) continue
      findings.push({ file: rel, ...f })
    }
  }
  const summary = {
    total: findings.length,
    high: findings.filter((f) => f.severity === 'high').length,
    warn: findings.filter((f) => f.severity === 'warn').length,
    fixable: findings.filter((f) => f.fixable).length,
  }
  return { findings, summary }
}

function toMarkdown({ findings, summary }) {
  const lines = [
    '# design-token 스캐너 리포트 (Tier-1)',
    '',
    `- 위반 ${summary.total} (high ${summary.high} · warn ${summary.warn}) · 자동제안가능 ${summary.fixable}`,
    '',
    '| rule | sev | file:line | found | suggested |',
    '|------|-----|-----------|-------|-----------|',
    ...findings.map(
      (f) => `| ${f.rule} | ${f.severity} | ${f.file}:${f.line} | \`${f.found}\` | ${f.suggested ?? '-'} |`
    ),
  ]
  return lines.join('\n') + '\n'
}

function main() {
  const strict = process.argv.includes('--strict')
  const files = SCAN_DIRS.flatMap((d) => walk(join(ROOT, d)))
  const report = scanFiles(files)
  mkdirSync(join(ROOT, 'scripts/output'), { recursive: true })
  writeFileSync(join(ROOT, 'scripts/output/design-token-scan.json'), JSON.stringify(report, null, 2))
  writeFileSync(join(ROOT, 'scripts/output/design-token-scan.md'), toMarkdown(report))
  const { total, high, warn, fixable } = report.summary
  console.log(
    `[design-token-scan] 위반 ${total} (high ${high}·warn ${warn}), 제안 ${fixable}. → scripts/output/design-token-scan.md`
  )
  if (strict && total > 0) process.exit(1)
}

// CLI 직접 실행 시에만 main() (import 시에는 scanFiles 만 노출 — 테스트는 .test.mjs 라 미발동)
if (process.argv[1]?.endsWith('design-token-scan.mjs')) {
  main()
}
