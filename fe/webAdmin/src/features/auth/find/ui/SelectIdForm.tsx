import { useNavigate } from '@tanstack/react-router'
import { format, parse } from 'date-fns'
import { Controller,FormProvider, useForm } from 'react-hook-form'

import { cn } from '@/shared/lib/utils'
import { useAccountRecoveryStore } from '@/shared/stores/accountRecoveryStore'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/field'
import { RadioGroup, RadioGroupItem } from '@/shared/ui/radio'
interface SelectIdFormData {
  /** 동일 이메일이 여러 regAt로 올 수 있어 index를 unique 식별자로 사용 */
  selectedIndex: string
}

/** regAt: YYYYMMDDHH24MISS → `yyyy.MM.dd HH:mm:ss` (가입 시점 표기) */
const formatJoinDate = (regAt: string | null | undefined): string => {
  if (!regAt) return ''
  const d = parse(regAt, 'yyyyMMddHHmmss', new Date())
  if (Number.isNaN(d.getTime())) return ''
  return format(d, 'yyyy.MM.dd HH:mm:ss')
}

export const SelectIdForm = () => {
  const navigate = useNavigate()
  const foundEmails = useAccountRecoveryStore((s) => s.foundEmails)
  const clear = useAccountRecoveryStore((s) => s.clear)

  const form = useForm<SelectIdFormData>({
    defaultValues: { selectedIndex: foundEmails.length === 0 ? '' : '0' },
  })

  // 찾은 이메일은 마스킹(@Masking(EMAIL))이라 다음 화면에 자동입력하지 않음 — 목록만 표시, 이동 시 정리
  const handleLogin = () => {
    clear()
    navigate({ to: '/', replace: true })
  }

  const handleResetPassword = () => {
    clear()
    navigate({ to: '/auth/find-pw', replace: true })
  }

  return (
    <div className="w-full flex flex-col justify-center items-center">
      <FormProvider {...form}>
        <form
          className="w-[416px] mt-10"
          noValidate
          onSubmit={(e) => e.preventDefault()}
        >
          <Controller
            name="selectedIndex"
            control={form.control}
            render={({ field }) => (
              <Field>
                <RadioGroup
                  value={field.value}
                  onValueChange={field.onChange}
                  className="flex flex-col gap-4"
                >
                  {foundEmails.map((item, index) => {
                    const indexValue = String(index)
                    const itemId = `found-email-${index}`
                    const isSelected = field.value === indexValue
                    const joinDate = formatJoinDate(item.regAt)
                    return (
                      <label
                        key={`${item.email}-${index}`}
                        htmlFor={itemId}
                        className={cn(
                          "relative rounded-md cursor-pointer box-border block bg-background",
                          "before:absolute before:inset-0 before:rounded-md before:pointer-events-none before:z-[1]",
                          isSelected
                            ? "before:border-2 before:border-primary-gradient"
                            : "before:border before:border-border",
                          "transition-all before:transition-all"
                        )}
                      >
                        <div className="relative z-[2] flex items-center gap-4 p-7">
                          <RadioGroupItem value={indexValue} id={itemId} />
                          <div className="flex flex-col gap-1">
                            <span className="text-body-1 text-foreground">{item.email}</span>
                            <span className="text-body-4 text-disabled-foreground">{joinDate}</span>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </RadioGroup>
              </Field>
            )}
          />
          <Button
            type="button"
            variant="default"
            size="lg"
            className="w-full mt-[60px]"
            onClick={handleLogin}
          >
            로그인하러 가기
          </Button>
          <Button
            type="button"
            variant="common"
            size="lg"
            className="w-full mt-4"
            onClick={handleResetPassword}
          >
            비밀번호 재설정하기
          </Button>
        </form>
      </FormProvider>
    </div>
  )
}
SelectIdForm.displayName = "SelectIdForm"
