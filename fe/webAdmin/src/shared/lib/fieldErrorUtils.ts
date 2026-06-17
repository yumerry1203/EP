/**
 * react-hook-form + FieldError 연동용 유틸
 * - register() + formState.errors 사용 시 getFieldErrors
 * - Controller + fieldState.error 사용 시 [fieldState.error] 또는 getFieldErrors(fieldState.error)
 */

/** FieldError에 넘기는 단일 에러 타입 (react-hook-form FieldError 또는 { message } 형태) */
export type FieldErrorLike = { message?: string } | undefined

/** FieldError 컴포넌트에 넘길 errors 배열 생성 (단일 필드 에러) */
export const getFieldErrors = (error: FieldErrorLike): Array<FieldErrorLike> => {
  return error ? [error] : []
}

/** 에러가 있는지 여부 (Input error={...}, aria-invalid 등에 사용) */
export const hasFieldError = (error: FieldErrorLike): boolean => {
  return Boolean(error?.message?.trim())
}

/**
 * 필드명으로 FieldError id와 Input aria-describedby 값을 생성.
 * 에러가 있을 때만 연결해 SR이 에러 메시지를 명시적으로 Input과 연관하게 한다 (UX-2 a11y).
 *
 * 사용 패턴:
 *   <Input aria-describedby={fieldErrorId('email', hasFieldError(errors.email))} ... />
 *   <FieldError id={fieldErrorId('email')} errors={getFieldErrors(errors.email)} />
 */
export const fieldErrorId = (fieldName: string, active?: boolean): string | undefined =>
  active !== undefined ? (active ? `${fieldName}-error` : undefined) : `${fieldName}-error`
