/**
 * 히어로 Lottie 1루프 진행률 기준 Confetti 버스트 타이밍.
 * AE/디자인에서 프레임 번호를 받으면 `ResultAuthMedia` 쪽을 프레임 기준으로 바꾸는 것을 권장.
 */
export const PARTICLE_BURST_AT_HERO_PROGRESS_LETTER = 0.52

/** Frecracker — 초반 스케일 키(약 t≈9~12 / op≈150) 근처 버스트 */
export const PARTICLE_BURST_AT_HERO_PROGRESS_FRECRACKER = 0.09

/** Hand(access) — 연출 초점에 맞춰 Letter와 동일 계열, AE 프레임 받으면 조정 */
export const PARTICLE_BURST_AT_HERO_PROGRESS_HAND = 0.25

/**
 * `public/lottie/*.json` 경로에 따라 버스트 시점(0~1 진행률).
 * R·A·P가 동일 `media` 객체를 공유하므로 판별은 반드시 `src` 문자열 기준.
 */
export const getParticleBurstAtHeroProgressForSrc = (heroJsonSrc: string): number => {
  if (heroJsonSrc.includes('Moggoji_Frecracker')) {
    return PARTICLE_BURST_AT_HERO_PROGRESS_FRECRACKER
  }
  if (heroJsonSrc.includes('Moggoji_hand')) {
    return PARTICLE_BURST_AT_HERO_PROGRESS_HAND
  }
  if (heroJsonSrc.includes('Moggoji_Letter')) {
    return PARTICLE_BURST_AT_HERO_PROGRESS_LETTER
  }
  return PARTICLE_BURST_AT_HERO_PROGRESS_LETTER
}
