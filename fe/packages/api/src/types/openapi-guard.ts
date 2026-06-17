/**
 * OpenAPI 키 정합 가드 (컴파일 전용 — 런타임 코드 없음)
 *
 * 응답/DTO 타입은 런타임 실측(마스킹 `| null`·리터럴 codeId·필수성)을 FE가 보존해야 하므로
 * 요청 타입처럼 `Pick<components['schemas'][...]>` 재구성을 하지 않는다 — 서버 응답 스키마는
 * 전 필드 optional 이라 Pick 시 소비처가 파손되고, intersection 으론 `| null` 확장이 불가하다.
 * 대신 "FE 타입의 모든 키가 서버 생성 스키마에 존재"만 컴파일 검증한다:
 * 서버가 필드를 리네임/제거하면 `pnpm openapi` 재생성 후 TS2344 로 즉시 드러난다.
 *
 * 사용 (모듈 하단, export 필수 — noUnusedLocals):
 *   export type FooOpenApiKeyGuards = [
 *     ExpectTrue<KeysMatchServer<FooResponseV1, components['schemas']['FooResponseV1']>>,
 *   ]
 */

/** FE 키 ⊆ 서버 스키마 키 검증. 불일치 시 위반 키가 에러 메시지에 노출된다. */
export type KeysMatchServer<FE, Server> =
  Exclude<keyof FE, keyof Server> extends never
    ? true
    : { unknownKeysNotInServer: Exclude<keyof FE, keyof Server> }

/** `KeysMatchServer` 가 true 가 아니면 TS2344 — 가드 발화점 */
export type ExpectTrue<T extends true> = T
