import { configureReanimatedLogger } from 'react-native-reanimated'

/** `expo-router/entry`보다 먼저 로드되어야 strict 로그 억제가 적용된다 (동일 파일 하단 호출은 이미 늦음). */
configureReanimatedLogger({ strict: false })
