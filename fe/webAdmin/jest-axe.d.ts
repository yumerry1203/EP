declare module 'jest-axe' {
  import type { AxeResults, RunOptions } from 'axe-core'

  export const axe: (
    container?: Element | null,
    options?: RunOptions
  ) => Promise<AxeResults>

  export const toHaveNoViolations: () => { pass: boolean; message: () => string }
}

declare global {
  namespace jest {
    interface Matchers<R> {
      toHaveNoViolations(): R
    }
  }
}
