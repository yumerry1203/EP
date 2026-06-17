/**
 * design-token 스캐너 검출 규칙 — 순수 함수 (테스트 대상)
 * 정본: .claude/knowledge/design-qa.md
 *
 * Tier-1: className arbitrary (`rounded-[..]`·`bg-[#..]`·`text-[..]`·spacing)
 * Tier-2: inline/StyleSheet 하드코딩 값(color/radius/fontSize) + 색상 역인덱스 제안
 * NativeWind 흡수: dynamic className · FlatList · expo-haptics · @gorhom/bottom-sheet 직접 사용
 */
import { readFileSync } from 'node:fs'

/** radius 토큰 (CLAUDE.md §디자인 토큰): none0·sm4·md8·lg12·xl16·card20·2xl24·3xl32·full */
export const RADIUS_PX_TO_TOKEN = {
  0: 'rounded-none',
  4: 'rounded-sm',
  8: 'rounded-md',
  12: 'rounded-lg',
  16: 'rounded-xl',
  20: 'rounded-card',
  24: 'rounded-2xl',
  32: 'rounded-3xl',
  9999: 'rounded-full',
}

const suggestRadius = (m) => {
  const px = Number.parseInt(String(m[1]).replace(/[^0-9]/g, ''), 10)
  if (Number.isNaN(px)) return null
  return RADIUS_PX_TO_TOKEN[px] ?? null
}

/**
 * colors.ts → hex(소문자) → 토큰 경로(`colors.primary` 등) 역인덱스.
 * 모듈 로드 1회, cwd 무관(import.meta.url 기준). 중괄호 depth 로 nested 그룹 추적.
 */
export function buildColorIndex() {
  const map = {}
  try {
    const url = new URL('../packages/design-token/src/tokens/colors.ts', import.meta.url)
    const stack = ['']
    for (const line of readFileSync(url, 'utf8').split('\n')) {
      const open = line.match(/^\s*(?:export\s+)?(?:const\s+)?([A-Za-z]\w*)\s*[:=]\s*\{/)
      const kv = line.match(/^\s*'?([\w-]+)'?:\s*'(#[0-9a-fA-F]{3,8})'/)
      if (open) {
        let g = open[1]
        if (g === 'colors') g = ''
        else if (g === 'grayScale') g = 'gray'
        stack.push(g)
      } else if (kv) {
        const group = stack[stack.length - 1]
        const hex = kv[2].toLowerCase()
        const name = group ? `${group}${kv[1] === 'DEFAULT' ? '' : `-${kv[1]}`}` : kv[1]
        if (!map[hex]) map[hex] = `colors.${name.replace(/-/g, '.')}`
      }
      const closes = (line.match(/\}/g) || []).length
      for (let i = 0; i < closes && stack.length > 1; i++) stack.pop()
    }
  } catch {
    /* colors.ts 없으면 제안 없이 검출만 */
  }
  return map
}
const COLOR_INDEX = buildColorIndex()
const suggestColor = (m) => COLOR_INDEX[m[1].toLowerCase()] ?? null

/** 규칙: name·severity·정규식(/g)·suggest(매치→토큰문자열|null) */
const RULES = [
  // ── Tier-1: className arbitrary ──
  { name: 'radius', severity: 'high', re: /\brounded-\[([^\]]+)\]/g, suggest: suggestRadius },
  {
    name: 'color',
    severity: 'high',
    re: /\b(?:text|bg|border|fill|stroke|ring|from|to|via)-\[(#[0-9a-fA-F]{3,8}|rgba?\([^)\]]*\))\]/g,
    suggest: () => null,
  },
  {
    name: 'typography',
    severity: 'high',
    re: /\btext-\[(?!#|rgb)([^\]]+)\]/g,
    suggest: () => null,
  },
  {
    name: 'spacing',
    severity: 'warn',
    re: /\b(?:p|m|px|py|pt|pb|pl|pr|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y|space-x|space-y)-\[([^\]]+)\]/g,
    suggest: () => null,
  },
  // ── Tier-2: inline / StyleSheet 하드코딩 값 ──
  {
    name: 'inline-color',
    severity: 'high',
    re: /\b(?:color|backgroundColor|borderColor|borderTopColor|borderBottomColor|tintColor|shadowColor)\s*:\s*['"](#[0-9a-fA-F]{3,8})['"]/g,
    suggest: suggestColor, // 역인덱스에 있으면 `colors.xxx` 제안
  },
  {
    name: 'inline-radius',
    severity: 'warn',
    re: /\bborder(?:Top|Bottom)?(?:Left|Right)?Radius\s*:\s*(\d{1,3})\b/g,
    suggest: suggestRadius,
  },
  { name: 'inline-fontsize', severity: 'warn', re: /\bfontSize\s*:\s*(\d{1,3})\b/g, suggest: () => null },
  // ── NativeWind 흡수 (validate-nativewind 훅 규칙) ──
  { name: 'dynamic-classname', severity: 'warn', re: /className=\{\s*`/g, suggest: () => null },
  { name: 'flatlist', severity: 'high', re: /<FlatList[\s/>]/g, suggest: () => null }, // AppList 사용
  { name: 'haptics-import', severity: 'high', re: /from\s*['"]expo-haptics['"]/g, suggest: () => null }, // shared/lib/haptic
  {
    name: 'bottomsheet-import',
    severity: 'high',
    re: /from\s*['"]@gorhom\/bottom-sheet['"]/g,
    suggest: () => null, // AppBottomSheet/ScreenBottomSheet
  },
]

/** 인라인 무시: 같은 줄에 design-token-ignore 가 있으면 스킵 */
const isIgnoredLine = (line) => line.includes('design-token-ignore')

export function scanContent(content) {
  const lines = content.split(/\r?\n/)
  const findings = []
  lines.forEach((line, i) => {
    if (isIgnoredLine(line)) return
    for (const rule of RULES) {
      rule.re.lastIndex = 0
      let m
      while ((m = rule.re.exec(line)) !== null) {
        const suggested = rule.suggest ? rule.suggest(m) : null
        findings.push({
          rule: rule.name,
          severity: rule.severity,
          line: i + 1,
          col: m.index + 1,
          found: m[0],
          suggested,
          fixable: suggested != null,
        })
      }
    }
  })
  return findings
}

/** 파일경로(슬래시 정규화)에 file 부분문자열 포함 + (rule 미지정이거나 일치)면 무시 */
export function isAllowlisted(filePath, rule, allowlist) {
  const norm = filePath.replace(/\\/g, '/')
  return allowlist.some((e) => norm.includes(e.file) && (e.rule == null || e.rule === rule))
}
