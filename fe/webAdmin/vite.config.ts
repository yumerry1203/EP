import { TanStackRouterVite } from '@tanstack/router-vite-plugin'
import react from '@vitejs/plugin-react'
import path from 'path'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig, loadEnv, type UserConfig } from 'vite'
import svgr from 'vite-plugin-svgr'

// env.ts 가 process.env.* 로 접근 (Jest CJS 호환) → define 으로 주입할 키 목록
const PROCESS_ENV_KEYS = [
  'VITE_APP_QR_URL',
  'VITE_DISABLE_GUARDS',
  'VITE_MOCK_AUTH',
  'VITE_API_BASE_URL',
  'VITE_APP_PLATFORM',
  'VITE_GOOGLE_MAPS_API_KEY',
] as const

export default defineConfig(({ mode }): UserConfig => {
  // 'prod': 레거시 빌드 스크립트 호환 (pnpm build:admin:prod → --mode prod)
  const isProd = mode === 'production' || mode === 'prod'
  const env = loadEnv(mode, process.cwd(), '')

  // process.env.VITE_* define 자동 생성 — 키 추가 시 PROCESS_ENV_KEYS 만 수정
  const processEnvDefines = Object.fromEntries([
    // NODE_ENV: Vite 가 build 시 자동 치환하지만, env.ts 의 process.env.NODE_ENV 참조를 위해 명시
    ['process.env.NODE_ENV', JSON.stringify(isProd ? 'production' : 'development')],
    ...PROCESS_ENV_KEYS.map((key) => [
      `process.env.${key}`,
      JSON.stringify(env[key] ?? (key === 'VITE_APP_PLATFORM' ? 'web' : '')),
    ]),
  ])

  return {
    define: processEnvDefines,
    plugins: [
      svgr({ include: '**/packages/icons/**/*.svg' }),
      react(),
      TanStackRouterVite(),
      isProd &&
        visualizer({
          filename: 'dist/stats.html',
          open: !process.env.CI,
        }),
    ].filter(Boolean),
    resolve: {
      alias: {
        // tsconfig paths 와 1:1 — Vite 는 longest-prefix 매칭이므로 '@' 하나면 서브패스 전부 커버
        '@': path.resolve(__dirname, './src'),
        // 모노레포 workspace: src/ 직접 참조 (서브패스 @repo/design-token/tokens 자동 해석)
        '@repo/design-token': path.resolve(__dirname, '../packages/design-token/src'),
        // lottie-web light 빌드: eval() 제거 + 번들 축소 (AE expressions 미사용)
        'lottie-web': 'lottie-web/build/player/lottie_light',
      },
      // 모노레포에서 여러 node_modules 에 중복 설치될 수 있는 패키지 → 단일 인스턴스 강제
      dedupe: ['react', 'react-dom', 'zustand', 'axios', '@tanstack/react-query'],
    },
    build: {
      target: 'es2022',
      minify: isProd ? 'esbuild' : false,
      outDir: 'dist/web',
      sourcemap: isProd ? 'hidden' : true,
      chunkSizeWarningLimit: 800,
      rollupOptions: {
        output: {
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',
          manualChunks: (id) => {
            if (!id.includes('node_modules')) return
            // Lottie — 결과 화면(회원가입 완료) 방문 시에만 지연 로드
            if (id.includes('lottie-react') || id.includes('lottie-web')) return 'lottie'
            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/scheduler/') ||
              id.includes('zustand')
            )
              return 'react-runtime'
            if (id.includes('@tanstack')) return 'tanstack'
            if (id.includes('zod') || id.includes('react-hook-form') || id.includes('@hookform')) return 'form'
            if (id.includes('@radix-ui')) return 'radix'
            if (id.includes('date-fns')) return 'date-fns'
            if (id.includes('axios')) return 'axios'
            if (id.includes('lucide-react')) return 'icons'
            if (id.includes('@dnd-kit')) return 'dnd'
            // SSE — 알림 연결(로그인 후)에서만 사용
            if (id.includes('@microsoft/fetch-event-source')) return 'sse'
            // DOM 유틸 — 약관 HTML sanitize(회원가입 약관 화면)
            if (id.includes('dompurify')) return 'dom-utils'
            // 매칭 안 된 소형 라이브러리는 앱 코드와 함께 번들 (순환 참조 방지)
          },
        },
      },
    },
    esbuild: {
      drop: isProd ? ['console', 'debugger'] : [],
    },
    server: {
      port: 8001,
      host: env.DEV_SERVER_HOST || 'localhost',
      hmr: { overlay: true },
      watch: {
        ignored: ['**/node_modules/**', '**/dist/**'],
      },
    },
    optimizeDeps: {
      include: ['axios'],
      // workspace 패키지: exports/paths 로 해석, pre-bundle 방지 → 단일 인스턴스 보장
      exclude: ['@tanstack/react-query-devtools', '@repo/api', '@repo/common-code', '@repo/icons'],
    },
  }
})
