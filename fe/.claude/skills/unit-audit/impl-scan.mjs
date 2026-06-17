#!/usr/bin/env node
/**
 * unit-audit 결정적 검출기 (= openapi-sync 의 tsc 역할)
 * ---------------------------------------------------------------------------
 * registry/unit-registry.yaml 의 각 화면/팝업(surface) 에 대해 **코드 직접 존재·배선**을
 * 0 LLM 토큰으로 판정한다. AI 는 이 결과 위에서만(=AI큐) 해석한다.
 *
 * 판정:
 *   구현됨   = code 파일 실존 + (api[] 모듈 전부 import) + 인터랙션-API 배선 OK + stub 마커 없음
 *   AI큐     = 휴리스틱 의심 (api 미import · 인터랙션 있는데 API 미연동(목업) · TODO/목업 마커) → AI 가 그 파일만 read
 *   부재     = code 파일 없음 (유일한 결정적 "미구현")
 *
 * 원칙: **부재(파일 없음)만 결정적 "미구현"으로 단정**. 나머지 의심은 전부 AI큐(확인 필요)로
 *       내려 AI 가 증거(file:line)로 확정 — 휴리스틱 단독 "미구현" 선언 금지(과대보고 방지).
 *
 * 실행: fe/ 루트에서  `node .claude/skills/unit-audit/impl-scan.mjs [유닛키]`
 *       인자 없으면 전체. `--changed` 면 git diff(HEAD) 로 바뀐 파일이 닿는 surface 만.
 */
import fs from 'fs'
import path from 'path'
import { execSync } from 'child_process'

const ROOT = process.cwd()
const APP_MODE = process.argv.includes('--app') // appUser(앱) 모드 — registry·src·라우트 소스 전환
const REG = path.join(ROOT, APP_MODE ? 'registry/app-unit-registry.yaml' : 'registry/unit-registry.yaml')
const SRC = path.join(ROOT, APP_MODE ? 'appUser/src' : 'webAdmin/src')
const arg = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null
const onlyChanged = process.argv.includes('--changed')
if (!fs.existsSync(REG)) { console.error('registry 없음:', REG); process.exit(1) }

const allFiles = fs.readdirSync(SRC, { recursive: true }).map((f) => f.split(path.sep).join('/'))
const codeFiles = allFiles.filter((f) => /\.(ts|tsx)$/.test(f) && !/\.(test|spec)\./.test(f))
const readSrc = (rel) => { try { return fs.readFileSync(path.join(SRC, rel), 'utf8') } catch { return '' } }
// 라우트 등록 검증 소스: web=routeTree.gen.ts(TanStack), app=appUser/app/ 파일트리(Expo Router 파일기반)
const routeTreeText = APP_MODE ? '' : readSrc('routeTree.gen.ts')
const appRoutePaths = APP_MODE
  ? fs.readdirSync(path.join(ROOT, 'appUser/app'), { recursive: true }).map((f) => f.split(path.sep).join('/'))
  : []
// L1: E2E 커버리지 (web 전용 — appUser 는 Playwright e2e 없음 → app 모드는 verifiable 미산출)
const e2eDir = path.join(ROOT, 'webAdmin/e2e')
const e2eFiles = !APP_MODE && fs.existsSync(e2eDir) ? fs.readdirSync(e2eDir, { recursive: true }).map((f) => f.split(path.sep).join('/')) : []
const e2eHas = (spec) => !!spec && spec.endsWith('.spec.ts') && e2eFiles.some((f) => f.endsWith(spec))
// L1(opt): Playwright JSON 리포트(--e2e-results <path>) 가 있으면 통과 스펙까지 = "동작 검증됨"
const e2eResArg = process.argv.find((a) => a.startsWith('--e2e-results='))
let passedSpecs = null
if (e2eResArg) {
  try {
    const rep = JSON.parse(fs.readFileSync(e2eResArg.split('=')[1], 'utf8'))
    passedSpecs = new Set()
    const walk = (s) => { (s.suites || []).forEach(walk); (s.specs || []).forEach((sp) => { if (sp.ok) passedSpecs.add((s.file || sp.file || '').split('/').pop()) }) }
    ;(rep.suites || []).forEach(walk)
  } catch { passedSpecs = null }
}
const routeRegistered = (route) => {
  if (!route) return true
  if (APP_MODE) {
    // Expo Router: (app)/events · (auth)/login · (app)/myinfo/profile 등만 추출(설명문구 무시)
    const cands = (route.match(/\((?:app|auth)\)\/[\w/-]*/g) || []).map((p) => p.replace(/\/$/, ''))
    if (!cands.length) return true // 라우트 없는 유닛(딥링크·온보딩 등)
    return cands.some((p) => appRoutePaths.some((f) => f.includes(p)))
  }
  if (!route.startsWith('/')) return true // route 없는 유닛(모달·헤더)
  const cands = route.split(/[·,]/).map((p) => p.trim().match(/^\/[\w/-]*/)?.[0]).filter(Boolean)
    .map((p) => (p.length > 1 ? p.replace(/\/$/, '') : p))
  if (!cands.length) return true
  return cands.some((p) => routeTreeText.includes(`'${p}'`) || routeTreeText.includes(`'${p}/`) || (p === '/' && routeTreeText.includes("fullPath: '/'")))
}

let changedSet = null
if (onlyChanged) {
  try {
    const out = execSync('git diff --name-only HEAD -- webAdmin/src', { cwd: ROOT }).toString()
    changedSet = new Set(out.split('\n').filter(Boolean).map((f) => f.replace(/^webAdmin\/src\//, '')))
  } catch { changedSet = new Set() }
}

// ── registry 파싱 (좌표만) ───────────────────────────────────────────────
const lines = fs.readFileSync(REG, 'utf8').split('\n')
let domain = '', unit = '', unitApi = [], unitRoute = '', unitE2e = ''
const surfaces = []
const cleanCode = (s) => s.replace(/"/g, '').replace(/\s*#.*$/, '').trim()
for (const line of lines) {
  if (/^\S/.test(line)) { const m = line.match(/^([^:#\s][^:]*):\s*$/); if (m && m[1] !== 'meta') domain = m[1].trim() }
  const um = line.match(/^  (\S[^:]*?):\s*(?:#.*)?$/) // 콜론 뒤 주석 허용
  if (um) { unit = um[1].replace(/\(.*$/, '').trim(); unitApi = []; unitRoute = ''; unitE2e = '' }
  const rm = line.match(/^    route:\s*(\S.*)$/); if (rm) unitRoute = rm[1].trim()
  // e2e 는 registry 에서 code 다음 줄 → 이미 push 된 유닛 surface 에 backfill
  const em = line.match(/^    e2e:\s*(\S.*)$/)
  if (em) { unitE2e = em[1].replace(/#.*/, '').trim(); const u = [...surfaces].reverse().find((s) => s.kind === 'unit' && s.unit === unit); if (u) u.e2e = unitE2e }
  // api 도 code 다음 줄 → 직전 유닛 surface 에 backfill (route 만 code 앞이라 OK)
  const am = line.match(/^    api:\s*\[([^\]]*)\]/)
  if (am) { unitApi = am[1].split(',').map((s) => s.replace(/#.*/, '').trim()).filter(Boolean); const u = [...surfaces].reverse().find((s) => s.kind === 'unit' && s.unit === unit); if (u) u.api = unitApi }
  const uc = line.match(/^    code:\s*(\S.*)$/)
  if (uc) surfaces.push({ domain, unit, kind: 'unit', name: unit, code: cleanCode(uc[1]), api: unitApi, route: unitRoute, e2e: unitE2e })
  const vm = line.match(/-\s*\{\s*name:\s*([^,]+),.*?\bcode:\s*("([^"]+)"|[^,}]+)/)
  if (vm) surfaces.push({ domain, unit, kind: 'view', name: vm[1].trim(), code: cleanCode(vm[3] || vm[2]), api: [] })
}

// ── 매칭·휴리스틱 ──────────────────────────────────────────────────────────
const STUB_RE = /목업|mockup|하드코딩|placeholder 데이터/i // 목업 전용 마커만(일반 TODO/FIXME 주석 제외 — 과탐 방지)
const INTERACTIVE_RE = /onConfirm|onSubmit|handleSubmit|handleConfirm|참가할게요|불참할게요|참석 여부|신청할게요/
const HAS_DATA_RE = /@repo\/api\/|useMutation|useQuery|mutate(?:Async)?\(/ // API 직접/간접 호출 = 배선됨(자동 반박)
// code 는 " · " 다중경로(예: features/auth/find · features/account) + {A,B} 브레이스 둘 다 분해
const expand = (code) => code.split(/\s*·\s*/).flatMap((c) => { const m = c.match(/^(.*)\{([^}]+)\}(.*)$/); return m ? m[2].split(',').map((s) => `${m[1]}${s.trim()}${m[3]}`) : [c] })
const matchByCode = (code) => {
  if (code.startsWith('routes/') || code.includes('*')) {
    const base = code.replace(/\/?\*.*$/, '')
    return codeFiles.filter((f) => f.includes(base))
  }
  const bn = code.split('/').pop()
  const byPath = codeFiles.filter((f) => f.includes(code))
  return byPath.length ? byPath : codeFiles.filter((f) => f.endsWith(`/${bn}.tsx`) || f.endsWith(`/${bn}.ts`))
}
// 유닛 route(/sms/* 등) 에 해당하는 라우트 파일도 스캔 대상에 포함 (목업 랜딩 탐지)
const routeFiles = (route) => {
  if (!route || !route.startsWith('/')) return []
  const seg = route.split(/[ (]/)[0].replace(/^\//, '').replace(/\/\*.*$/, '').split('/').filter(Boolean)[0]
  if (!seg) return []
  return codeFiles.filter((f) => f.startsWith('routes/') && f.includes(`/${seg}`))
}
// 휴리스틱(api/interactive/stub)은 컴포넌트 파일만이 아니라 **그 폴더 전체**를 본다
// (API 호출은 보통 같은 sub-feature 폴더의 use*.ts 훅에 있음). 마지막 세그가 Component(대문자)면 폴더로 승격.
const folderScope = (code) => {
  const last = code.split('/').pop()
  let folder = /^[A-Z]/.test(last) && code.includes('/') ? code.slice(0, code.lastIndexOf('/')) : code
  return folder.replace(/\/ui(\/popup)?$/, '') // ui/popup 은 sub-feature 폴더까지 올려 훅(use*.ts) 포함
}
const folderFiles = (code) => {
  const folder = folderScope(code).replace(/\/?\*.*$/, '')
  if (!folder) return []
  return codeFiles.filter((f) => f.includes(`${folder}/`) || f.endsWith(folder))
}

// ── 네비게이션 플로우 (--flow): 클릭/이벤트 → 이동 페이지 결정적 추적 ──────────
if (process.argv.includes('--flow')) {
  const NAV_RE = [
    /\bto:\s*['"]([^'"]+)['"]/g,                      // navigate({ to: '...' })
    /redirect\(\s*\{?\s*(?:to:\s*)?['"]([^'"]+)['"]/g, // redirect('...') / redirect({ to: '...' })
    /<Link[^>]*?\bto=['"]([^'"]+)['"]/g,              // <Link to="...">
  ]
  console.log('# 네비게이션 플로우 (navigate/redirect/Link 타깃 — 결정적)\n# ✓=routeTree 등록 · ✗=미등록(깨진 네비) · ·=동적/외부')
  const units = (arg ? surfaces.filter((s) => s.unit === arg || s.domain === arg) : surfaces).filter((s) => s.kind === 'unit')
  let broken = 0
  for (const s of units) {
    const text = folderFiles(s.code).map(readSrc).join('\n')
    const targets = new Set()
    for (const re of NAV_RE) for (const m of text.matchAll(re)) if (!/^https?:|^\$\{/.test(m[1])) targets.add(m[1])
    if (!targets.size) continue
    console.log(`\n## ${s.domain}/${s.unit}`)
    for (const t of [...targets].sort()) {
      const mark = t.startsWith('/') ? (routeRegistered(t) ? '✓' : (broken++, '✗ 미등록')) : '·'
      console.log(`   → ${t}  ${mark}`)
    }
  }
  console.log(`\n깨진 네비(✗) ${broken}건. ※도메인루트(행사선택=features/event 전체)·공유폴더는 타깃이 넓게 잡힘.`)
  process.exit(0)
}

// ── registry 헬스 (--health): 구조·커버리지·TODO 전수 ───────────────────────
if (process.argv.includes('--health')) {
  const regText = fs.readFileSync(REG, 'utf8')
  console.log('# registry 헬스 (코드베이스 대조)\n')
  // 1) 코드 존재 (부재 = 구조 오류)
  const absent = surfaces.filter((s) => !expand(s.code).flatMap(matchByCode).length)
  console.log(`## 1. code 경로 실존: ${surfaces.length - absent.length}/${surfaces.length}` + (absent.length ? ' — 부재:' : ' ✅'))
  absent.forEach((s) => console.log(`   - ${s.domain}/${s.unit}/${s.name}: \`${s.code}\``))
  // 2) TODO census (필드별) — TODO(액션 가능: 부착·작성·외부입력 대기) vs none(확정 부재: 채울 것 없음, 백로그 아님)
  console.log('\n## 2. TODO census (필드별) — TODO=액션가능 · none=확정부재(백로그 아님)')
  for (const f of ['route', 'code', 'docs', 'e2e', 'screenCode', 'planning', 'design']) {
    const todo = (regText.match(new RegExp(`${f}:\\s*TODO`, 'g')) || []).length
    const none = (regText.match(new RegExp(`${f}:\\s*none`, 'g')) || []).length
    if (todo || none) console.log(`   - ${f}: TODO ${todo}` + (none ? ` · none ${none}` : ''))
  }
  // 3) api[] ↔ 실제 @repo/api import 차이
  console.log('\n## 3. api[] ↔ 실제 import 차이 (유닛) — ※도메인루트(SelectEvent)·공유폴더(group·mypage)는 폴더가 넓어 노이즈')
  let apiClean = true
  for (const s of surfaces.filter((x) => x.kind === 'unit' && x.api.length)) {
    const text = folderFiles(s.code).map(readSrc).join('\n')
    const actual = [...new Set([...text.matchAll(/@repo\/api\/([\w-]+)/g)].map((m) => m[1]))]
    const regMiss = actual.filter((m) => !s.api.includes(m))
    const notImp = s.api.filter((m) => m !== 'common-code' && !actual.includes(m))
    if (regMiss.length || notImp.length) { apiClean = false; console.log(`   - ${s.domain}/${s.unit}: registry누락[${regMiss.join(',') || '-'}] · 미import[${notImp.join(',') || '-'}]`) }
  }
  if (apiClean) console.log('   ✅ 일치')
  // 4) reverse coverage: features 하위 sub-feature 중 registry 미매핑
  console.log('\n## 4. registry 미커버 후보 (features 하위 .tsx 보유 = 화면 — 누락 유닛 의심)')
  const subdirs = new Set() // .tsx(화면/컴포넌트) 있는 sub-feature 만 (훅전용 폴더 제외)
  for (const f of codeFiles) { if (!f.endsWith('.tsx')) continue; const m = f.match(/^features\/([^/]+)\/([^/]+)\//); if (m && !/^_/.test(m[2]) && !['ui', 'lib', 'model'].includes(m[2])) subdirs.add(`${m[1]}/${m[2]}`) }
  const seg = new Set(surfaces.flatMap((s) => s.code.split('/')))
  const orphan = [...subdirs].filter((sd) => !seg.has(sd.split('/')[1]))
  console.log(orphan.length ? orphan.map((o) => `   - features/${o}`).join('\n') : '   ✅ 미커버 없음')
  // 5) 스키마 유효성: 유닛 필수필드
  console.log('\n## 5. 스키마: 유닛 필수필드(route/code/api/figma) 누락')
  const unitNames = [...new Set(surfaces.filter((s) => s.kind === 'unit').map((s) => `${s.domain}/${s.unit}`))]
  console.log(`   유닛 ${unitNames.length}개 파싱됨 (YAML parse OK 전제)`)
  process.exit(0)
}

// ── 판정 ──────────────────────────────────────────────────────────────────
const impl = [], aiq = [], missing = []
const wanted = arg ? surfaces.filter((s) => s.unit === arg || s.domain === arg) : surfaces
if (arg && !wanted.length) {
  console.log(`유닛키 "${arg}" 없음. 사용 가능: ${[...new Set(surfaces.map((s) => s.unit))].filter(Boolean).join(', ')}`)
  process.exit(1)
}
for (const s of wanted) {
  const codeM = expand(s.code).flatMap(matchByCode)
  const uniq = [...new Set(codeM)]
  if (!uniq.length) { missing.push(s); continue }
  if (changedSet && !uniq.some((f) => changedSet.has(f))) continue
  const scanFiles = [...new Set([...folderFiles(s.code), ...(s.kind === 'unit' ? routeFiles(s.route) : [])])]
  const text = scanFiles.map(readSrc).join('\n')
  const reasons = []
  if (s.kind === 'unit' && s.api.length) {
    const miss = s.api.filter((m) => m !== 'common-code' && !text.includes(`@repo/api/${m}`))
    if (miss.length) reasons.push(`api 미import [${miss.join(', ')}]`)
  }
  if (s.kind === 'unit' && !routeRegistered(s.route)) reasons.push('route 미등록(routeTree 부재)')
  if (INTERACTIVE_RE.test(text) && !HAS_DATA_RE.test(text)) reasons.push('인터랙션 있으나 데이터호출 0(목업 의심)')
  if (STUB_RE.test(text)) reasons.push('stub 마커(TODO/목업)')
  if (reasons.length) aiq.push({ ...s, files: uniq, reasons })
  else impl.push({ ...s, files: uniq, e2eCovered: e2eHas(s.e2e), e2ePassed: passedSpecs ? passedSpecs.has(s.e2e) : null })
}

// ── 출력 (압축) ────────────────────────────────────────────────────────────
const tag = arg ? `(${arg})` : changedSet ? '(--changed)' : '(전체)'
console.log(`# unit-audit 결정적 스캔 ${tag}`)
// L5: 증거 강도 티어 (proven=런타임증명 > verifiable=E2E스펙有 > static=코드만 > ai=추측 > missing=부재)
const proven = impl.filter((s) => s.e2ePassed)
const verifiable = impl.filter((s) => !s.e2ePassed && s.e2eCovered)
const staticOnly = impl.filter((s) => !s.e2eCovered)
console.log(`증거 티어 — proven(E2E통과) ${proven.length} · verifiable(E2E스펙有) ${verifiable.length} · static(코드만) ${staticOnly.length} · ai(확인필요) ${aiq.length} · missing(부재) ${missing.length}`)
if (!passedSpecs) console.log('(proven 등급은 --e2e-results=<playwright.json> 줄 때만. 지금은 E2E스펙 존재만 = verifiable)')
console.log('')
if (missing.length) {
  console.log('## 부재 (결정적 미구현 — 파일 없음)')
  for (const s of missing) console.log(`- ${s.domain}/${s.unit}/${s.name} — code \`${s.code}\` 파일 없음`)
  console.log('')
}
if (aiq.length) {
  console.log('## AI큐 (결정적 반박 통과 — @repo/api·useMutation/Query·route 자동검증 후 잔존. 이 surface 파일만 AI 가 read → 증거로 확정)')
  for (const s of aiq) console.log(`- ${s.domain}/${s.unit}/${s.name} — ${s.reasons.join(' · ')}  [${s.files.join(', ')}]`)
  console.log('')
}
console.log('## 구현됨 (AI 토큰 0 — 코드 실존+배선 확인. ✅=E2E스펙有(verifiable))')
const byDomain = {}
for (const s of impl) (byDomain[s.domain] ||= []).push((s.e2ePassed ? '✅✅' : s.e2eCovered ? '✅' : '') + (s.name || s.unit))
for (const [d, names] of Object.entries(byDomain)) console.log(`- ${d}: ${names.length}개 — ${names.join(', ')}`)

// L6: 캘리브레이션 — 사용자 확인 라벨셋과 대조해 정밀도 측정 (--calibrate)
if (process.argv.includes('--calibrate')) {
  const calPath = path.join(ROOT, '.claude/skills/unit-audit/calibration.json')
  if (!fs.existsSync(calPath)) { console.log('\n[calibrate] calibration.json 없음'); process.exit(0) }
  const cal = JSON.parse(fs.readFileSync(calPath, 'utf8'))
  const verdictOf = (key) => {
    if (impl.some((s) => `${s.unit}/${s.name}` === key || s.unit === key || s.name === key)) return 'implemented'
    if (aiq.some((s) => `${s.unit}/${s.name}` === key || s.unit === key || s.name === key)) return 'suspect'
    if (missing.some((s) => `${s.unit}/${s.name}` === key || s.unit === key || s.name === key)) return 'missing'
    return 'unknown'
  }
  // expected: implemented → scanner 'implemented'/'verifiable' OK · mock/partial → 'suspect' 기대 · missing → 'missing'
  const ok = (exp, got) => (exp === 'implemented' && got === 'implemented') || ((exp === 'mock' || exp === 'partial') && got === 'suspect') || (exp === 'missing' && got === 'missing')
  let pass = 0
  console.log('\n## 캘리브레이션 (사용자 확인 라벨 대조)')
  for (const c of cal.labels) {
    const got = verdictOf(c.key)
    const good = ok(c.expected, got)
    if (good) pass++
    console.log(`- ${good ? 'OK ' : 'MISS'} ${c.key} — 기대 ${c.expected} / 스캐너 ${got}${c.note ? ` (${c.note})` : ''}`)
  }
  console.log(`정밀도: ${pass}/${cal.labels.length}`)
}
