/**
 * @repo/design-token ↔ Figma Variables 토큰 equality 대조 (결정적 — CI 게이트용)
 *
 * 실행 (fe 루트):
 *   pnpm design-token-diff
 *
 * 동작:
 *   1. packages/design-token/src/tokens/*.ts 를 TS 컴파일러로 in-memory 트랜스파일 → import,
 *      실제 평가된 토큰 객체(grayScale 참조·gradient 템플릿까지) 추출
 *   2. MAPPING(아래 SSOT)으로 Figma 변수 키 ↔ 코드 경로 정규화 후 값 equality 비교
 *   3. mismatch / 코드경로 깨짐 → exit 1 (게이트). PENDING(레퍼런스 미수록)·UNMAPPED 은 경고만
 *
 * 환경 변수:
 *   DESIGN_TOKEN_FIGMA — Figma 레퍼런스 JSON 경로 (기본: registry/design-token-figma.json)
 *
 * 결과:
 *   scripts/output/design-token-verify.md
 *   scripts/output/design-token-verify.json
 *
 * 한계 (착수 전제):
 *   Figma 레퍼런스 JSON 은 현재 design-qa.md §매핑 문서값 시드(부분). Figma fileKey 확보 후
 *   MCP get_variable_defs 전체 export 로 교체하면 MAPPING 행을 늘려 커버리지 확장.
 *   정본: .claude/knowledge/design-qa.md
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..')
const require = createRequire(import.meta.url)

const TOKENS_DIR = path.join(REPO_ROOT, 'packages/design-token/src/tokens')
const FIGMA_REF = process.env.DESIGN_TOKEN_FIGMA
  ? path.resolve(REPO_ROOT, process.env.DESIGN_TOKEN_FIGMA)
  : path.join(REPO_ROOT, 'registry', 'design-token-figma.json')
const OUT_DIR = path.join(__dirname, 'output')

/** pnpm은 종종 typescript를 워크스페이스 루트로 호이스팅한다. */
const resolveTsLib = () => {
  const candidates = [
    path.join(REPO_ROOT, 'packages/design-token/node_modules/typescript/lib/typescript.js'),
    path.join(REPO_ROOT, 'node_modules/typescript/lib/typescript.js'),
  ]
  return candidates.find((p) => fs.existsSync(p)) ?? null
}

/**
 * Figma 변수 실명 ↔ 코드 토큰 경로 매핑 (SSOT).
 * figma 키 = registry/design-token-figma.json 의 변수명(= Figma 변수 실명, 예 'Gray/#444').
 * code = packages/design-token export 경로(예: radius export 명은 `borderRadius`).
 * 값으로 대조하므로 동일값 코드토큰이 여럿이면 canonical 선택(White/#FFFFFF→background 등).
 * 폰트(PC/*, composite Font)는 미등록=UNMAPPED — composite 파싱 대조는 후속.
 * 새 노드 export 로 변수 늘면 registry/design-token-figma.json + 이 표를 함께 확장.
 */
const MAPPING = [
  // ── 색상 (Figma 색 프레임 189-21327) ──
  { figma: 'Primary/Green 100', code: ['colors', 'primary', '100'], kind: 'color' },
  { figma: 'Primary/Green 10', code: ['colors', 'primary', '10'], kind: 'color' },
  { figma: 'Primary/Green 20', code: ['colors', 'primary', '20'], kind: 'color' },
  { figma: 'Primary/Green 50', code: ['colors', 'primary', '50'], kind: 'color' },
  { figma: 'Primary/Green 60', code: ['colors', 'primary', '60'], kind: 'color' },
  { figma: 'Primary/Green 70', code: ['colors', 'primary', '70'], kind: 'color' },
  { figma: 'Primary/Green 80', code: ['colors', 'primary', '80'], kind: 'color' },
  { figma: 'Primary/Bule 100', code: ['colors', 'secondary', 'DEFAULT'], kind: 'color' },
  { figma: 'Primary/Bule 10', code: ['colors', 'secondary', '10'], kind: 'color' },
  { figma: 'Point/#40E193', code: ['colors', 'point', 'success'], kind: 'color' },
  { figma: 'Point/#1C274C', code: ['colors', 'point', 'navy'], kind: 'color' },
  { figma: 'Point/#B9C2CE', code: ['colors', 'point', 'gray'], kind: 'color' },
  { figma: 'Gray/#999', code: ['colors', 'gray', '1'], kind: 'color' },
  { figma: 'Gray/#666', code: ['colors', 'gray', '2'], kind: 'color' },
  { figma: 'Gray/#444', code: ['colors', 'gray', '3'], kind: 'color' },
  { figma: 'Gray/#1A1A1A', code: ['colors', 'gray', '4'], kind: 'color' },
  { figma: 'BG/#F6F8F9', code: ['colors', 'muted'], kind: 'color' },
  { figma: 'BG/#EAECF0', code: ['colors', 'chromeDivider'], kind: 'color' },
  { figma: 'White/#FFFFFF', code: ['colors', 'background'], kind: 'color' },
  { figma: 'Line/#EEE', code: ['colors', 'line'], kind: 'color' },
  { figma: 'Line/#DDD', code: ['colors', 'input'], kind: 'color' },
  { figma: 'Line/#CCC', code: ['colors', 'disabled', 'foreground2'], kind: 'color' },
  { figma: 'System/Error', code: ['colors', 'danger', 'DEFAULT'], kind: 'color' },
  // ── PC 타이포 (Figma 189-21285) → title-1..8 / body-1..8 ──
  { figma: 'PC/PC_32_SB', code: ['typography', 'title-1'], kind: 'font' },
  { figma: 'PC/PC_32_M', code: ['typography', 'title-2'], kind: 'font' },
  { figma: 'PC/PC_24_SB', code: ['typography', 'title-3'], kind: 'font' },
  { figma: 'PC/PC_20_SB', code: ['typography', 'title-4'], kind: 'font' },
  { figma: 'PC/PC_20_M', code: ['typography', 'title-5'], kind: 'font' },
  { figma: 'PC/PC_18_SB', code: ['typography', 'title-6'], kind: 'font' },
  { figma: 'PC/PC_18_M', code: ['typography', 'title-7'], kind: 'font' },
  { figma: 'PC/PC_16_SB', code: ['typography', 'title-8'], kind: 'font' },
  { figma: 'PC/PC_16_M', code: ['typography', 'body-1'], kind: 'font' },
  { figma: 'PC/PC_16_R', code: ['typography', 'body-2'], kind: 'font' },
  { figma: 'PC/PC_14_SB', code: ['typography', 'body-3'], kind: 'font' },
  { figma: 'PC/PC_14_M', code: ['typography', 'body-4'], kind: 'font' },
  { figma: 'PC/PC_14_R', code: ['typography', 'body-5'], kind: 'font' },
  { figma: 'PC/PC_12_SB', code: ['typography', 'body-6'], kind: 'font' },
  { figma: 'PC/PC_12_M', code: ['typography', 'body-7'], kind: 'font' },
  { figma: 'PC/PC_12_R', code: ['typography', 'body-8'], kind: 'font' },
  // ── 모바일 타이포 (Figma 5575-260) → m-1..12 ──
  { figma: 'M/M_26_SB', code: ['typography', 'm-1'], kind: 'font' },
  { figma: 'M/M_20_SB', code: ['typography', 'm-2'], kind: 'font' },
  { figma: 'M/M_20_M', code: ['typography', 'm-3'], kind: 'font' },
  { figma: 'M/M_18_SB', code: ['typography', 'm-4'], kind: 'font' },
  { figma: 'M/M_18_M', code: ['typography', 'm-5'], kind: 'font' },
  { figma: 'M/M_16_SB', code: ['typography', 'm-6'], kind: 'font' },
  { figma: 'M/M_16_M', code: ['typography', 'm-7'], kind: 'font' },
  { figma: 'M/M_16_R', code: ['typography', 'm-8'], kind: 'font' },
  { figma: 'M/M_14_SB', code: ['typography', 'm-9'], kind: 'font' },
  { figma: 'M/M_14_M', code: ['typography', 'm-10'], kind: 'font' },
  { figma: 'M/M_14_R', code: ['typography', 'm-11'], kind: 'font' },
  { figma: 'M/M_12_R', code: ['typography', 'm-12'], kind: 'font' },
]

/** 토큰 leaf 파일을 트랜스파일 → data-URL import 해서 평가된 export 를 합친다. */
const loadCodeTokens = async (ts) => {
  const files = fs
    .readdirSync(TOKENS_DIR)
    .filter((f) => f.endsWith('.ts') && f !== 'index.ts')
  const merged = {}
  for (const file of files) {
    const src = fs.readFileSync(path.join(TOKENS_DIR, file), 'utf8')
    const { outputText } = ts.transpileModule(src, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    })
    const mod = await import(`data:text/javascript,${encodeURIComponent(outputText)}`)
    Object.assign(merged, mod)
  }
  return merged
}

const resolvePath = (root, segs) => segs.reduce((o, k) => (o == null ? undefined : o[k]), root)

const normColor = (v) => String(v).trim().toUpperCase()

/** Figma Font(...) 문자열 → { size, weight, lineHeight } */
const parseFigmaFont = (s) => {
  const pick = (k) => {
    const m = String(s).match(new RegExp(`${k}:\\s*([0-9.]+)`))
    return m ? Number(m[1]) : undefined
  }
  return { size: pick('size'), weight: pick('weight'), lineHeight: pick('lineHeight') }
}
/** 코드 typography 객체 {fontSize,lineHeight,fontWeight} ↔ Figma Font 문자열 (size·weight·lineHeight 동일) */
const fontEqual = (codeObj, figStr) => {
  if (!codeObj || typeof codeObj !== 'object') return false
  const f = parseFigmaFont(figStr)
  return Number(codeObj.fontSize) === f.size &&
    Number(codeObj.fontWeight) === f.weight &&
    Number(codeObj.lineHeight) === f.lineHeight
}
const fmtFontCode = (o) => (o && typeof o === 'object') ? `${o.fontSize}/${o.lineHeight}/${o.fontWeight}` : String(o)
const fmtFontFig = (s) => { const f = parseFigmaFont(s); return `${f.size}/${f.lineHeight}/${f.weight}` }
/** 리포트 표시용 — font 는 size/lh/weight 로 압축, 그 외 원값 */
const dispCode = (r) => (r.kind === 'font' && r.codeVal) ? fmtFontCode(r.codeVal) : r.codeVal
const dispFig = (r) => (r.kind === 'font' && r.figVal) ? fmtFontFig(r.figVal) : r.figVal

const equalByKind = (kind, codeVal, figVal) =>
  kind === 'color' ? normColor(codeVal) === normColor(figVal)
  : kind === 'font' ? fontEqual(codeVal, figVal)
  : Number(codeVal) === Number(figVal)

const main = async () => {
  const tsLib = resolveTsLib()
  if (!tsLib) {
    console.error('✗ typescript 를 찾지 못했습니다. `pnpm install` 후 재시도.')
    process.exit(2)
  }
  const ts = require(tsLib)

  if (!fs.existsSync(FIGMA_REF)) {
    console.error(`✗ Figma 레퍼런스 없음: ${path.relative(REPO_ROOT, FIGMA_REF).replace(/\\/g, '/')}`)
    process.exit(2)
  }
  const figmaDoc = JSON.parse(fs.readFileSync(FIGMA_REF, 'utf8'))
  const figmaVars = figmaDoc.variables ?? {}
  const code = await loadCodeTokens(ts)

  const rows = []
  for (const m of MAPPING) {
    const codeVal = resolvePath(code, m.code)
    const figVal = figmaVars[m.figma]
    const base = { kind: m.kind, figma: m.figma, code: m.code.join('.') }
    if (codeVal === undefined) {
      rows.push({ ...base, status: 'BROKEN_CODE_PATH', codeVal: null, figVal: figVal ?? null })
    } else if (figVal === undefined) {
      rows.push({ ...base, status: 'PENDING', codeVal, figVal: null })
    } else if (equalByKind(m.kind, codeVal, figVal)) {
      rows.push({ ...base, status: 'MATCH', codeVal, figVal })
    } else {
      rows.push({ ...base, status: 'MISMATCH', codeVal, figVal })
    }
  }

  const mappedFigmaKeys = new Set(MAPPING.map((m) => m.figma))
  const unmapped = Object.keys(figmaVars).filter((k) => !mappedFigmaKeys.has(k))

  const counts = rows.reduce((acc, r) => ((acc[r.status] = (acc[r.status] ?? 0) + 1), acc), {})
  const failed = (counts.MISMATCH ?? 0) + (counts.BROKEN_CODE_PATH ?? 0)

  // 콘솔 요약
  const icon = { MATCH: '✓', MISMATCH: '✗', PENDING: '·', BROKEN_CODE_PATH: '✗' }
  console.log('\n@repo/design-token ↔ Figma Variables 대조\n')
  for (const r of rows) {
    const detail = r.status === 'MATCH' ? `= ${dispCode(r)}` : `code=${dispCode(r)} figma=${dispFig(r)}`
    console.log(`  ${icon[r.status] ?? ' '} [${r.status}] ${r.figma} ↔ ${r.code}  ${detail}`)
  }
  if (unmapped.length) console.log(`\n  · UNMAPPED (레퍼런스에 있으나 MAPPING 미정의): ${unmapped.join(', ')}`)
  console.log(
    `\n요약: MATCH ${counts.MATCH ?? 0} · MISMATCH ${counts.MISMATCH ?? 0} · PENDING ${counts.PENDING ?? 0} · BROKEN ${counts.BROKEN_CODE_PATH ?? 0} · UNMAPPED ${unmapped.length}`,
  )

  // 리포트 출력 (scripts/output — gitignore)
  fs.mkdirSync(OUT_DIR, { recursive: true })
  fs.writeFileSync(
    path.join(OUT_DIR, 'design-token-verify.json'),
    JSON.stringify({ counts, failed, unmapped, rows, figmaSource: figmaDoc.$meta ?? null }, null, 2),
  )
  const md = [
    '# design-token ↔ Figma Variables 대조',
    '',
    `- MATCH **${counts.MATCH ?? 0}** · MISMATCH **${counts.MISMATCH ?? 0}** · PENDING ${counts.PENDING ?? 0} · BROKEN ${counts.BROKEN_CODE_PATH ?? 0} · UNMAPPED ${unmapped.length}`,
    `- Figma 소스: ${figmaDoc.$meta?.source ?? '(미상)'}`,
    '',
    '| status | figma | code | code값 | figma값 |',
    '|--------|-------|------|--------|---------|',
    ...rows.map((r) => `| ${r.status} | \`${r.figma}\` | \`${r.code}\` | ${dispCode(r) ?? ''} | ${dispFig(r) ?? ''} |`),
  ].join('\n')
  fs.writeFileSync(path.join(OUT_DIR, 'design-token-verify.md'), `${md}\n`)

  process.exit(failed > 0 ? 1 : 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(2)
})
