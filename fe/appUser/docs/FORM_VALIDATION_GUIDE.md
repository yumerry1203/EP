# moggoji 폼 검증 가이드

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

> **스택**: Zod + react-hook-form + @hookform/resolvers/zod

---

## 개요

모든 폼은 **Zod 스키마 → react-hook-form → Controller** 패턴을 따릅니다. 스키마에서 타입을 추론하고, `zodResolver`로 자동 검증합니다.

---

## 1. 스키마 정의

스키마는 `features/auth/validation.ts`에 집중 관리합니다. feature-local 스키마는 해당 feature 훅 파일에 정의합니다.

### 기본·폼 스키마 (validation.ts 정본 — 원문을 여기 복제하지 않는다)

재사용 프리미티브 `emailSchema`·`passwordSchema`(**8~20자**, 영문·숫자·특수문자 — **regex 정본은 validation.ts**, webAdmin `primitives.ts`와 특수문자 8종 `@$!%*#?&` 공유)·`phoneSchema`(01X, 하이픈 허용)와 폼 스키마(`loginFormSchema`·`signupSchema`·`resetPwSchema` 등)는 모두 `features/auth/validation.ts` 정의를 따른다. 메시지는 한글, 사용자 노출 문구와 일치. (과거 이 문서의 코드 복제본은 `max(20)` 누락 등 소스와 드리프트됐었음 — 원문 복제 금지 사유.)

**cross-field 검증 패턴** (비밀번호 확인 — `refine` + `path`):

```typescript
export const resetPwSchema = z.object({
  password: passwordSchema,
  passwordConfirm: z.string().min(1, '비밀번호 확인을 입력해 주세요.'),
}).refine((data) => data.password === data.passwordConfirm, {
  message: '비밀번호가 일치하지 않습니다.',
  path: ['passwordConfirm'],   // 에러를 어느 필드에 붙일지 — 생략하면 root로 가서 FieldError에 안 잡힘
})
```

### 타입 추론

타입은 별도 정의하지 않고 `z.infer<typeof 스키마>`로 추론해 `features/auth/types.ts`에서 export (`LoginFormData`·`ResetPwData` 등).

---

## 2. useForm 설정

```typescript
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

const { control, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
  resolver: zodResolver(loginFormSchema),
  defaultValues: {
    email: '',
    password: '',
    autoLogin: false,
  },
  mode: 'onTouched',           // 신규 폼 표준 — 첫 blur 전 에러 미노출
  reValidateMode: 'onChange',  // 한 번 touch 된 필드는 실시간 재검증
})
```

### mode 선택 기준

**신규 폼 표준 = `mode: 'onTouched'` + `reValidateMode: 'onChange'`** (web+app 공통 확정 — [`.claude/knowledge/conventions.md`](../../.claude/knowledge/conventions.md) §폼). 첫 blur 전에는 에러를 보여주지 않으면서, 한 번 건드린 필드는 실시간 피드백을 준다. RN 도 Controller 의 `field.onBlur` 연결로 동일하게 동작한다.

| mode | 상태 |
|------|------|
| `onTouched` + `reValidateMode:'onChange'` | ✅ 신규 폼 표준 |
| `onChange` (11개)·`onBlur` (1개) | 기존 폼 잔존 허용 — 신규 작성 금지, 핸드오프 후 일괄 정리 |

---

## 3. Controller 사용

RN에서는 `register`가 아닌 `Controller`로 필드를 연결합니다.

### 텍스트 입력

```tsx
<Controller
  name="email"
  control={control}
  render={({ field }) => (
    <Input
      value={field.value}
      onChangeText={field.onChange}
      onBlur={field.onBlur}
      placeholder="이메일 주소를 입력해 주세요."
      keyboardType="email-address"
      autoCapitalize="none"
      error={!!errors.email}
      accessibilityLabel="이메일"
    />
  )}
/>
{errors.email?.message && (
  <FieldError>{errors.email.message}</FieldError>
)}
```

### 체크박스

```tsx
<Controller
  name="autoLogin"
  control={control}
  render={({ field }) => (
    <Checkbox
      checked={field.value}
      onValueChange={field.onChange}
      label="자동 로그인"
    />
  )}
/>
```

### watch + setValue 패턴 (Controller 없이)

단순 필드에서 Controller 없이 직접 바인딩할 수 있습니다.

```tsx
const { watch, setValue, formState } = form
const value = watch('userName')

<Input
  value={value}
  onChangeText={(text) => setValue('userName', text, { shouldValidate: true })}
  error={!!formState.errors.userName}
/>
```

---

## 4. 에러 표시

```tsx
import { FieldError } from '@/shared/ui/field'

// 기본: errors.field?.message
{errors.email?.message && (
  <FieldError>{errors.email.message}</FieldError>
)}

// Input error prop으로 빨간 테두리
<Input error={!!errors.email} ... />
```

---

## 5. 폼 제출

```tsx
// handleSubmit으로 검증 후 제출
<Button
  onPress={handleSubmit(onSubmit)}
  loading={isSubmitting}
  disabled={!formState.isValid}
>
  로그인
</Button>
```

**에러 처리는 feature 훅에서** — UI에서 `try/catch` 금지. 표준은 `useMutation` + `onSuccess` 콜백([CLAUDE.md §mutation 패턴](../CLAUDE.md)). **에러 표시는 전역 `MutationCache.onError`**(web과 동일 모델) — 훅에서 `onError`+toast 직접 작성 금지(이중 표시), **에러 문구는 서버 message 그대로 · FE 폴백 없음**, 특수 분기만 `meta.silent`+자체 `onError`.

```typescript
// ✅ Good: feature 훅 — useMutation 표준
export const useUpdateProfile = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: ProfileEditForm) => updateProfile(data),
    onSuccess: () => {
      haptic.success()
      useToastStore.getState().success(MSG.profile.updated)  // MSG 카탈로그: shared/messages/ko.ts
      queryClient.invalidateQueries({ queryKey: USER_CONTEXT_QUERY_KEY })
    },
    // 에러는 전역 MutationCache.onError — 서버 message 그대로 (FE 폴백 없음)
  })
}

// UI는 훅의 mutate/isPending만 사용
const updateProfile = useUpdateProfile()
<Button onPress={handleSubmit((data) => updateProfile.mutate(data))} loading={updateProfile.isPending}>저장</Button>
```

> 로그인·회원가입처럼 **분기 로직이 복잡한 플로우만** `useCallback` + try/catch + `setServerError` 예외 허용 (CLAUDE.md §mutation 패턴의 예외 조항). 단순 CRUD에 이 예외 패턴을 쓰지 않는다.

---

## 6. SMS 인증 연동

SMS 인증 폼은 `shared/components/sms-auth/` 컴포넌트를 사용합니다.

```tsx
import { SmsPhoneInput } from '@/shared/components/sms-auth/SmsPhoneInput'
import { SmsAuthCodeInput } from '@/shared/components/sms-auth/SmsAuthCodeInput'

// 전화번호 입력 (숫자만, 11자리 제한 자동)
<SmsPhoneInput form={phoneForm} placeholder="'-' 없이 숫자만 입력" />

// 인증번호 입력 (6자리, 타이머 표시)
<SmsAuthCodeInput
  form={authCodeForm}
  timerText={timerText}
  onResend={handleResend}
/>
```

---

## 7. 비밀번호 요구사항

`PasswordRequirements` 컴포넌트로 실시간 피드백을 표시합니다.

```tsx
import { PasswordRequirements } from '@/shared/ui/password-requirements'

const password = watch('password')

<PasswordRequirements password={password} />
```

---

## 8. 체크리스트

새 폼 추가 시:

1. `validation.ts` 또는 feature 훅에 Zod 스키마 정의
2. `z.infer<typeof schema>`로 타입 추론
3. `useForm({ resolver: zodResolver(schema), mode })` 설정
4. `Controller`로 각 필드 연결
5. `errors.field?.message`로 에러 표시
6. 서버 에러는 전역 `MutationCache.onError` 위임 (서버 message 그대로 · FE 폴백 없음 — 복잡 분기 플로우만 `setServerError()` 예외)
7. `handleSubmit(handler)`로 검증 후 제출

---

## 참고

- [CONVENTION.md §6](./CONVENTION.md#6-타입-작성-규칙) — 타입 규칙
- [COMPONENT-GUIDE.md §3](./COMPONENT-GUIDE.md#input) — Input, Field 컴포넌트
- [ARCHITECTURE.md §5.2](./ARCHITECTURE.md#52-features--비즈니스-기능) — 에러 처리 위치
