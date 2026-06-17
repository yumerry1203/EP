import { useState } from 'react'

import { onboardingAnalytics } from './onboarding.analytics'
import { ONBOARDING_SLIDES } from './onboarding.constants'

interface UseOnboardingParams {
  onComplete?: () => void
}

export const useOnboarding = ({ onComplete }: UseOnboardingParams = {}) => {
  const [currentIndex, setCurrentIndex] = useState(0)

  const isLastSlide = currentIndex === ONBOARDING_SLIDES.length - 1
  const currentSlide = ONBOARDING_SLIDES[currentIndex]

  const completeOnboarding = () => {
    onboardingAnalytics.complete()
    onComplete?.()
  }

  const handleNext = () => {
    onboardingAnalytics.tapNext({
      slideId: currentSlide.id,
      index: currentIndex,
    })

    if (isLastSlide) {
      completeOnboarding()
      return
    }
    setCurrentIndex((prev) => prev + 1)
  }

  const handleChangeIndex = (index: number) => {
    const min = 0
    const max = ONBOARDING_SLIDES.length - 1
    const nextIndex = Math.min(Math.max(index, min), max)
    setCurrentIndex(nextIndex)
  }

  const handleSkip = () => {
    onboardingAnalytics.tapSkip({ index: currentIndex })
    completeOnboarding()
  }

  return {
    slides: ONBOARDING_SLIDES,
    currentIndex,
    currentSlide,
    isLastSlide,
    handleChangeIndex,
    handleNext,
    handleSkip,
  }
}
