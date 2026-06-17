// env.ts가 process.env를 사용하므로 Jest에서 기본값 설정
process.env.VITE_API_BASE_URL = process.env.VITE_API_BASE_URL || 'http://localhost:9999'
process.env.VITE_APP_PLATFORM = process.env.VITE_APP_PLATFORM || 'web'

const { afterEach } = require('@jest/globals')
const { cleanup } = require('@testing-library/react')
const matchers = require('@testing-library/jest-dom/matchers')
const { expect } = require('@jest/globals')

expect.extend(matchers)

const mockFn = () => {}
globalThis.ResizeObserver = class ResizeObserver {
  observe = mockFn
  unobserve = mockFn
  disconnect = mockFn
}
Element.prototype.scrollIntoView = mockFn

afterEach(() => {
  cleanup()
})
