/** (app) 탭 네비게이터의 4개 탭 이름 */
export type AppTabName = 'events' | 'today' | 'noti' | 'myinfo'

/**
 * 탭별로 현재 포커스된 (중첩) 라우트명에 따라 바텀 탭바를 숨길지 결정한다.
 *
 * `app/(app)/_layout.tsx` 의 각 `Tabs.Screen` options 에서
 * `getFocusedRouteNameFromRoute(route)` 결과를 넘겨 호출한다. 결과가 `true` 면
 * 해당 탭 화면에서 `tabBarStyle: { display: 'none' }` 을 선언적으로 적용한다.
 *
 * 선언적으로 숨기는 이유: `useFocusEffect` 로 push 전환 *후* 명령형으로 숨기면
 * 슬라이드-인 동안 탭바가 남아 있다가 사라지며 "늦은 팝"이 보인다. 전환
 * *전*(네비게이션 상태 변경 시점)에 선언적으로 숨기면 잔상이 없다.
 *
 * Expo Router 는 중간 `_layout` 이 없는 경로를 하나의 네비게이터로 평탄화하므로
 * events/today 의 깊은 화면(checkin 등)도 단일 레벨 `focusedRouteName` 으로
 * 식별된다. 예) events 탭의 인원 체크 라우트명 =
 * `[id]/schedule/[scheduleId]/detail/[detailId]/checkin`.
 *
 * ── 탭바 = `position:absolute` (단일 출처 predicate) ──
 * 탭바는 `getAppTabBarStyle`(theme.ts)에서 `position:absolute` 로 씬 위에 떠 있어
 * 레이아웃 높이를 점유하지 않는다. 덕분에 숨김/표시에 리레이아웃 갭이 없다(전환 시
 * 하단 회색 깜빡임 제거). 대신 탭바가 *유지되는* 화면은 떠 있는 탭바에 콘텐츠가
 * 가리지 않도록 하단 패딩이 필요한데, 이 패딩도 **이 함수 하나로** 갈린다:
 * 각 탭 스택 `app/(app)/<tab>/_layout.tsx` 가
 * `contentStyle.paddingBottom = shouldHideAppTabBar(tab, route.name) ? 0 : useAppTabBarHeight()`
 * 로 적용한다(탭바 보임=패딩, 숨김=0=full height). 즉 **표시·패딩 모두 이 predicate가 정본**.
 *
 * ── 새 풀스크린(탭바 숨김) 화면 추가법 ──
 * - 대부분의 새 화면은 탭바 보임이 기본 → 라우트 파일만 만들면 패딩·표시 자동.
 * - 풀스크린(탭바 숨김)으로 만들려면:
 *   · **myinfo** 하위면 자동(index 외 전부 숨김) — 코드 변경 불필요.
 *   · **events/today/noti** 하위면 아래 해당 `case` 에 라우트 조건 1줄 추가.
 * - 금지: 화면에 수동 `paddingBottom` 추가(_layout 가 자동 → 이중 패딩), `_layout`
 *   직접 수정, 화면에서 명령형 `setOptions`/`useHideTabBar`(제거됨).
 *
 * @param tabName 탭 이름
 * @param focusedRouteName `getFocusedRouteNameFromRoute(route)` 또는 스택 `_layout`
 *   의 `route.name`. 둘은 같은 평탄화 라우트명을 준다. 초기 진입(네비게이션 상태
 *   미초기화) 시 `undefined` — 첫 화면으로 간주해 탭바 유지.
 */
export const shouldHideAppTabBar = (
  tabName: AppTabName,
  focusedRouteName: string | undefined,
): boolean => {
  const isCheckIn = focusedRouteName?.endsWith('/checkin') ?? false

  switch (tabName) {
    case 'events':
      // 인원 체크(운영자 전용 풀스크린)만 숨김. 일정 상세·지도·코스는 탭바 유지.
      return isCheckIn
    case 'today':
      // 교통 배차 스택 전체 + 미러 인원 체크만 숨김.
      return focusedRouteName === 'transport' || isCheckIn
    case 'myinfo':
      // index(내정보 메인) 외 모든 하위 화면에서 숨김.
      return focusedRouteName != null && focusedRouteName !== 'index'
    case 'noti':
      return false
  }
}
