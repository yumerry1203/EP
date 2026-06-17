import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { WebView } from 'react-native-webview'

import { sanitizeTermsWebViewHtml } from '@/entities/terms/sanitizeTermsWebViewHtml'
import { buildTermsDetailHtml, stripLeadingTitleH1 } from '@/entities/terms/termsWebViewHtml'
import { cn } from '@/shared/lib/utils'

/**
 * autoHeight: 본문 scrollHeight 를 RN 으로 전달해 WebView 높이를 콘텐츠에 맞춤.
 * Android WebView 는 injectedJavaScript 실행 시점에 이미 load 가 끝나 `load` 이벤트가
 * 발화하지 않을 수 있어 readyState 분기 + DOMContentLoaded 를 함께 둔다. (h>0 만 전송)
 */
const HEIGHT_REPORT_SCRIPT = `
  (function () {
    var report = function () {
      var h = document.body.scrollHeight;
      if (h > 0) window.ReactNativeWebView.postMessage(String(h));
    };
    if (document.readyState === 'complete') {
      report();
    } else {
      window.addEventListener('load', report);
      document.addEventListener('DOMContentLoaded', report);
    }
    if (window.ResizeObserver) { new ResizeObserver(report).observe(document.body); }
  })();
  true;
`

export interface TermsHtmlViewProps {
  /** 약관 본문 HTML (서버 content 그대로) */
  htmlContent: string
  /** 컨테이너 추가 className */
  className?: string
  /**
   * true 면 콘텐츠 높이에 맞춰 자동 높이 + 내부 스크롤 비활성 (부모 ScrollView 안에 임베드용).
   * 기본 false 면 `flex-1` + WebView 내부 스크롤 (풀스크린 단독 화면용).
   */
  autoHeight?: boolean
}

/**
 * 약관 본문 HTML 을 WebView 로 렌더링하는 순수 프리미티브.
 * 헤더·SafeArea 없이 본문만 담당한다.
 *
 * 사용처: auth `TermsDetailScreen`(회원가입·재동의 — 풀스크린, 기본 모드),
 *   settings `TermsDocumentPage`(약관·개인정보 — 버전박스/사업자정보와 함께 스크롤, autoHeight).
 */
/**
 * XSS 방어 3층 — 초기 문서(about:/data:) 외 네비게이션 차단.
 * 약관 본문 링크로 외부 페이지(피싱·exfil)에 나가지 못하게 한다.
 */
const blockHttpNavigation = (request: { url: string }): boolean => !/^https?:/i.test(request.url)

export const TermsHtmlView = ({ htmlContent, className, autoHeight = false }: TermsHtmlViewProps) => {
  // htmlContent 가 바뀌지 않는 한 같은 html 문자열을 유지해 WebView 불필요 재로드 방지.
  // sanitize(1층) → CSP(2층, buildTermsDetailHtml) → 네비 차단(3층) — Stored XSS 3중 방어.
  const html = useMemo(
    () => buildTermsDetailHtml(stripLeadingTitleH1(sanitizeTermsWebViewHtml(htmlContent))),
    [htmlContent],
  )
  const [contentHeight, setContentHeight] = useState(0)

  if (autoHeight) {
    // 높이 측정 전에는 1dp + opacity 0 으로 숨겨 레이아웃 flash 방지 (측정되면 실제 높이로 표시)
    const measured = contentHeight > 0
    return (
      <View className={className} style={{ height: measured ? contentHeight : 1, opacity: measured ? 1 : 0 }}>
        <WebView
          originWhitelist={['about:*', 'data:*']}
          onShouldStartLoadWithRequest={blockHttpNavigation}
          source={{ html }}
          style={{ flex: 1, backgroundColor: 'transparent' }}
          scrollEnabled={false}
          injectedJavaScript={HEIGHT_REPORT_SCRIPT}
          onMessage={(event) => {
            const next = Number(event.nativeEvent.data)
            if (!Number.isNaN(next) && next > 0) setContentHeight(next)
          }}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
        />
      </View>
    )
  }

  return (
    <View className={cn('flex-1', className)}>
      <WebView
        originWhitelist={['about:*', 'data:*']}
        onShouldStartLoadWithRequest={blockHttpNavigation}
        source={{ html }}
        style={{ flex: 1, backgroundColor: 'transparent' }}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      />
    </View>
  )
}

TermsHtmlView.displayName = 'TermsHtmlView'
