import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { scanFiles } from './design-token-scan.mjs'
import {
  buildColorIndex,
  isAllowlisted,
  RADIUS_PX_TO_TOKEN,
  scanContent,
} from './design-token-scan.rules.mjs'

// ── radius ──────────────────────────────────────────────────────────────────
test('radius: rounded-[12px] 검출 + lg 제안', () => {
  const f = scanContent('<div className="rounded-[12px] p-4" />')
  const r = f.find((x) => x.rule === 'radius')
  assert.ok(r, 'radius 위반이 검출돼야 한다')
  assert.equal(r.found, 'rounded-[12px]')
  assert.equal(r.suggested, 'rounded-lg')
  assert.equal(r.fixable, true)
  assert.equal(r.line, 1)
})

test('radius: 토큰에 없는 px 는 제안 없음(fixable=false)', () => {
  const f = scanContent('className="rounded-[13px]"')
  const r = f.find((x) => x.rule === 'radius')
  assert.equal(r.suggested, null)
  assert.equal(r.fixable, false)
})

test('radius: 토큰 클래스(rounded-lg)는 미검출', () => {
  assert.equal(scanContent('className="rounded-lg"').length, 0)
})

test('RADIUS_PX_TO_TOKEN 정의 정확 (CLAUDE.md radius)', () => {
  assert.equal(RADIUS_PX_TO_TOKEN[20], 'rounded-card')
  assert.equal(RADIUS_PX_TO_TOKEN[32], 'rounded-3xl')
})

// ── color ───────────────────────────────────────────────────────────────────
test('color: bg-[#11C5A7] 검출 (high)', () => {
  const f = scanContent('className="bg-[#11C5A7] text-white"')
  const r = f.find((x) => x.rule === 'color')
  assert.ok(r)
  assert.equal(r.found, 'bg-[#11C5A7]')
  assert.equal(r.severity, 'high')
})

test('color: text-[#fff] 는 color 로만 (typography 중복 아님)', () => {
  const f = scanContent('className="text-[#fff]"')
  assert.equal(f.filter((x) => x.rule === 'color').length, 1)
  assert.equal(f.filter((x) => x.rule === 'typography').length, 0)
})

test('color: rgb 함수도 검출', () => {
  const f = scanContent('className="border-[rgba(0,0,0,0.1)]"')
  assert.ok(f.find((x) => x.rule === 'color'))
})

test('color: 토큰 클래스(bg-primary)는 미검출', () => {
  assert.equal(scanContent('className="bg-primary"').length, 0)
})

// ── typography / spacing ──────────────────────────────────────────────────────
test('typography: text-[15px] 검출(#아닌 값), high', () => {
  const f = scanContent('className="text-[15px]"')
  const r = f.find((x) => x.rule === 'typography')
  assert.ok(r)
  assert.equal(r.found, 'text-[15px]')
})

test('spacing: mt-[13px] 검출, severity=warn', () => {
  const f = scanContent('className="mt-[13px]"')
  const r = f.find((x) => x.rule === 'spacing')
  assert.ok(r)
  assert.equal(r.severity, 'warn')
})

test('spacing: 표준 스케일(mt-4)은 미검출', () => {
  assert.equal(scanContent('className="mt-4 gap-2"').length, 0)
})

// ── Tier-2: inline 스타일 하드코딩 ─────────────────────────────────────────────
test('inline-color: color:#11C5A7 검출 + colors.primary 제안', () => {
  const f = scanContent("const s = { color: '#11C5A7' }")
  const r = f.find((x) => x.rule === 'inline-color')
  assert.ok(r)
  assert.ok(r.found.includes('#11C5A7'))
  assert.equal(r.suggested, 'colors.primary')
  assert.equal(r.fixable, true)
})

test('inline-color: 토큰 아닌 hex 는 제안 없음', () => {
  const r = scanContent("const s = { backgroundColor: '#123456' }").find((x) => x.rule === 'inline-color')
  assert.ok(r)
  assert.equal(r.suggested, null)
})

test('inline-radius: borderRadius:12 → rounded-lg(warn)', () => {
  const r = scanContent('const s = { borderRadius: 12 }').find((x) => x.rule === 'inline-radius')
  assert.ok(r)
  assert.equal(r.severity, 'warn')
  assert.equal(r.suggested, 'rounded-lg')
})

test('inline-fontsize: fontSize:15 검출(warn)', () => {
  assert.ok(scanContent('const s = { fontSize: 15 }').find((x) => x.rule === 'inline-fontsize'))
})

test('buildColorIndex: #11C5A7 → colors.primary', () => {
  assert.equal(buildColorIndex()['#11c5a7'], 'colors.primary')
})

// ── NativeWind 흡수 ────────────────────────────────────────────────────────────
test('dynamic-classname: 템플릿 리터럴 className 검출', () => {
  assert.ok(scanContent('<View className={`mt-${x}`} />').find((x) => x.rule === 'dynamic-classname'))
})

test('dynamic-classname: cn() 패턴은 미검출', () => {
  const f = scanContent("<View className={cn('mt-1', big && 'mt-2')} />")
  assert.equal(f.filter((x) => x.rule === 'dynamic-classname').length, 0)
})

test('flatlist: <FlatList 사용 검출(high)', () => {
  assert.ok(scanContent('<FlatList data={items} />').find((x) => x.rule === 'flatlist'))
})

test('haptics-import: expo-haptics 직접 import 검출', () => {
  assert.ok(scanContent("import * as Haptics from 'expo-haptics'").find((x) => x.rule === 'haptics-import'))
})

test('bottomsheet-import: @gorhom/bottom-sheet 직접 import 검출', () => {
  assert.ok(
    scanContent("import BottomSheet from '@gorhom/bottom-sheet'").find((x) => x.rule === 'bottomsheet-import')
  )
})

test('allowlist: haptic 래퍼는 haptics-import 무시', () => {
  const allow = [{ file: 'shared/lib/haptic', rule: 'haptics-import' }]
  assert.equal(isAllowlisted('appUser/src/shared/lib/haptic.ts', 'haptics-import', allow), true)
})

// ── allowlist ─────────────────────────────────────────────────────────────────
test('allowlist: 파일+규칙 매칭 시 무시', () => {
  const allow = [{ file: 'shared/config/theme', rule: 'color' }]
  assert.equal(isAllowlisted('appUser/src/shared/config/theme.ts', 'color', allow), true)
  assert.equal(isAllowlisted('appUser/src/features/x.tsx', 'color', allow), false)
})

test('allowlist: rule 생략 시 해당 파일 전체 무시', () => {
  const allow = [{ file: 'legacy/Chart' }]
  assert.equal(isAllowlisted('webAdmin/src/legacy/Chart.tsx', 'radius', allow), true)
})

test('인라인 design-token-ignore 줄은 스킵', () => {
  assert.equal(scanContent('className="rounded-[12px]" // design-token-ignore').length, 0)
})

// ── CLI scanFiles 스모크 (임시파일 — 커밋 fixture 불필요) ──────────────────────
test('scanFiles: 파일 읽기 → radius+color 2건, 깨끗한 줄 0건', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dts-'))
  const file = join(dir, 'sample.tsx')
  writeFileSync(
    file,
    'const A = () => <div className="rounded-[12px] bg-[#11C5A7]" />\n' +
      'const B = () => <div className="rounded-lg bg-primary" />\n'
  )
  try {
    const report = scanFiles([file])
    assert.equal(report.findings.length, 2)
    assert.deepEqual(
      report.findings.map((f) => f.rule).sort(),
      ['color', 'radius']
    )
    assert.equal(report.summary.high, 2)
    assert.ok(report.findings[0].file.endsWith('sample.tsx'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
