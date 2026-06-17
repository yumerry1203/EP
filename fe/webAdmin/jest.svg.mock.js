/**
 * Jest SVG mock — Vite `svgr` 가 `.svg` 를 React 컴포넌트로 변환하는 것을 테스트 환경에서 대체.
 * default · ReactComponent · named import 모두 동일한 더미 컴포넌트를 반환한다.
 */
const React = require('react')

const SvgMock = React.forwardRef((props, ref) => React.createElement('svg', { ref, ...props }))
SvgMock.displayName = 'SvgMock'

module.exports = SvgMock
module.exports.default = SvgMock
module.exports.ReactComponent = SvgMock
