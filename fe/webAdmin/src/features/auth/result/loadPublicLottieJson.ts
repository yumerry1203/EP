const cache = new Map<string, unknown>()

/** `public/` 기준 Lottie JSON — 동일 URL은 캐시해 중복 fetch 방지 */
export const loadPublicLottieJson = async (src: string): Promise<unknown> => {
  if (cache.has(src)) {
    return cache.get(src) as unknown
  }
  const r = await fetch(src)
  if (!r.ok) throw new Error(String(r.status))
  const data: unknown = await r.json()
  cache.set(src, data)
  return data
}
