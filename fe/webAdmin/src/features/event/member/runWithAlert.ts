/** try/catch + 성공 alert — mutation 훅 공용 (member implicit shared) */
export const runWithAlert = async (
  fn: () => Promise<void>,
  alertFns: { success: (msg: string) => Promise<unknown> },
  opts: { successMsg: string }
): Promise<boolean> => {
  try {
    await fn()
    await alertFns.success(opts.successMsg)
    return true
  } catch {
    return false
  }
}
