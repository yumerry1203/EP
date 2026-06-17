/**
 * Android 릴리즈 서명 자동 주입 플러그인.
 *
 * 이 프로젝트는 CNG(managed) 라 `android/` 가 .gitignore 되고 `expo prebuild`
 * 때마다 재생성된다. 그래서 build.gradle 의 릴리즈 서명 설정은 매번 사라진다.
 * 이 플러그인이 prebuild 시점에 release signingConfig 를 다시 주입해
 * EAS 업로드 키(SHA1 EF:CA:99:...:84:38, Play 등록 키)로 서명하도록 영구 보장한다.
 *
 * 서명 값은 코드/깃에 넣지 않는다. 빌드 시 아래 우선순위로 읽는다:
 *   1) appUser/keystore.properties  (gitignore됨 · android/ 밖이라 prebuild 에도 안 지워짐)
 *   2) 환경변수 MOGGOJI_*            (1이 없을 때 폴백)
 *
 * 사용 키:
 *   MOGGOJI_STORE_FILE      키스토어 절대경로 (.jks)
 *   MOGGOJI_STORE_PASSWORD  키스토어 비밀번호
 *   MOGGOJI_KEY_ALIAS       key alias
 *   MOGGOJI_KEY_PASSWORD    key 비밀번호
 *
 * 권장: appUser/keystore.properties 를 1회 만들어 두면(머신당 한 번) 이후
 * 어떤 셸에서든 `prebuild → bundleRelease` 만으로 서명된다. export 불필요.
 *   # appUser/keystore.properties
 *   MOGGOJI_STORE_FILE=/abs/path/keystore.jks
 *   MOGGOJI_STORE_PASSWORD=...
 *   MOGGOJI_KEY_ALIAS=...
 *   MOGGOJI_KEY_PASSWORD=...
 *
 * 4개 값이 모두 있을 때만 release 키로 서명하고, 하나라도 없으면 debug 서명으로
 * 자동 폴백한다(절반만 설정돼 서명기가 NullPointerException 나는 상황 방지).
 * EAS 클라우드 빌드는 keystore.properties 가 없어 debug 폴백되지만, EAS 가 자체
 * injected 서명으로 EF:CA 를 적용하므로 안전하다.
 */
const { withAppBuildGradle } = require('@expo/config-plugins')

const MARKER = '// @generated android-signing'

// android { } 블록 앞에 주입할 서명 값 로더 (keystore.properties 우선, env 폴백)
const SIGNING_LOADER = `${MARKER}: keystore.properties(우선) 또는 env(MOGGOJI_*) 에서 릴리즈 서명 값 로드
def moggojiKeystoreProps = new Properties()
def moggojiKeystoreFile = rootProject.file('../keystore.properties')
if (moggojiKeystoreFile.exists()) { moggojiKeystoreFile.withInputStream { moggojiKeystoreProps.load(it) } }
def moggojiStoreFile = moggojiKeystoreProps['MOGGOJI_STORE_FILE'] ?: System.getenv('MOGGOJI_STORE_FILE')
def moggojiStorePassword = moggojiKeystoreProps['MOGGOJI_STORE_PASSWORD'] ?: System.getenv('MOGGOJI_STORE_PASSWORD')
def moggojiKeyAlias = moggojiKeystoreProps['MOGGOJI_KEY_ALIAS'] ?: System.getenv('MOGGOJI_KEY_ALIAS')
def moggojiKeyPassword = moggojiKeystoreProps['MOGGOJI_KEY_PASSWORD'] ?: System.getenv('MOGGOJI_KEY_PASSWORD')
def moggojiHasSigning = moggojiStoreFile && moggojiStorePassword && moggojiKeyAlias && moggojiKeyPassword
`

// signingConfigs { } 의 debug 블록 뒤에 추가할 release signingConfig
const RELEASE_SIGNING_CONFIG = `
        release {
            if (moggojiHasSigning) {
                storeFile file(moggojiStoreFile)
                storePassword moggojiStorePassword
                keyAlias moggojiKeyAlias
                keyPassword moggojiKeyPassword
            }
        }`

const withAndroidSigning = (config) =>
  withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents

    if (contents.includes(MARKER)) return cfg

    // 1) android { } 블록 앞에 서명 값 로더 def 주입
    const withLoader = contents.replace(/\nandroid \{\n/, `\n${SIGNING_LOADER}\nandroid {\n`)
    if (withLoader === contents) {
      throw new Error('[with-android-signing] `android {` 블록을 찾지 못해 로더 주입 실패')
    }
    contents = withLoader

    // 2) signingConfigs { debug { ... } } 의 debug 블록 뒤에 release 추가
    const withRelease = contents.replace(
      /(signingConfigs\s*\{\s*\n\s*debug\s*\{[\s\S]*?\n {8}\})/,
      `$1\n${RELEASE_SIGNING_CONFIG}`,
    )
    if (withRelease === contents) {
      throw new Error('[with-android-signing] signingConfigs.debug 블록을 찾지 못해 release 주입 실패')
    }
    contents = withRelease

    // 3) release buildType 의 서명을 4개 값 유무에 따라 release/debug 로 분기
    const withBuildType = contents.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
      `$1signingConfig moggojiHasSigning ? signingConfigs.release : signingConfigs.debug`,
    )
    if (withBuildType === contents) {
      throw new Error('[with-android-signing] release buildType 의 signingConfig 를 찾지 못해 패치 실패')
    }
    contents = withBuildType

    cfg.modResults.contents = contents
    return cfg
  })

module.exports = withAndroidSigning
