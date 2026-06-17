#!/usr/bin/env node
/**
 * PostToolUse hook: validate-nativewind
 *
 * Triggered after Edit / Write / MultiEdit on appUser .tsx files.
 * Checks for NativeWind convention violations that ESLint doesn't catch.
 *
 * Violations checked:
 *   1. Dynamic className with template literal interpolation
 *   2. Arbitrary border-radius (rounded-[...])
 *   3. Direct FlatList import from react-native (should use AppList)
 *   4. Direct expo-haptics import (should use shared/lib/haptic)
 *   5. Direct @gorhom/bottom-sheet import (should use AppBottomSheet)
 *
 * Exit 0  = pass (silent)
 * Exit 2  = violations found → Claude must fix before proceeding
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

/** Read and parse stdin JSON payload. */
const readPayload = () => {
  try {
    const raw = readFileSync(0, 'utf8');
    if (!raw.trim()) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Check if the file is an appUser .tsx file */
const isAppUserTsx = (filePath) => {
  const normalized = filePath.replace(/\\/g, '/');
  const ext = path.extname(filePath).toLowerCase();
  if (ext !== '.tsx') return false;
  const rel = path.relative(process.cwd(), filePath).replace(/\\/g, '/');
  return rel.startsWith('appUser/') || /(^|\/)appUser\//.test(normalized);
}

/**
 * `no-direct-bottom-sheet` 규칙 예외 — 래퍼 구현 자체는 gorhom 을 직접 import 해야 함.
 * 외부 사용처는 여전히 AppBottomSheet/ScreenBottomSheet 경유.
 *
 * 앱 루트 `_layout.tsx` 는 `BottomSheetModalProvider`(라이브러리 Provider) 를 한 번
 * 직접 마운트해야 함 — 래퍼로 감쌀 대상이 아님 (CLAUDE.md ARCHITECTURE §2-A 명시).
 */
const BOTTOM_SHEET_WRAPPER_FILES = [
  'appUser/src/shared/components/app-bottom-sheet.tsx',
  'appUser/src/shared/components/screen-bottom-sheet.tsx',
  'appUser/app/_layout.tsx',
];

const isBottomSheetWrapper = (filePath) => {
  const rel = path.relative(process.cwd(), filePath).replace(/\\/g, '/');
  return BOTTOM_SHEET_WRAPPER_FILES.includes(rel);
}

/**
 * @typedef {{ line: number, text: string, rule: string, fix: string }} Violation
 */

/** Run all checks on file content, return violations */
const validate = (content, filePath) => {
  const lines = content.split('\n');
  /** @type {Violation[]} */
  const violations = [];
  const isWrapper = isBottomSheetWrapper(filePath);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const num = i + 1;

    // 1. Dynamic className with template literal: className={`...${...}...`}
    if (/className=\{`[^`]*\$\{/.test(line)) {
      violations.push({
        line: num,
        text: line.trim(),
        rule: 'no-dynamic-classname',
        fix: 'Use a map object or cn() instead of template literal interpolation in className',
      });
    }

    // 2. Arbitrary border-radius: rounded-[
    if (/rounded-\[/.test(line) && /className/.test(line)) {
      violations.push({
        line: num,
        text: line.trim(),
        rule: 'no-arbitrary-radius',
        fix: 'Use design token radius only: rounded-sm/md/lg/xl/2xl/3xl/full',
      });
    }

    // 3. Direct FlatList import from react-native
    if (/import\s+.*\bFlatList\b.*from\s+['"]react-native['"]/.test(line)) {
      violations.push({
        line: num,
        text: line.trim(),
        rule: 'no-direct-flatlist',
        fix: "Use AppList from '@/shared/components' instead of FlatList",
      });
    }

    // 4. Direct expo-haptics import
    if (/from\s+['"]expo-haptics['"]/.test(line)) {
      violations.push({
        line: num,
        text: line.trim(),
        rule: 'no-direct-haptics',
        fix: "Use haptic from '@/shared/lib/haptic' instead of expo-haptics directly",
      });
    }

    // 5. Direct @gorhom/bottom-sheet import (래퍼 구현 파일은 예외)
    if (!isWrapper && /from\s+['"]@gorhom\/bottom-sheet['"]/.test(line)) {
      violations.push({
        line: num,
        text: line.trim(),
        rule: 'no-direct-bottom-sheet',
        fix: "Use AppBottomSheet from '@/shared/components' instead",
      });
    }
  }

  return violations;
}

const main = () => {
  const payload = readPayload();
  if (!payload) process.exit(0);

  const filePath = payload?.tool_input?.file_path;
  if (!filePath || typeof filePath !== 'string') process.exit(0);

  if (!isAppUserTsx(filePath)) process.exit(0);

  // Skip test files and generated files
  if (/[\\/]__tests__[\\/]|\.test\.tsx?$|\.spec\.tsx?$/.test(filePath)) process.exit(0);
  if (/[\\/](node_modules|dist|build|\.expo)[\\/]/.test(filePath)) process.exit(0);

  let content;
  try {
    content = readFileSync(filePath, 'utf8');
  } catch {
    process.exit(0);
  }

  const violations = validate(content, filePath);
  if (violations.length === 0) process.exit(0);

  const rel = path.relative(process.cwd(), filePath);
  const lines = violations.map(
    (v) =>
      `  L${v.line} [${v.rule}]: ${v.text}\n` +
      `    → ${v.fix}`
  );

  process.stderr.write(
    `[validate-nativewind] ${violations.length} violation(s) in ${rel}\n\n` +
      `${lines.join('\n\n')}\n\n` +
      `→ Fix all violations above. These are appUser NativeWind conventions ` +
      `(see appUser/CLAUDE.md).\n`
  );
  process.exit(2);
}

main();
