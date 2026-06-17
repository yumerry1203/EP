# 폼 검증 가이드 (Zod + react-hook-form)

> **목적**: Zod + react-hook-form 기반 폼 검증 절차 및 참고 파일
>
> **정본:** 스키마·`fieldErrorUtils`는 `fe/webAdmin/src/shared/lib/validation/**`·`fe/webAdmin/src/shared/lib/fieldErrorUtils.ts` — 절·파일명이 다르면 이 경로를 따를 것.
>
> **함수/컴포넌트:** `export const name = (...) => …` 패턴 — [프론트엔드 개발 가이드 §6](./FRONTEND-DEVELOPMENT-GUIDE.md#6-코드-컨벤션), [컴포넌트 가이드 §1](./COMPONENT-GUIDE.md#1-컴포넌트-작성-규칙)
>
> **범위:** 이 문서는 절차·경로·현재 구현만 다룬다. 진행 중 과제 목록은 적지 않는다.

---

## 1. 스택과 역할

| 구분 | 사용처 | 역할 |
|------|--------|------|
| **Zod** | `shared/lib/validation/*.ts` (`auth.ts`, `company.ts`, `primitives.ts` — **배럴 없음**) | 스키마 정의, 런타임 검증, 타입 추론 |
| **react-hook-form** | 각 폼 컴포넌트 | 폼 상태·제출·에러 바인딩 |
| **@hookform/resolvers/zod** | `useForm({ resolver })` | 스키마 ↔ 필드 에러 자동 매핑 |
| **fieldErrorUtils** | `shared/lib/fieldErrorUtils.ts` | `FieldError`/Input 연동 — `getFieldErrors`, `hasFieldError`, `fieldErrorId` |

---

## 2. 신규 폼 추가 절차

**기본:** 값 입력 후 확인/저장하는 화면은 **Zod(검증 정본) + `react-hook-form` + `zodResolver`** 로 맞춘다.

장소 검색·라디오·셀렉트 등 복합 입력은 **§2.6 행사 등록/수정**과 같이 `Controller`로 같은 스택에 올린다.

### 2.1 스키마·타입 추가 (`shared/lib/validation/`)

**공유 스키마**: `shared/lib/validation/` 도메인별 파일에 둡니다(`auth.ts`, `company.ts`, `primitives.ts`). 여러 레이어에서 재사용될 때만 여기에 배치합니다. 소비처는 **`@/shared/lib/validation/auth`** 등 해당 파일에서 직접 import합니다 (`validation/index.ts` 배럴 없음).

**도메인 전용 스키마**: 해당 `features/...`에 **`*Schema.ts`** 파일로 co-location합니다. 인라인 스키마(컴포넌트 파일 내 정의) 금지 — 단일 컴포넌트에서만 쓰더라도 별도 파일로 분리합니다.

```
features/event/event-list/form/eventCreateEditSchema.ts
features/event/schedule/form/scheduleFormSchema.ts
features/event/schedule/option-schedule/optionScheduleSetSchema.ts
features/event/member/search/memberSearchSchema.ts
features/event/transport/transportFormSchema.ts
```

```ts
// 예: 신규 "문의하기" 폼 → primitives.ts에 두거나 `contact.ts` 등 신규 파일(배럴 없음 — 소비처가 해당 파일에서 직접 import)
export const contactFormSchema = z.object({
  title: z.string().min(1, '제목을 입력해 주세요.').max(100, '100자 이내로 입력하세요.'),
  email: z.string().min(1, '이메일을 입력해 주세요.').email('이메일 형식이 올바르지 않습니다.'),
  message: z.string().min(10, '10자 이상 입력해 주세요.').optional(),
})
export type ContactFormData = z.infer<typeof contactFormSchema>
```

- 재사용 스키마가 있으면 조합: `emailSchema`, `phoneSchema` (primitives.ts export) 등 참고. `password8to20Schema`는 auth.ts 내부용으로 외부 import 불가.
- 메시지는 한글로, 사용자에게 보이는 문구와 맞추기.

### 2.2 useForm 설정

```ts
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
// 예: 스키마를 primitives.ts 등에 두었다면 해당 파일에서 직접 import
import { contactFormSchema, type ContactFormData } from '@/shared/lib/validation/primitives'
import { getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'

const form = useForm<ContactFormData>({
  resolver: zodResolver(contactFormSchema),
  defaultValues: { title: '', email: '', message: '' },
  mode: 'onTouched',
  reValidateMode: 'onChange',
})

const { errors } = form.formState
```

- **반드시** `resolver: zodResolver(스키마)` 사용.
- 타입은 `z.infer<typeof 스키마>` 로 export 한 것을 사용.
- **팝업·폼 공통 컨벤션**: `mode: 'onTouched'` + `reValidateMode: 'onChange'`
  - 사용자가 처음 필드를 건드리기 전까지 에러 메시지를 표시하지 않는다.
  - 필드를 한 번 건드린 이후부터는 값 변경 시 즉시 재검증(실시간 피드백).
  - `isValid`는 `defaultValues` 기준으로 초기부터 정확하게 계산됨 → `confirmDisabled={!form.formState.isValid || isPending}` 패턴으로 버튼 제어.
  - `mode: 'onChange'` / `mode: 'onBlur'` 단독은 신규 팝업에서 사용하지 않는다.

#### Popup 확인 버튼 비활성 제어 (`confirmDisabled`) 패턴

```tsx
// ✅ 단일 탭 폼 팝업
confirmDisabled={!form.formState.isValid || mutation.isPending}

// ✅ 탭별 분기 (개별 입력 탭 + 파일 업로드 탭)
// InviteMemberPopup.tsx 참고
confirmDisabled={
  activeTab === 'individual'
    ? !form.formState.isValid || isPending
    : !selectedFile || isUploading
}

// ✅ 수정 팝업 — 기존 데이터로 pre-populate (form.reset(existingData))
// isValid가 기존 값 기준으로 true이므로 별도 trigger() 불필요
confirmDisabled={isPending || !maskingEnabled}

// ❌ 금지 — isPending만 체크 (빈 폼에서도 버튼 활성화)
confirmDisabled={isPending}
```

> **레퍼런스**: `InviteMemberPopup` (탭별 분기) · `EventCreateEditPopup` (단일 isValid) · `ParticipantInviteModal` (canInvite/canBulkSubmit 수동 계산) · `MemberEditPopup` (마스킹 해제 + `!isValid` — 직급·직책 필수, hydrate 후 `trigger()`)

### 2.3 에러 표시 (일반 Input)

```tsx
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'

<Field>
  <FieldLabel htmlFor="email">이메일</FieldLabel>
  <Input
    id="email"
    type="email"
    error={hasFieldError(errors.email)}
    aria-invalid={hasFieldError(errors.email)}
    aria-describedby={fieldErrorId('email', hasFieldError(errors.email))}
    {...form.register('email')}
  />
  <FieldError id={fieldErrorId('email')} errors={getFieldErrors(errors.email)} />
</Field>
```

- `error` / `aria-invalid`: `hasFieldError(errors.필드)` 로 통일.
- `FieldError`: `getFieldErrors(errors.필드)` 로 전달.
- `aria-describedby` / `FieldError id`: `fieldErrorId('필드명', active?)` — 에러가 있을 때만 `aria-describedby`를 붙여 스크린리더 접근성 확보. 에러 없을 때 `undefined` 반환(속성 생략). 레퍼런스: `features/mypage/ui/UserInfo.tsx` · `features/mypage/ui/Password.tsx`.

### 2.4 Controller가 필요한 경우

`InputNumber`, `RadioCardGroup`, `Checkbox` 등 값이 `register`만으로 안 넘어가는 컴포넌트는 Controller 사용. 에러는 동일하게 `form.formState.errors` 사용.

```tsx
<Controller
  name="phoneNumber"
  control={form.control}
  render={({ field }) => (
    <InputNumber
      {...field}
      id="phoneNumber"
      error={hasFieldError(errors.phoneNumber)}
    />
  )}
/>
<FieldError errors={getFieldErrors(errors.phoneNumber)} />
```

### 2.5 폼 제출

```tsx
<form onSubmit={form.handleSubmit(onSubmit)} noValidate>
```

- `noValidate` 로 HTML5 기본 검증 끄고, Zod만 사용.

#### 페이지 제출 버튼 (`<Button type="submit">`) 패턴

Popup의 `confirmDisabled`와 동일하게, **전체 페이지 폼**도 `form.formState.isValid`로 제출 버튼을 제어한다. 약관·휴대폰 인증 등 **스키마 밖 조건**은 추가 guard로 병행한다.

```tsx
const { errors, isValid } = form.formState

<Button
  type="submit"
  disabled={
    isPending
    || !isValid
    || !allRequiredChecked
    || (env.PROD && !mobileVerified)
  }
>
  회원가입
</Button>
```

| guard | 역할 |
|-------|------|
| `!isValid` | Zod 스키마 필수 필드(이름·이메일·비밀번호·생년월일·성별·휴대폰 등) |
| `!allRequiredChecked` | 필수 약관 동의(스키마 외) |
| `env.PROD && !mobileVerified` | PROD에서만 휴대폰 인증 완료 필수 (dev는 `useSignupSubmit`에서 authKey 자동 생성) |

> **레퍼런스**: `features/auth/signup/ui/SignUpForm.tsx` · `InviteEmailForm.tsx` (`disabled={!form.formState.isValid}`)

```tsx
// ❌ 금지 — 약관·인증만 체크 (필수 입력 미완료인데 버튼 활성 → handleSubmit만 막혀 UX 불일치)
disabled={isPending || !allRequiredChecked}
```

### 2.5.1 `<form>` 제출(Enter) — 페이지 vs Popup vs 검색

> 표준: 모든 폼은 `<form onSubmit={…}>` 로 Enter 제출을 지원한다. 페이지·검색·Popup 케이스별 표와 `validateSearch` GET 오염 함정은 [`.claude/knowledge/webadmin.md` §폼 Enter 제출 패턴](../../.claude/knowledge/webadmin.md) 참조.

### 2.6 복합 필드 폼 예시 — 행사 등록/수정 팝업 (`features/event/event-list`)

`DateRangePicker`·`GooglePlaceInput`·`useFieldArray`(담당자)처럼 `register`만으로 처리하기 어려운 입력을 조합해도 **Zod + react-hook-form** 패턴으로 동일하게 맞춥니다.

| 항목 | 위치 |
|------|------|
| 스키마 | `features/event/event-list/form/eventCreateEditSchema.ts` — `makeEventCreateEditSchema(isCreate)` · `superRefine` 교차 검증 |
| 폼 로직·Mutation | `form/useEventCreateEditForm.ts` |
| Popup·FormProvider 조합 | `form/ui/EventCreateEditPopup.tsx` |
| 폼 UI | `form/ui/EventCreateEditForm.tsx` — `Controller`·`register`·`FieldError`·fieldErrorUtils |
| 테스트 | co-location — `eventCreateEditSchema.test.ts` |

**공통 함정 (복합 폼 §2.6~2.10 전반 — 소스에서 안 보이는 것만)**

- **`trigger()` 인자 없이 호출 금지** — 미터치 필드까지 에러를 노출한다. **등록(insert) 분기는 `trigger()` 생략**(빈 폼 에러 방지), **수정(edit)·부분 hydrate 분기만** `form.reset` 후 `trigger`로 `isValid` 수렴. 시간 cross-field 재검증은 `onAfterChange={() => trigger(['startHour', ...])}`로 **범위를 좁혀** 트리거.
  - 예외: `CompanyForm`은 mount 시 `useEffect`로 `trigger(['addr', 'addrPlaceId'])`만 호출 — Google Places 클릭을 강제하는 hidden sentinel(`addrPlaceId`) 미선택을 즉시 에러 노출. `BusinessInfoForm`은 `isBusinessInfoFormReady()`+`useWatch`(trigger 없음).
- **프로그래밍 `setValue`엔 `{ shouldValidate: true }` 필수** — 체크박스로 다른 필드를 클리어할 때 빠뜨리면 `isValid`가 stale → 확인 버튼 오작동. (예: `unlimitedCapacity` ON → `setValue('maxParticipants', '', { shouldDirty: true, shouldValidate: true })`)
- **`handleCancel`는 dirty 확인 후 `return false`로 팝업 유지** — `Popup.dismiss()`는 반환값이 `false`면 `onOpenChange(false)`를 호출하지 않는다. dirty 아니면 바로 `onOpenChange(false)`. (`ScheduleFormModal`·`useEventCreateEditForm` 동일)
- **`confirmDisabled = !isValid || isPending`** (+ 스키마 밖 조건은 별도 guard). `confirmMuted`는 레거시 — 동일 조건 `confirmDisabled`만.
- **직렬화 불가 병렬 상태**: `GooglePlaceResolvedPayload`는 RHF 밖 `useState` 병렬 배열 → 블록 삭제 시 `remove(index)` + `setResolvedStates(filter)` 동시.

**행사 등록/수정 전용**

- **담당자 `useFieldArray`**: 이름·연락처 **한쪽만** 채운 행이 있으면 `superRefine`이 경로 `['staffList']`로 1회만 에러(빈 행·완전히 채운 행은 통과). 입력 시 `clearErrors('staffList')`.
- **API 페이로드**: 길안내+행사안내를 `eventDescription` **하나로 병합** 전송 — OpenAPI 등록/수정 본문에 `placeGuideText` 없음(`packages/api/event`·Gateway 기준).

### 2.6.1 일정 시간 입력 공통 (`features/event/schedule/_shared/form-fields/scheduleTimeRange.ts`)

일정·옵션일정 폼의 **시·분 4필드**(`startHour`/`startMinute`/`endHour`/`endMinute`)와 API `YYYYMMDDHHMM` 변환·검증의 SSOT.

| 항목 | 위치 |
|------|------|
| Zod 필드·검증·API 변환 | `scheduleTimeRange.ts` — `scheduleTimeRangeZodFields`, `addScheduleTimeRangeZodIssues`, `scheduleTimeRangeFromDatetime12`, `scheduleTimeRangeToApiDatetimes`, `EMPTY_SCHEDULE_TIME_RANGE` |
| UI | `ScheduleTimeRangeField.tsx` — 시·분 SelectBox 4개 + (선택) 라벨·FieldError. `namePrefix`로 `blocks.${index}.` 중첩 필드 지원 |
| 테스트 | `scheduleTimeRange.test.ts` |

**검증 모드 (`addScheduleTimeRangeZodIssues`)**

| mode | 용도 | 비고 |
|------|------|------|
| `strict` (기본) | 0–23/0–59 숫자 검증 + 시작 &lt; 종료 | `scheduleFormRhfSchema`, `placeBlockSchema` |
| `presence` | 4필드 truthy 확인 + 시작 &lt; 종료 | `OptionScheduleSetModal` 인라인 스키마 |

> API는 `startDatetime`/`endDatetime` 12자리 2개만 받는다. 폼 4필드 분리·`place←departurePlaceName` 별칭은 UX 의도적 유지.

### 2.7 일정 등록/수정 (`features/event/schedule/form`)

| 항목 | 위치 |
|------|------|
| 클라이언트 검증 스키마 | `scheduleFormSchema.ts` — `scheduleFormRhfSchema` (RHF · raw 값 trim 내부) · `ScheduleFormValues` 타입. 시간 4필드는 §2.6.1 `scheduleTimeRange` 공유. 레거시 `scheduleFormValidationSchema` / `isScheduleFormValid` 는 테스트에서만 사용 |
| UI | `form/ui/popup/ScheduleFormModal.tsx` — `useForm` + `zodResolver(scheduleFormRhfSchema)` + `ScheduleTimeRangeField`. 비직렬화 상태(`*PlaceResolved`, `*InputType`)만 `useState` 유지 |
| 테스트 | `scheduleFormSchema.test.ts`(레거시 스키마 + `scheduleFormRhfSchema` 교차검증), `scheduleTimeRange.test.ts`(시간 SSOT) |

**참고**

- `confirmDisabled = !isValid || (!isEditMode && !insertEventCode) || isPending` — 행사 코드 미선택(`insertEventCode`)은 스키마 밖 guard. 등록 시 행사 코드는 `useEventSelectionStore.selectedEventCode`(URL 검색값과 단방향 정합).
- 공통 trigger 분기·시간 cross-field re-trigger 범위 제한(시간 필드 배열로 좁혀 트리거)은 §2.6 공통 함정.

### 2.8 옵션 일정 아이템 추가·수정 (`option-schedule/ui/popup`)

| 항목 | 위치 |
|------|------|
| 스키마·타입·변환 헬퍼 | `optionScheduleItemFormModel.ts` — `placeBlockSchema`(§2.6.1 시간 필드·검증 공유), `optionScheduleItemFormSchema`, `blockToItemDetail`, `itemGetResponseToForm` 등 |
| UI | `AddOptionScheduleModal.tsx`, `EditOptionScheduleItemModal.tsx` — 블록별 `ScheduleTimeRangeField` (`namePrefix=\`blocks.${index}.\``, `showLabel={false}`) |

**§2.7 일정 팝업과 동일 스택** (`useForm`+`zodResolver(optionScheduleItemFormSchema)`+`useFieldArray('blocks')`+블록별 `ScheduleTimeRangeField`). 아이템 전용 차이만:

- **`SchedulePlaceInputBlock autoResolveFromValue`는 Edit 모달에만** 전달 — 저장된 장소명에서 좌표 자동 복원. Add는 신규 입력이라 불필요(의도적 차이).
- 비이동 일정 "장소" = `departurePlaceName`(서버 명세) ↔ `place` 폼 필드(`blockToItemDetail` 매핑).
- `scheduleType` 필수(OpenAPI `EventOptionScheduleItemDetailRequest`) — 문구·기본값은 `features/event/schedule/constants`(`SCHEDULE_TYPE_DEFAULT_CODE`), 하드코딩 금지.
- 공통 trigger·`shouldValidate`·`handleCancel`·`resolvedStates` 동기화 함정은 §2.6.

### 2.9 옵션일정 세트 등록·수정 (`option-schedule/ui/popup/OptionScheduleSetModal.tsx`)

| 항목 | 위치 |
|------|------|
| 스키마 | `option-schedule/optionScheduleSetSchema.ts` — `optionScheduleSetSchema` + `OptionScheduleSetFormValues`. `...scheduleTimeRangeZodFields` + `addScheduleTimeRangeZodIssues(..., { mode: 'presence' })` (§2.6.1) |
| 테스트 | co-location — `optionScheduleSetSchema.test.ts` |
| UI | `OptionScheduleSetModal.tsx` — `ScheduleTimeRangeField` + `onAfterChange={() => void trigger('startHour')}` |
| 로직 | `useOptionScheduleSetForm.ts` — `timeRange: ScheduleTimeRangeValues` + `scheduleTimeRangeToApiDatetimes` |

**스키마**: `setName`(1~20) · `recipientType` `z.enum(['all','partial',''])`+refine(빈 값 거부) · `deadline` `z.date().nullable()`(superRefine 필수) · `notes`(≤200) + `...scheduleTimeRangeZodFields`(presence mode). 정본 `optionScheduleSetSchema.ts`.

**소스에서 안 보이는 함정만** (공통 trigger·`shouldValidate`·`handleCancel` 함정은 §2.6):

- **Controller blur 대체**: `DatePicker`·`RadioGroup`은 native blur가 없어 `onChange`/`onValueChange`에서 `void trigger(fieldName)` 직접 호출(`deadline`·`recipientType`). 시간 4필드 re-trigger는 issue path가 `startHour` 하나라 `trigger('startHour')` 단일로 충분.
- **`recipientType` 기본값 `''`(미선택)** — 명시 선택해야 유효. 수정 모드는 `allTargetYn`으로 hydrate.
- **`isTargetLocked = isEdit && optionSetDetail.shareYn === 'Y'`** (일정 공유 후): RadioGroup 항상 렌더하되 비활성, 아래 안내 불릿(「접수 마감까지 미선택 시 잔여 인원 최다 옵션 자동 배정」, Figma `WEB_EM_030107_POP`/`9313-141777`), 제출 시 `allTargetYn` payload 제외.
- **접수 대상자 모달**(`OptionScheduleTargetModal`, 중첩): 오픈 조건 `isEdit ? optionScheduleNo != null : !!selectedEventCode`. **등록(insert)**=staging 모달(세트 PK 없음 → Target REST 미사용; `staging` props·`confirmText`「적용」·`eventCode` prop 미전달, 엑셀/권한 anchor=`selectedEventCode`→`useStagingBulkUpload`). **수정(edit)**=tabs 모달(Target REST; `eventCode`/`optionScheduleCode`/`optionScheduleNo` 전달·`confirmText`「등록」). 제출 검증: 등록 폼은 `partial && stagedTargets.length===0`이면 root 에러, 최종 저장은 `partial`일 때만 `targetUserCodeList` 동봉. 일괄등록 탭: staging=유효`.xlsx`+`onConfirmBulk`면 활성(`eventCode` 없음으로 비활성화 금지)·tabs=`eventCode`+파일 필수. 목록 「접수 대상자 N명」=`ScheduleListModals`(동일 모달, `hasTabs={false}`). 상세 API: ARCHITECTURE §「옵션일정 접수 대상자」·server-docs `eventScheduleParticipantFileController.html`.

### 2.10 교통수단 등록/수정 (`features/event/transport/form`)

UI 사양: Figma `WEB_EM_060101_POP` (버스 1/2 · 비행기 2/2)

| 항목 | 위치 |
|------|------|
| Zod 스키마 · 제출 가능 판단 SSOT | `transportFormSchema.ts` — `transportFormSchema`, `isTransportFormSubmittable` |
| 재사용 후보 추출 | `transportForm.utils.ts` — `listReusableTransportsFromSchedules` (그리드 `transportList` 기반, 유형별 BUS/AIR 분리) |
| 폼 로직 | `form/useTransportForm.ts` — insert/update 분기 · `hasReusableBusTransport` / `hasReusableAirTransport` |
| UI | `form/ui/popup/TransportFormModal.tsx` — `SanitizedTextInput`(IME 조합 중 sanitize 건너뜀) · `TransportInfoLoadModal.tsx` |
| 테스트 | `transportFormSchema.test.ts`, `transportFormUtils.test.ts`, `form/useTransportForm.test.tsx` |

**필드 검증 (BUS / AIR 공통 · AIR 전용)**

| 필드 | BUS | AIR |
|------|-----|-----|
| `transportIdentifier` | 버스 번호, 최대 10자 | 항공편, 영문+숫자, 3~8자 |
| `transportProviderName` | — | 항공사, 영문·한글·공백, 최대 10자 (숫자·특수문자 제외) |
| `seatCapacityCount` | 1~9999 (필수) | 동일 |
| `boardingDeadlineMinutes` | 0~9999 (필수, 미입력 시 `"탑승 마감 시간을 선택해 주세요."`) | 동일 |

**UI 패턴**

- 확인 버튼 `confirmDisabled={isPending || !isSubmittable}` — `isSubmittable = isTransportFormSubmittable(useWatch(...))`로 RHF 구독.
- **기존 정보 불러오기**: 탑승 마감시간 아래 full-width 버튼. BUS/AIR 각각 `listReusableTransportsFromSchedules(..., transportType)`로 활성 판단(등록·수정 공통, 수정 시 `excludeEventTransportNo`로 자기 제외).
- **한글 IME**: 항공사·항공편은 `onCompositionStart`~`End` 구간 sanitize 생략(`SanitizedTextInput`), blur/조합 완료 시 필터.

---

## 3. 서버 에러를 필드에 반영

API 에러를 해당 필드에 넣을 때는 `form.setError` 사용.

```ts
try {
  await someMutation.mutateAsync(data)
} catch (error) {
  const message = getApiErrorMessage(error)
  form.setError('email', { type: 'manual', message })
}
```

성공 시 해당 필드 에러만 지우려면:

```ts
form.clearErrors('email')
```

---

## 4. 스키마 에러 + 서버 에러를 한 필드에 함께 보여주기 (수동 병합)

같은 필드에 “Zod 검증 에러”와 “서버에서 내려준 에러”를 둘 다 보여주고 싶을 때, 전용 헬퍼 없이 **배열을 직접 합쳐** `FieldError`에 넘긴다.

```ts
import { getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'

// 예: 비밀번호 필드에 Zod 에러 + 로그인 실패 시 서버 메시지
const passwordErrors = [
  ...getFieldErrors(errors.password),                              // 스키마 에러
  ...(serverErrorMessage ? [{ message: serverErrorMessage }] : []), // 서버 문자열 (선택)
]

<FieldError errors={passwordErrors} />
<Input error={hasFieldError(errors.password) || !!serverErrorMessage} ... />
```

- `getFieldErrors`는 `undefined`를 제외한 배열을 만들므로, 위처럼 spread로 합치면 빈/없는 에러가 자연히 빠진다. `features/account/ui/ResetPwForm.tsx`(비밀번호 불일치 수동 메시지 + 스키마 에러)가 같은 방식이다.
- 서버 에러만 단독으로 줄 때는 보통 `setError`만으로 충분하고, Zod 에러와 수동 문자열을 한 필드에 함께 쓸 때 위 패턴을 쓴다.

---

## 5. 전화번호·사업자번호

- **스키마:** 사용자 입력/표시 형식 기준 (하이픈 있든 없든 허용하는 regex 사용 가능).
- **API 전송:** 전송 직전에 훅/서비스에서 정규화. 전화번호는 `formatPhone.unformat()` 사용 (`@/shared/lib/format`). 사업자번호 등은 숫자만 추출 헬퍼로 통일한다.

스키마와 API 계약을 분리해 두는 현재 구조를 유지하는 것을 권장합니다.

---

## 6. 체크리스트 (신규/수정 시)

- [ ] `shared/lib/validation/` 적절한 파일에 스키마 + `z.infer` 타입 추가 (소비처는 `@/shared/lib/validation/auth` 등 **해당 파일**에서 import)
- [ ] `useForm`에 `zodResolver(스키마)` 적용
- [ ] 에러 표시: `getFieldErrors(errors.필드)`, `hasFieldError(errors.필드)` 패턴
- [ ] Controller 쓸 때도 에러는 `errors.필드` + `getFieldErrors` 사용
- [ ] 서버 에러는 `setError('필드', { type: 'manual', message })` 또는 필요 시 §4 수동 병합(배열 spread) 활용
- [ ] `<form noValidate>` 사용
- [ ] `<form>`에 **`onSubmit` 필수** (§2.5.1): 페이지=`handleSubmit`, 검색=`preventDefault`+검색, Popup=`preventDefault`만
- [ ] 페이지 제출 버튼: `disabled={!form.formState.isValid || isPending || ...}` (§2.5). Popup은 `confirmDisabled` 동일 패턴

---

## 7. 모바일 인증 필드 검증 (useMobileAuthFieldProps)와의 정합성

휴대폰 인증(인증번호 발송/확인)은 **폼 제출이 아닌 버튼 클릭 시점**에 검증이 필요하므로, 다음 방식으로 **같은 컨벤션**을 유지합니다.

| 항목 | 적용 |
|------|------|
| **검증 소스** | `shared/lib/validation/primitives.ts`의 `getPhoneDigits`, `validatePhoneFormat`만 사용 (Zod 스키마와 별도로, “발송 전” 검증용). import는 **`@/shared/lib/validation/primitives`**. |
| **에러 반영** | 폼 연동 모드에서는 `form.setError(phoneField, { type: 'manual', message })` 사용 → 가이드 §3(서버 에러를 필드에 반영)과 동일 패턴. |
| **에러 표시** | binding의 `error`에 `hasFieldError(errors[phoneField])` 사용 → fieldErrorUtils·`FieldError` 패턴과 동일. |
| **폼 스키마** | SignUpForm/FindIdForm 등은 `zodResolver(스키마)`로 폼 전체 검증(제출·onBlur). 휴대폰 필드는 스키마에 이미 포함(예: `signUpFormSchema.phoneNumber`, `findIdFormSchema.tel`). |
| **역할 분리** | Zod = 폼 라이프사이클(제출/블러) 검증. `validatePhoneFormat` = 인증 발송 버튼 클릭 시점 검증 후 `setError`. 전화 관련 헬퍼는 `primitives.ts`에 정의. |

따라서 `useMobileAuthFieldProps`는 Zod + react-hook-form + fieldErrorUtils 패턴과 함께 쓰도록 설계되어 있고, “발송 전 검증”만 `validatePhoneFormat` + `setError` 로 분리한다.

---

## 8. 참고 파일

- 스키마·타입: `src/shared/lib/validation/auth.ts` · `company.ts` · `primitives.ts` (**배럴 `index.ts` 없음** — 필요한 심볼이 정의된 파일에서 직접 import)
- 에러 헬퍼: `src/shared/lib/fieldErrorUtils.ts`
- 참고 구현: `src/features/auth/login/ui/LoginForm.tsx`, `src/features/auth/signup/ui/SignUpForm.tsx`, `src/features/auth/signup/ui/InviteEmailForm.tsx`, `src/features/account/ui/FindIdForm.tsx`, `src/features/account/ui/ResetPwForm.tsx`, `src/features/company/company-list/ui/CompanyForm.tsx` (companyFormSchema + zodResolver + fieldErrorUtils)
- Enter·`<form>` 제출 (§2.5.1): `InviteMemberPopup.tsx`, `MemberEditPopup.tsx`, `EventSearchForm.tsx`, `MemberSearchForm.tsx`, `SelectIdForm.tsx`
- 참고 구현 (복합 팝업): `src/features/event/event-list/form/useEventCreateEditForm.ts`, `form/ui/EventCreateEditPopup.tsx`, `form/ui/EventCreateEditForm.tsx`, `eventCreateEditSchema.ts`
- 일정·옵션 일정(현 구현 경로): §2.7·§2.8
- 모바일 인증 훅: `src/entities/auth/useMobileAuthFieldProps.ts` (`@/shared/lib/validation` + setError + hasFieldError)

---

## 9. PASSWORD_REQUIREMENTS (PasswordRequirements 컴포넌트)

`shared/lib/validation/primitives.ts`의 `PASSWORD_REQUIREMENTS` 배열(정본 — 배열·정규식 원문을 여기 복제하지 않는다)을 `PasswordRequirements` 컴포넌트에서 사용합니다 (`@/shared/lib/validation/primitives`로 import).

요건 4종 요약: 영문(대소문자 모두 허용) · 숫자 · 8~20자 · 특수문자(`PASSWORD_SPECIAL_CHARS_REGEX` 8종 `@$!%*#?&` — **스키마 `passwordSchema`와 체크리스트가 공유하는 단일 SSOT**, app `validation.ts`와 동일 집합).

> 함정: `id`가 `lowercase`/`uppercase`지만 실제 체크는 「영문 전체」/「특수문자」 — id 문자열로 의미를 추측하지 말 것.
