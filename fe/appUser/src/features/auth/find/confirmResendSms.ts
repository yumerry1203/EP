import { useAlertStore } from '@/shared/stores/alertStore'

/**
 * 인증번호 재전송 확인 팝업 (아이디 찾기 · 비밀번호 찾기 공용).
 * - 문구는 기획서 정본 (알림톡 / 모꼬지 채널)
 * - 확인("재전송") 시 `true`, 취소 시 `false`
 *
 * 회원가입(SignUpPage) · 전화번호 변경(phone-change) 은 안내 문구가 달라 별도 유지한다.
 */
export const confirmResendSms = (): Promise<boolean> =>
  useAlertStore.getState().showConfirm({
    title: '인증번호를 재전송하시겠습니까?',
    description: '인증번호 알림톡이 오지 않을 경우,\n모꼬지 채널이 차단되어 있는지 확인해 주세요.',
    cancelText: '취소',
    confirmText: '재전송',
  })
