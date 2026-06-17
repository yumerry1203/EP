/**
 * RNFirebase v24 + use_frameworks static + Xcode 26 / clang 21 호환 패치.
 *
 * 1차 증상: RNFBApp(framework module) 의 #import <React/RCTConvert.h> →
 *   "Include of non-modular header inside framework module"
 * 2차 증상(같은 뿌리): RNFBApp 가 module 로 빌드되면, RNFBMessaging 등 다른
 *   RNFB pod 가 React 타입을 쓸 때 clang 21 이
 *   "Declaration of 'RCTPromiseRejectBlock' must be imported from module
 *   'RNFBApp.RNFBAppModule' before it is required" 로 차단 →
 *   RCT_EXPORT_METHOD 등 매크로가 미전개돼 "Type specifier missing,
 *   defaults to int" 가 줄줄이 발생.
 *
 * 두 증상 모두 RNFB pods 가 Clang module 로 빌드되는 게 원인이므로
 *   - CLANG_ALLOW_NON_MODULAR_INCLUDES_IN_FRAMEWORK_MODULES = YES
 *   - DEFINES_MODULE = NO  (← RNFB framework 에 module map 자체를 만들지 않음)
 * 두 가지를 RNFB* pod 한정으로 강제한다.
 *
 * use_frameworks! :static 자체는 유지되므로 Firebase iOS SDK(Swift) 빌드에는
 * 영향이 없고, RNFB pods 끼리는 기존 textual #import 로 동작한다.
 *
 * 참고: RN 소스 빌드(buildReactNativeFromSource: true)는 내장 fmt 의
 * consteval 이 Xcode 16+ clang 과 충돌하므로 사용하지 않는다.
 */
const { withDangerousMod } = require('@expo/config-plugins')
const fs = require('node:fs')
const path = require('node:path')

const MARKER = '# @generated rnfb-modular-headers:'

const PATCH = `
    # @generated rnfb-modular-headers: RNFB* pods 의 Clang module 정의·modular include 검사 해제
    installer.pods_project.targets.each do |target|
      if target.name.start_with?('RNFB')
        target.build_configurations.each do |config|
          config.build_settings['CLANG_ALLOW_NON_MODULAR_INCLUDES_IN_FRAMEWORK_MODULES'] = 'YES'
          config.build_settings['DEFINES_MODULE'] = 'NO'
        end
      end
    end
`

const withRnfbModularHeaders = (config) =>
  withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const podfilePath = path.join(cfg.modRequest.platformProjectRoot, 'Podfile')
      const original = fs.readFileSync(podfilePath, 'utf8')

      if (original.includes(MARKER)) return cfg

      const patched = original.replace(
        /(react_native_post_install\([\s\S]*?\)\s*\n)/,
        `$1${PATCH}`,
      )

      if (patched === original) {
        throw new Error(
          '[with-rnfb-modular-headers] react_native_post_install 호출을 찾지 못해 패치 실패',
        )
      }

      fs.writeFileSync(podfilePath, patched, 'utf8')
      return cfg
    },
  ])

module.exports = withRnfbModularHeaders
