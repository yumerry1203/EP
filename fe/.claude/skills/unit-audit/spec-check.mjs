#!/usr/bin/env node
/**
 * L3 구조화 기획 ↔ 코드 결정적 대조기 (spec-conformance)
 * ---------------------------------------------------------------------------
 * 문제: 기획 spec-conformance 정확도가 낮은 근본 원인 = 기획이 Figma 텍스트(stale·instance에 묻힘)라
 *       AI 가 읽어 추측. 해결: 기획을 **구조화 스펙**(registry/spec/<screenCode>.yaml)으로 한 번 저작하면
 *       "spec 항목 ↔ 코드 grep" 이 **결정적**이 된다(AI 추측 0). = automation-loop 스포크 3.
 *
 * 스펙 스키마 (registry/spec/<screenCode>.yaml):
 *   screenCode: WEB_MY_02_P
 *   unit: 비밀번호변경
 *   code: features/mypage            # grep 대상 폴더(코드 경로)
 *   fields: [currentPassword, newPassword, ...]        # 코드에 존재해야 할 필드/식별자
 *   copy:   ["비밀번호 변경이 완료되었습니다"]            # 디자인 SoT 문구(아래 copyHit 카탈로그-aware 대조)
 *   rules:  [{ desc: 기존≠신규 검증, grep: "기존 비밀번호와 다른" }]   # 기획 SoT 규칙→코드 토큰
 *
 * SoT: copy(문구·라벨·alert)=디자인 시안 정본 / rules·플로우=기획 정본. 코드가 어느 쪽과 달라도 드리프트.
 * copy 판정(copyHit): ko.ts 에서 그 문구를 값으로 가진 키를 찾고 화면이 그 키를 실제 참조하는지까지 본다
 *   (중앙화 후 "카탈로그 아무데나 매칭" false-OK 방지). 카탈로그에 없으면 인라인 문구로 폴더 직접 grep.
 * 판정: 각 항목을 code 폴더에서 grep → match(file:line) / MISS. MISS = 기획/디자인 요구가 코드에 없음(결정적).
 * 실행: fe/ 루트에서  `node .claude/skills/unit-audit/spec-check.mjs [screenCode]`  (인자 없으면 전체)
 */
import fs from 'fs'
import path from 'path'
import { parse } from 'yaml'

const ROOT = process.cwd()
const SPEC_DIR = path.join(ROOT, 'registry/spec')
const SRC = path.join(ROOT, 'webAdmin/src')
const arg = process.argv[2] || null
if (!fs.existsSync(SPEC_DIR)) { console.log('registry/spec 없음 — 구조화 기획 스펙 아직 없음(기획자 입력 대기)'); process.exit(0) }

const codeFiles = fs.readdirSync(SRC, { recursive: true })
  .map((f) => f.split(path.sep).join('/')).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.(test|spec)\./.test(f))
const grep = (files, needle) => {
  for (const f of files) {
    const t = fs.readFileSync(path.join(SRC, f), 'utf8')
    const i = t.indexOf(needle)
    if (i >= 0) return `${f}:${t.slice(0, i).split('\n').length}`
  }
  return null
}
// field = 폴더 한정(식별자라 흔함) · copy = copyHit(카탈로그-aware, 아래) · rule = 전체 src(shared/lib/validation 공유 스키마)
const grepFolder = (folder, needle) => grep(codeFiles.filter((x) => x.includes(folder)), needle)
const grepAll = (needle) => grep(codeFiles, needle)
// copy(디자인 SoT 문구) 카탈로그-aware 대조: ko.ts 에서 이 문구를 값으로 가진 키를 찾고,
// 화면 코드가 그 키를 참조하는지까지 본다(중앙화 후 "아무 매칭" false-OK 방지). 카탈로그에 없으면 인라인으로 폴더 직접 grep.
const KO_TS = 'shared/messages/ko.ts'
const koTs = fs.existsSync(path.join(SRC, KO_TS)) ? fs.readFileSync(path.join(SRC, KO_TS), 'utf8') : ''
const copyHit = (folder, text) => {
  // ko.ts 에서 이 문구를 값으로 가진 키(들) 추출 — '예'/`동적(${x})` 모두 매칭
  const segs = [...koTs.matchAll(/(\w+):\s*(?:\([^)]*\)\s*=>\s*`?)?['"`]([^'"`]*)['"`]/g)]
    .filter((m) => m[2].includes(text)).map((m) => m[1])
  if (!segs.length) return grepFolder(folder, text) // 카탈로그에 없음 → 인라인 copy 로 폴더 직접 grep
  for (const seg of segs) { const h = grepFolder(folder, seg); if (h) return `ko.ts(${seg}) ← 화면 ${h}` }
  return null // 카탈로그엔 있으나 화면이 그 키를 안 씀 = 드리프트(다른 키 사용)
}

// ── --catalog: ko.ts 카탈로그 위생 (디자인 fetch 0, 결정적) ──
// 디자인 SoT 문구는 카탈로그에 모여 있으니, 카탈로그 자체의 드리프트 신호를 화면 단위 스펙 없이 전수 검출:
//   ① 죽은 키(정의됐으나 미참조=키 드리프트)  ② 교차도메인 정확중복(common 승격 후보)
//   ③ 근접중복(편집거리≤2 — "거의 같은 문구가 한 글자 다름" = 문구 드리프트, 예: password.changed vs account.passwordReset 의 '이')
const parseCatalog = () => {
  const lines = koTs.split('\n')
  const stack = []      // {indent, key} 네임스페이스
  const leaves = []     // {path, line, norm}
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/^\s*(\/\/|\/\*|\*)/.test(line)) continue                  // 주석 줄
    const ns = line.match(/^(\s*)(\w+):\s*\{\s*$/)                 // 네임스페이스 오픈
    if (ns) {
      const indent = ns[1].length
      while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop()
      stack.push({ indent, key: ns[2] })
      continue
    }
    const lf = line.match(/^(\s*)(\w+):\s*(\S.*)?$/)               // 리프 키(값 같은 줄 또는 다음 줄)
    if (!lf) continue
    const indent = lf[1].length
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop()
    const keyPath = [...stack.map((s) => s.key), lf[2]].join('.')
    let block = lf[3] || ''                                        // 값 블록 = 이 줄~다음 키/닫는괄호 전까지
    for (let j = i + 1; j < lines.length; j++) {
      if (/^\s*\w+:/.test(lines[j]) || /^\s*\}/.test(lines[j])) break
      block += '\n' + lines[j]
    }
    const strs = [...block.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3])
    // norm: 보간(${}) 제거 + 리터럴 이스케이프(\n \t \r) 제거 + 공백 제거 → 문구 본문만 비교
    const norm = strs.join(' ').replace(/\$\{[^}]*\}/g, '').replace(/\\[ntr]/g, '').replace(/\s+/g, '')
    leaves.push({ path: keyPath, line: i + 1, norm })
  }
  return leaves
}
const lev = (a, b) => {
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, (_, i) => Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return dp[m][n]
}
if (arg === '--catalog') {
  const leaves = parseCatalog()
  console.log(`# 카탈로그 위생 (ko.ts ${leaves.length} 키) — 디자인 fetch 0, 결정적\n`)
  const otherFiles = codeFiles.filter((f) => f !== KO_TS)
  const dead = leaves.filter((lf) => !grep(otherFiles, `MSG.${lf.path}`))
  console.log(`## 죽은 키 (정의됐으나 미참조 — 키 드리프트/삭제 후보): ${dead.length}`)
  dead.forEach((d) => console.log(`  - MSG.${d.path}  (ko.ts:${d.line})`))
  const byNorm = new Map()
  leaves.filter((l) => l.norm.length >= 4).forEach((l) => {
    const dom = l.path.split('.')[0]
    if (!byNorm.has(l.norm)) byNorm.set(l.norm, [])
    byNorm.get(l.norm).push({ ...l, dom })
  })
  const exactDups = [...byNorm.values()].filter((g) => new Set(g.map((x) => x.dom)).size > 1)
  console.log(`\n## 교차 도메인 정확 중복 (common 승격 후보): ${exactDups.length}`)
  exactDups.forEach((g) => console.log(`  - "${g[0].norm.slice(0, 20)}…": ${g.map((x) => `MSG.${x.path}`).join(' = ')}`))
  // 근접중복 = 편집거리≤2 + 길이≥14 + 교차도메인. 같은 도메인 내 변이(등록/수정·단수/복수)는 의도된 것이라 제외;
  // 교차도메인 근접중복은 "한 도메인이 기존 메시지를 모르고 자기 네임스페이스에 재추가" = 진짜 드리프트 신호.
  const longs = leaves.filter((l) => l.norm.length >= 14)
  const dom = (l) => l.path.split('.')[0]
  const near = []
  for (let i = 0; i < longs.length; i++)
    for (let j = i + 1; j < longs.length; j++) {
      if (longs[i].norm === longs[j].norm || dom(longs[i]) === dom(longs[j])) continue
      const d = lev(longs[i].norm, longs[j].norm)
      if (d <= 2) near.push({ a: longs[i], b: longs[j], d })
    }
  near.sort((x, y) => x.d - y.d)
  console.log(`\n## 근접 중복 (교차도메인·편집거리≤2·길이≥14 = 문구 드리프트 후보, 사람 확인): ${near.length}`)
  near.forEach((n) => console.log(`  - d=${n.d}  MSG.${n.a.path} ↔ MSG.${n.b.path}\n      "${n.a.norm.slice(0, 36)}" vs "${n.b.norm.slice(0, 36)}"`))
  // 4) 카탈로그 우회 — success/info Alert 에 한글 리터럴(=MSG.* 미경유). 디자인 대조 불가 = 문구 누락/드리프트 위험.
  //    success/info 는 항상 FE 저작이라 리터럴=확정 우회. (error 는 서버 message passthrough 가능해 제외)
  const bypass = []
  const stripBlock = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')) // 블록주석(JSDoc 예시) 제거, 줄번호 보존
  for (const f of otherFiles) {
    const t = stripBlock(fs.readFileSync(path.join(SRC, f), 'utf8'))
    for (const m of t.matchAll(/alert\.(success|info)\(\s*(['"`])([^'"`]*[가-힣][^'"`]*)\2/g)) {
      bypass.push({ f, line: t.slice(0, m.index).split('\n').length, kind: m[1], text: m[3] })
    }
  }
  console.log(`\n## 카탈로그 우회 (success/info Alert 한글 리터럴 = MSG.* 미경유, 디자인 대조 불가): ${bypass.length}`)
  bypass.forEach((b) => console.log(`  - ${b.f}:${b.line}  alert.${b.kind}("${b.text.slice(0, 30)}")`))
  process.exit(0)
}

const specFiles = fs.readdirSync(SPEC_DIR).filter((f) => /\.ya?ml$/.test(f) && (!arg || f.startsWith(arg)))
if (!specFiles.length) { console.log(arg ? `스펙 없음: ${arg}` : 'registry/spec 비어있음'); process.exit(0) }

let totalMiss = 0
for (const sf of specFiles) {
  const spec = parse(fs.readFileSync(path.join(SPEC_DIR, sf), 'utf8'))
  const folder = spec.code
  console.log(`\n# ${spec.screenCode} (${spec.unit}) — code ${folder}`)
  const check = (label, items, getNeedle, getDesc, grepFn) => {
    for (const it of items || []) {
      const hit = grepFn(getNeedle(it))
      if (!hit) totalMiss++
      console.log(`  ${hit ? 'OK  ' : 'MISS'} [${label}] ${getDesc(it)}${hit ? `  → ${hit}` : ''}`)
    }
  }
  check('field', spec.fields, (x) => x, (x) => x, (n) => grepFolder(folder, n))
  check('copy', spec.copy, (x) => x, (x) => `"${x}"`, (n) => copyHit(folder, n))
  check('rule', spec.rules, (x) => x.grep, (x) => `${x.desc} (grep:"${x.grep}")`, grepAll)
}
console.log(`\n총 MISS: ${totalMiss} (= 기획 요구가 코드에 없음 — 결정적). 0 이면 spec-conformance 통과.`)
