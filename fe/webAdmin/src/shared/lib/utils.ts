import { type ClassValue, clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * 커스텀 Tailwind 클래스를 인식하도록 확장된 twMerge
 */
const customTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        // Title classes
        'text-title-1',
        'text-title-2',
        'text-title-3',
        'text-title-4',
        'text-title-5',
        'text-title-6',
        'text-title-7',
        'text-title-8',
        // Body classes
        'text-body-1',
        'text-body-2',
        'text-body-3',
        'text-body-4',
        'text-body-5',
        'text-body-6',
        'text-body-7',
        'text-body-8',
      ],
    },
  },
})

/**
 * Tailwind CSS 클래스 병합 유틸리티
 */
export const cn = (...inputs: ClassValue[]) => customTwMerge(clsx(inputs))

/**
 * 디바운스 (cancel() 메서드 포함)
 */
export const debounce = <T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) & { cancel: () => void } => {
  let timeout: number | null = null

  const debounced = (...args: Parameters<T>) => {
    const later = () => {
      timeout = null
      func(...args)
    }
    if (timeout) clearTimeout(timeout)
    timeout = window.setTimeout(later, wait)
  }

  debounced.cancel = () => {
    if (timeout) {
      clearTimeout(timeout)
      timeout = null
    }
  }

  return debounced
}
