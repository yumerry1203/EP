// jest-expo + pnpm + Expo SDK55 winter 호환:
// expo/src/winter/runtime(.native) 가 preset setupFiles 단계에서 7개 글로벌
// (TextDecoder·TextDecoderStream·TextEncoderStream·URL·URLSearchParams·structuredClone·
//  __ExpoImportMetaRegistry)을 "lazy getter" 로 install 한다.
// 이 getter 는 접근 시 require(...) 를 호출하는데, 모듈 로드(셋업) 단계에서 접근되면
// jest 의 `isInsideTestCode === false` 조건(jest-runtime _execModule)에 걸려
// "import a file outside of the scope of the test code" 로 전 스위트 로드가 실패한다.
// defineLazyObjectProperty 가 configurable:true 로 정의하므로, install 이후(setupFilesAfterEnv)·
// 테스트 파일 로드 이전 시점에 Node 네이티브 plain 값으로 재정의해 lazy require chain 을 차단한다.
// (jest 는 Node 환경에서 동작 → RN 폴리필 대신 Node 네이티브가 더 정확)
const { TextDecoder } = require('node:util')
const { URL, URLSearchParams } = require('node:url')
const { TextDecoderStream, TextEncoderStream } = require('node:stream/web')
const v8 = require('node:v8')

const defineWinterGlobal = (name, value) =>
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })

defineWinterGlobal('TextDecoder', TextDecoder)
defineWinterGlobal('TextDecoderStream', TextDecoderStream)
defineWinterGlobal('TextEncoderStream', TextEncoderStream)
defineWinterGlobal('URL', URL)
defineWinterGlobal('URLSearchParams', URLSearchParams)
defineWinterGlobal('structuredClone', (val) => v8.deserialize(v8.serialize(val)))
defineWinterGlobal('__ExpoImportMetaRegistry', { url: '' })

// @testing-library/react-native cleanup
const { cleanup } = require('@testing-library/react-native')

afterEach(() => {
  cleanup()
})
