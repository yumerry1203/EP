import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

/** 루트 로그인 경로(가드는 `?redirect=` 를 붙일 수 있음) */
export const expectLoginRoot = async (
  page: Page,
  options?: { timeout?: number },
): Promise<void> => {
  await expect(page).toHaveURL((url) => new URL(url).pathname === '/', options)
}
