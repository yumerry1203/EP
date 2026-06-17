const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')
const { withNativeWind } = require('nativewind/metro')

const projectRoot = __dirname
const workspaceRoot = path.resolve(projectRoot, '..')

const config = getDefaultConfig(projectRoot)

// 1) 모노레포 루트 감시 — pnpm isolated 의 심링크된 workspace 패키지 추적
config.watchFolders = [workspaceRoot]

// 2) nodeModulesPaths — isolated(심링크) + hoisted 양쪽 모두 커버
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
]

// 3) 해석 제외 경로 설정
// - webAdmin: Metro 감시 불필요 (별도 Vite 프로젝트)
// - workspace 패키지의 node_modules 전체: pnpm isolated 모드에서 각 패키지에
//   react·zustand 등 peer dep이 hoisting될 수 있음. 이 경로를 통째로 제외해야
//   Metro가 항상 appUser/node_modules로 fallthrough하여 단일 인스턴스를 보장.
//   개별 패키지(react|zustand 등)만 제외하면 새 peer dep 추가 시 누락 위험 있음.
config.resolver.blockList = [
  /.*[/\\]webAdmin[/\\].*/,
  /.*[/\\]packages[/\\](?:api|common-code|design-token|icons)[/\\]node_modules[/\\].*/,
]

// 4) SVG transformer (react-native-svg-transformer)
config.transformer.babelTransformerPath = require.resolve('react-native-svg-transformer')
config.resolver.assetExts = config.resolver.assetExts.filter((ext) => ext !== 'svg')
config.resolver.sourceExts = [...config.resolver.sourceExts, 'svg']

// 5) package.json `exports` 필드 활성화 (@repo/api, @repo/design-token 서브패스 해석)
config.resolver.unstable_enablePackageExports = true

module.exports = withNativeWind(config, {
  input: './global.css',
  configPath: './tailwind.config.js',
})
