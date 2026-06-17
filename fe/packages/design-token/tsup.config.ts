import { defineConfig } from 'tsup'

export default defineConfig([
  // TypeScript 주요 export (CJS + ESM + 타입선언)
  {
    entry: {
      index: 'src/index.ts',
      'tokens/index': 'src/tokens/index.ts',
    },
    format: ['cjs', 'esm'],
    dts: true,
    outDir: 'dist',
    clean: true,
    splitting: false,
    target: 'es2022',
  },
  // Tailwind preset → CJS (Node.js require() 지원)
  // ESM export default → CJS 변환 시 exports.default에 할당됨
  // footer로 module.exports = exports.default 추가 → require() 시 .default 불필요
  {
    entry: {
      'tailwind/preset': 'src/tailwind/preset.js',
      'tailwind/preset.native': 'src/tailwind/preset.native.js',
    },
    format: ['cjs'],
    outExtension: () => ({ js: '.cjs' }),
    outDir: 'dist',
    dts: false,
    splitting: false,
    bundle: true,
    target: 'es2022',
    footer: {
      js: 'if (typeof module !== "undefined" && module.exports && module.exports.default) { module.exports = module.exports.default; }',
    },
  },
])
