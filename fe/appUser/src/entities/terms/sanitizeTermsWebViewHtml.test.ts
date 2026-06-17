import { sanitizeTermsWebViewHtml } from '@/entities/terms/sanitizeTermsWebViewHtml'
import { buildTermsDetailHtml } from '@/entities/terms/termsWebViewHtml'

describe('sanitizeTermsWebViewHtml', () => {
  it('script 태그(내용 포함)를 제거한다 — 대소문자·멀티라인 포함', () => {
    expect(sanitizeTermsWebViewHtml('<p>약관</p><script>alert(1)</script>')).toBe('<p>약관</p>')
    expect(sanitizeTermsWebViewHtml('<SCRIPT src="https://evil.com/x.js"></SCRIPT>')).toBe('')
    expect(sanitizeTermsWebViewHtml('<script>\nfetch("https://evil.com")\n</script>제1조')).toBe(
      '제1조'
    )
  })

  it('닫는 태그 없는 script 도 제거한다', () => {
    expect(sanitizeTermsWebViewHtml('<p>본문</p><script>steal()')).toBe('<p>본문</p>')
  })

  it('중첩 우회(<scr<script>ipt>)를 반복 패스로 무력화한다', () => {
    const out = sanitizeTermsWebViewHtml('<scr<script>ipt>alert(1)</scr</script>ipt>')
    expect(out).not.toMatch(/<script/i)
  })

  it('인라인 이벤트 핸들러 속성을 제거한다', () => {
    expect(sanitizeTermsWebViewHtml('<img src=x onerror="alert(1)">')).toBe('<img src=x>')
    expect(sanitizeTermsWebViewHtml("<div onclick='hack()'>내용</div>")).toBe('<div>내용</div>')
    expect(sanitizeTermsWebViewHtml('<body onload=evil()>')).toBe('<body>')
  })

  it('javascript:/vbscript: URL 을 무력화한다', () => {
    expect(sanitizeTermsWebViewHtml('<a href="javascript:alert(1)">링크</a>')).toBe(
      '<a href="">링크</a>'
    )
    expect(sanitizeTermsWebViewHtml('<a href="JaVaScRiPt:alert(1)">x</a>')).toBe('<a href="">x</a>')
  })

  it('iframe·object·embed·form·svg 블록을 제거한다', () => {
    expect(sanitizeTermsWebViewHtml('<iframe src="https://evil.com"></iframe>본문')).toBe('본문')
    expect(sanitizeTermsWebViewHtml('<object data="x"></object><embed src="y">')).toBe('')
    expect(sanitizeTermsWebViewHtml('<svg onload="alert(1)"><circle/></svg>OK')).toBe('OK')
  })

  it('약관 표시용 정상 마크업(h·p·표·리스트·strong)은 보존한다', () => {
    const normal =
      '<h1>제1장</h1><h2>제1조</h2><p>내용 <strong>강조</strong></p>' +
      '<ol><li>하나</li></ol><table><tr><th>구분</th><td>값</td></tr></table>'
    expect(sanitizeTermsWebViewHtml(normal)).toBe(normal)
  })

  it('null·undefined·공백은 빈 문자열', () => {
    expect(sanitizeTermsWebViewHtml(null)).toBe('')
    expect(sanitizeTermsWebViewHtml(undefined)).toBe('')
    expect(sanitizeTermsWebViewHtml('   ')).toBe('')
  })
})

describe('buildTermsDetailHtml (CSP 2층 방어)', () => {
  it('CSP meta(default-src none)가 head 에 포함된다', () => {
    const html = buildTermsDetailHtml('<p>내용</p>')
    expect(html).toContain('Content-Security-Policy')
    expect(html).toContain("default-src 'none'")
    expect(html).toContain('<p>내용</p>')
  })

  // F3 완화-금지 가드: regex sanitizer 단독은 우회 가능하므로 CSP 가 최종 백스톱이다.
  // script-src 추가/ default-src 완화 시 이 테스트가 깨져 회귀를 차단한다.
  it('script-src 를 허용하지 않는다 (CSP 완화 금지 가드)', () => {
    expect(buildTermsDetailHtml('<p>내용</p>')).not.toMatch(/script-src/i)
  })
})
