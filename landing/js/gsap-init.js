/**
 * Landing GSAP breakpoint orchestrator
 * - PC: min-width 1025px → gsap-pc.js
 * - Mobile: max-width 1024px → gsap-mobile.js
 */
(() => {
  "use strict";

  const MOBILE_MAX_WIDTH = 1024;
  const mqMobile = window.matchMedia(`(max-width: ${MOBILE_MAX_WIDTH}px)`);
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let activeMode = null;

  const isGsapReady = () =>
    typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";

  const destroyAll = () => {
    window.LandingGsapPc?.destroy();
    window.LandingGsapMobile?.destroy();
    activeMode = null;
  };

  const syncGsapByBreakpoint = ({ forceModeChange = false } = {}) => {
    if (!isGsapReady()) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    if (prefersReducedMotion.matches) {
      destroyAll();
      return;
    }

    const nextMode = mqMobile.matches ? "mobile" : "pc";

    if (!forceModeChange && nextMode === activeMode) {
      if (nextMode === "pc") {
        window.LandingGsapPc?.refresh();
      } else {
        window.LandingGsapMobile?.refresh();
      }
      return;
    }

    destroyAll();

    if (nextMode === "mobile") {
      window.LandingGsapMobile?.init();
    } else {
      window.LandingGsapPc?.init({
        updateHeaderScrolled: window.__landingUpdateHeaderScrolled
      });
    }

    activeMode = nextMode;
    ScrollTrigger.refresh();
  };

  const init = () => {
    if (!isGsapReady()) {
      return;
    }

    window.scrollTo(0, 0);
    if (ScrollTrigger.clearScrollMemory) {
      ScrollTrigger.clearScrollMemory();
    }

    syncGsapByBreakpoint({ forceModeChange: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  mqMobile.addEventListener("change", () => {
    syncGsapByBreakpoint({ forceModeChange: true });
  });

  window.addEventListener(
    "resize",
    () => {
      syncGsapByBreakpoint();
    },
    { passive: true }
  );

  prefersReducedMotion.addEventListener("change", () => {
    syncGsapByBreakpoint({ forceModeChange: true });
  });
})();
