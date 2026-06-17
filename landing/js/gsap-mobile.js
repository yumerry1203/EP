/**
 * Landing GSAP — Mobile only (max-width: 1024px)
 */
(() => {
  "use strict";

  let mobileContext = null;
  let destroyHeroMobileSequence = () => {};
  let destroySectionScrollReveals = () => {};

  const HERO_TEXT_LINE_SELECTOR =
    "#visual .text > h1 > span, #visual .text > p, #visual .text > a.btn-primary";

  const SECTION1_TARGET_SELECTOR =
    "#section1 .problems-wrap > h2, #section1 .problems-masonry .problems-card, #section1 .problems-masonry .problems-pill";

  const SECTION2_TARGET_SELECTOR =
    "#section2 .text > img, #section2 .text h2 .line-row, #section2 .text > strong";

  const SECTION5_TARGET_SELECTOR =
    "#section5 .text > h2, #section5 .text > p, #section5 .text ul li";

  const SECTION6_TARGET_SELECTOR =
    "#section6 .text > h2, #section6 ul li, #section6 .section-inner > p";

  const SECTION3_TARGET_SELECTOR =
    "#section3 .divice-pc .text > h2, #section3 .divice-pc .text > p, #section3 .divice-pc .device-wrap";

  const SECTION4_TARGET_SELECTOR =
    "#section4 .divice-mo .text > h2, #section4 .divice-mo .text > p, #section4 .divice-mo .device-wrap";

  const SECTION7_TARGET_SELECTOR =
    "#section7 .text > h2, #section7 .text .tags .tag, #section7 .app-store-buttons .store-button";

  const FOOTER_TARGET_SELECTOR =
    "footer .footer-col-group .footer-col, footer .info.mobile-only, footer .footer-bottom";

  const SECTION2_LINE_SELECTOR = "#section2 .text .line";

  const SECTION2_LINE_FROM = { width: 0, marginLeft: 0, marginRight: 0, opacity: 0.6 };

  const MOBILE_SECTION_REVEAL_TO = {
    y: 0,
    opacity: 1,
    duration: 0.62,
    ease: "power2.out",
    immediateRender: false
  };

  const MOBILE_SECTION_REVEAL_OVERLAP = "-=0.48";

  const MOBILE_SECTION5_6_REVEAL_TO = {
    y: 0,
    opacity: 1,
    duration: 0.7,
    ease: "power2.out",
    immediateRender: false
  };

  const MOBILE_SECTION5_6_REVEAL_OVERLAP = "-=0.42";

  const REVEAL_FROM = { y: 52, opacity: 0 };
  const REVEAL_TO = {
    y: 0,
    opacity: 1,
    duration: 1.65,
    ease: "power2.out",
    immediateRender: false
  };

  const RISE_DURATION = 1.35;
  const RISE_EASE = "power2.inOut";

  const getMobileHeroScale = () => {
    const visualImage = document.querySelector("#visual .visual-image");
    if (visualImage) {
      const raw = getComputedStyle(document.querySelector("#visual")).getPropertyValue("--hero-mobile-scale").trim();
      const parsed = parseFloat(raw);
      if (!Number.isNaN(parsed)) {
        return parsed;
      }
    }
    return Math.min(1, (window.innerWidth - 32) / 343);
  };

  const getScrollTriggerStart = (trigger, start) => {
    const temp = ScrollTrigger.create({
      trigger,
      start,
      end: start
    });
    const value = temp.start;
    temp.kill(false);
    return value;
  };

  const getSection1RevealTargets = (problemsWrap) => {
    const heading = problemsWrap.querySelector(":scope > h2");
    const masonryItems = gsap.utils.toArray(
      problemsWrap.querySelectorAll(".problems-masonry .problems-card, .problems-masonry .problems-pill")
    );

    masonryItems.sort((a, b) => {
      const rectA = a.getBoundingClientRect();
      const rectB = b.getBoundingClientRect();
      const topDiff = rectA.top - rectB.top;

      if (Math.abs(topDiff) > 8) {
        return topDiff;
      }

      return rectA.left - rectB.left;
    });

    return heading ? [heading, ...masonryItems] : masonryItems;
  };

  const addRevealSteps = (timeline, targets, revealTo = REVEAL_TO, overlap = "-=0.55") => {
    targets.forEach((target, index) => {
      timeline.fromTo(
        target,
        { ...REVEAL_FROM, immediateRender: false },
        { ...revealTo },
        index === 0 ? 0 : overlap
      );
    });
  };

  const addSection1RevealSteps = (timeline, targets) => {
    addRevealSteps(timeline, targets, MOBILE_SECTION_REVEAL_TO, MOBILE_SECTION_REVEAL_OVERLAP);
  };

  const getSection5RevealTargets = (section5) => {
    const text = section5?.querySelector(".text");
    if (!text) {
      return [];
    }

    return gsap.utils
      .toArray([text.querySelector("h2"), text.querySelector("p"), ...text.querySelectorAll("ul li")])
      .filter(Boolean);
  };

  const getSection6RevealTargets = (section6) => {
    if (!section6) {
      return [];
    }

    return gsap.utils
      .toArray([
        section6.querySelector(".text > h2"),
        ...section6.querySelectorAll("ul li"),
        section6.querySelector(".section-inner > p")
      ])
      .filter(Boolean);
  };

  const getSection7RevealTargets = (section7) => {
    if (!section7) {
      return [];
    }

    return gsap.utils
      .toArray([
        section7.querySelector(".text > h2"),
        ...section7.querySelectorAll(".text .tags .tag"),
        ...section7.querySelectorAll(".app-store-buttons .store-button")
      ])
      .filter(Boolean);
  };

  const getFooterRevealTargets = (footer) => {
    if (!footer) {
      return [];
    }

    return gsap.utils
      .toArray([
        ...footer.querySelectorAll(".footer-col-group .footer-col"),
        footer.querySelector(".info.mobile-only"),
        footer.querySelector(".footer-bottom")
      ])
      .filter(Boolean);
  };

  const getShowcasePanelRevealTargets = (panel) => {
    if (!panel) {
      return [];
    }

    return gsap.utils
      .toArray([
        panel.querySelector(".text > h2"),
        panel.querySelector(".text > p"),
        panel.querySelector(".device-wrap")
      ])
      .filter(Boolean);
  };

  const createShowcasePanelReveals = (panels, sectionId) => {
    return panels
      .map((panel, index) =>
        createPlayRevealTimeline({
          id: `mobile-${sectionId}-panel-${index + 1}-reveal`,
          trigger: panel,
          targets: getShowcasePanelRevealTargets(panel),
          revealTo: MOBILE_SECTION5_6_REVEAL_TO,
          overlap: MOBILE_SECTION5_6_REVEAL_OVERLAP
        })
      )
      .filter(Boolean);
  };

  const createPlayRevealTimeline = ({
    id,
    trigger,
    targets,
    revealTo = MOBILE_SECTION_REVEAL_TO,
    overlap = MOBILE_SECTION_REVEAL_OVERLAP
  }) => {
    if (!trigger || !targets.length) {
      return null;
    }

    gsap.set(targets, REVEAL_FROM);

    const timeline = gsap.timeline({
      scrollTrigger: {
        id,
        trigger,
        start: "top 88%",
        toggleActions: "play none none reverse",
        invalidateOnRefresh: true
      }
    });

    addRevealSteps(timeline, targets, revealTo, overlap);
    return timeline;
  };

  const addSection2LineDraw = (timeline, line, position = ">0.03") => {
    if (!line) {
      return;
    }

    timeline.fromTo(
      line,
      { ...SECTION2_LINE_FROM, immediateRender: false },
      {
        width: "5.6rem",
        marginLeft: "0.2rem",
        marginRight: "0.2rem",
        opacity: 1,
        duration: 0.32,
        ease: "power3.out"
      },
      position
    );
    timeline.to(
      line,
      {
        width: "5.9rem",
        duration: 0.06,
        ease: "power2.in"
      },
      ">"
    );
    timeline.to(
      line,
      {
        width: "5.6rem",
        duration: 0.18,
        ease: "elastic.out(1, 0.78)"
      },
      ">"
    );
  };

  const addSection2RevealSteps = (timeline, section2Text) => {
    const section2Img = section2Text.querySelector(":scope > img");
    const section2LineRows = gsap.utils.toArray(section2Text.querySelectorAll("h2 .line-row"));
    const section2Strong = section2Text.querySelector(":scope > strong");
    const section2Line = section2Text.querySelector(".line");

    if (!section2Img || !section2LineRows.length || !section2Strong) {
      return 0;
    }

    gsap.set([section2Img, ...section2LineRows, section2Strong], REVEAL_FROM);
    if (section2Line) {
      gsap.set(section2Line, SECTION2_LINE_FROM);
    }

    addRevealSteps(timeline, [section2Img, ...section2LineRows], MOBILE_SECTION_REVEAL_TO, MOBILE_SECTION_REVEAL_OVERLAP);
    addSection2LineDraw(timeline, section2Line);
    timeline.fromTo(
      section2Strong,
      { ...REVEAL_FROM, immediateRender: false },
      { ...MOBILE_SECTION_REVEAL_TO },
      ">0.04"
    );

    return section2LineRows.length + 2 + (section2Line ? 3 : 0);
  };

  const setupSectionScrollReveals = () => {
    const section1 = document.querySelector("#section1");
    const section2 = document.querySelector("#section2");
    const problemsWrap = section1?.querySelector(".problems-wrap");
    const section2Text = section2?.querySelector(".text");

    let section1Timeline = null;
    let section2Timeline = null;
    let section5Timeline = null;
    let section6Timeline = null;
    let section7Timeline = null;
    let footerTimeline = null;
    let section3Timelines = [];
    let section4Timelines = [];

    const killShowcasePanelReveals = (timelines, sectionId) => {
      timelines.forEach((timeline, index) => {
        ScrollTrigger.getById(`mobile-${sectionId}-panel-${index + 1}-reveal`)?.kill();
        timeline?.kill();
      });
    };

    const buildReveals = () => {
      ScrollTrigger.getById("mobile-section1-reveal")?.kill();
      ScrollTrigger.getById("mobile-section2-reveal")?.kill();
      ScrollTrigger.getById("mobile-section5-reveal")?.kill();
      ScrollTrigger.getById("mobile-section6-reveal")?.kill();
      ScrollTrigger.getById("mobile-section7-reveal")?.kill();
      ScrollTrigger.getById("mobile-footer-reveal")?.kill();
      killShowcasePanelReveals(section3Timelines, "section3");
      killShowcasePanelReveals(section4Timelines, "section4");
      section1Timeline?.kill();
      section2Timeline?.kill();
      section5Timeline?.kill();
      section6Timeline?.kill();
      section7Timeline?.kill();
      footerTimeline?.kill();
      section3Timelines = [];
      section4Timelines = [];

      if (section1 && problemsWrap) {
        const section1Targets = getSection1RevealTargets(problemsWrap);
        if (section1Targets.length) {
          gsap.set(section1Targets, REVEAL_FROM);

          section1Timeline = gsap.timeline({
            scrollTrigger: {
              id: "mobile-section1-reveal",
              trigger: problemsWrap,
              start: "top 88%",
              toggleActions: "play none none reverse",
              invalidateOnRefresh: true
            }
          });

          addSection1RevealSteps(section1Timeline, section1Targets);
        }
      }

      if (section2Text) {
        const section2Img = section2Text.querySelector(":scope > img");
        const section2LineRows = gsap.utils.toArray(section2Text.querySelectorAll("h2 .line-row"));
        const section2Strong = section2Text.querySelector(":scope > strong");

        if (section2Img && section2LineRows.length && section2Strong) {
          const section2Line = section2Text.querySelector(".line");

          section2Timeline = gsap.timeline({
            scrollTrigger: {
              id: "mobile-section2-reveal",
              trigger: section2Text,
              start: "top 88%",
              toggleActions: "play none none reverse",
              invalidateOnRefresh: true
            }
          });

          addSection2RevealSteps(section2Timeline, section2Text);
        }
      }

      const section5 = document.querySelector("#section5");
      section5Timeline = createPlayRevealTimeline({
        id: "mobile-section5-reveal",
        trigger: section5,
        targets: getSection5RevealTargets(section5),
        revealTo: MOBILE_SECTION5_6_REVEAL_TO,
        overlap: MOBILE_SECTION5_6_REVEAL_OVERLAP
      });

      const section3 = document.querySelector("#section3");
      section3Timelines = createShowcasePanelReveals(
        gsap.utils.toArray(section3?.querySelectorAll(".divice-pc") ?? []),
        "section3"
      );

      const section4 = document.querySelector("#section4");
      section4Timelines = createShowcasePanelReveals(
        gsap.utils.toArray(section4?.querySelectorAll(".divice-mo") ?? []),
        "section4"
      );

      const section6 = document.querySelector("#section6");
      section6Timeline = createPlayRevealTimeline({
        id: "mobile-section6-reveal",
        trigger: section6,
        targets: getSection6RevealTargets(section6),
        revealTo: MOBILE_SECTION5_6_REVEAL_TO,
        overlap: MOBILE_SECTION5_6_REVEAL_OVERLAP
      });

      const section7 = document.querySelector("#section7");
      section7Timeline = createPlayRevealTimeline({
        id: "mobile-section7-reveal",
        trigger: section7,
        targets: getSection7RevealTargets(section7)
      });

      const footer = document.querySelector("footer");
      footerTimeline = createPlayRevealTimeline({
        id: "mobile-footer-reveal",
        trigger: footer,
        targets: getFooterRevealTargets(footer)
      });
    };

    gsap.set(SECTION1_TARGET_SELECTOR, REVEAL_FROM);
    gsap.set(SECTION2_TARGET_SELECTOR, REVEAL_FROM);
    gsap.set(SECTION5_TARGET_SELECTOR, REVEAL_FROM);
    gsap.set(SECTION3_TARGET_SELECTOR, REVEAL_FROM);
    gsap.set(SECTION4_TARGET_SELECTOR, REVEAL_FROM);
    gsap.set(SECTION6_TARGET_SELECTOR, REVEAL_FROM);
    gsap.set(SECTION7_TARGET_SELECTOR, REVEAL_FROM);
    gsap.set(FOOTER_TARGET_SELECTOR, REVEAL_FROM);
    gsap.set(SECTION2_LINE_SELECTOR, SECTION2_LINE_FROM);

    requestAnimationFrame(() => {
      requestAnimationFrame(buildReveals);
    });

    return () => {
      ScrollTrigger.getById("mobile-section1-reveal")?.kill();
      ScrollTrigger.getById("mobile-section2-reveal")?.kill();
      ScrollTrigger.getById("mobile-section5-reveal")?.kill();
      ScrollTrigger.getById("mobile-section6-reveal")?.kill();
      ScrollTrigger.getById("mobile-section7-reveal")?.kill();
      ScrollTrigger.getById("mobile-footer-reveal")?.kill();
      killShowcasePanelReveals(section3Timelines, "section3");
      killShowcasePanelReveals(section4Timelines, "section4");
      section1Timeline?.kill();
      section2Timeline?.kill();
      section5Timeline?.kill();
      section6Timeline?.kill();
      section7Timeline?.kill();
      footerTimeline?.kill();
      section1Timeline = null;
      section2Timeline = null;
      section5Timeline = null;
      section6Timeline = null;
      section7Timeline = null;
      footerTimeline = null;
      section3Timelines = [];
      section4Timelines = [];
      gsap.set(SECTION1_TARGET_SELECTOR, { clearProps: "opacity,transform" });
      gsap.set(SECTION2_TARGET_SELECTOR, { clearProps: "opacity,transform" });
      gsap.set(SECTION5_TARGET_SELECTOR, { clearProps: "opacity,transform" });
      gsap.set(SECTION3_TARGET_SELECTOR, { clearProps: "opacity,transform" });
      gsap.set(SECTION4_TARGET_SELECTOR, { clearProps: "opacity,transform" });
      gsap.set(SECTION6_TARGET_SELECTOR, { clearProps: "opacity,transform" });
      gsap.set(SECTION7_TARGET_SELECTOR, { clearProps: "opacity,transform" });
      gsap.set(FOOTER_TARGET_SELECTOR, { clearProps: "opacity,transform" });
      gsap.set(SECTION2_LINE_SELECTOR, { clearProps: "opacity,transform,width,marginLeft,marginRight" });
    };
  };

  /**  컨테이너 중심 기준 spread 좌표 */
  const getMobileCollageSpreadLayout = (visualImage) => {
    const w = visualImage.offsetWidth || 343;
    const h = visualImage.offsetHeight || 280;

    return {
      sample: { x: 0, y: h * 0.2 + 70 },
      main1: { x: w * 0.2, y: h * 0.065 + 100 },
      main2: { x: -w * 0.12, y: h * -0.079 - 160 },
      main4: { x: w * 0.3, y: h * -0.01 - 250 },
      main5: { x: -w * 0.4, y: h * -0.05 }
    };
  };

  const getMobileCursorClickOffset = (main3, visualImage) => {
    const cardWidth = main3?.offsetWidth || visualImage.offsetWidth * 0.5;
    return {
      x: cardWidth * 0.378,
      y: cardWidth * 0.217
    };
  };

  const setupHeroMobileSequence = () => {
    const hero = document.querySelector("#visual");
    const textBlock = hero?.querySelector(".text");
    const visualImage = hero?.querySelector(".visual-image");
    if (!hero || !textBlock || !visualImage) {
      return () => {};
    }

    const collageItem = (partial) =>
      hero.querySelector(`.hero-collage-item[src*="${partial}"]`);
    const main3 = collageItem("img_main_3");
    const sample = hero.querySelector('.hero-collage-item[src$="img_main.png"]');
    const main1 = collageItem("img_main_1");
    const main2 = collageItem("img_main_2");
    const main4 = collageItem("img_main_4");
    const main5 = collageItem("img_main_5");
    const cursor = hero.querySelector(".hero-collage-cursor");

    if (!main3 || !sample || !main1 || !main2 || !main4 || !main5 || !cursor) {
      return () => {};
    }

    const textLines = gsap.utils.toArray(HERO_TEXT_LINE_SELECTOR);
    if (!textLines.length) {
      return () => {};
    }

    const shouldPlayIntro = window.scrollY <= 80;
    const collageCenter = { xPercent: -50, yPercent: -50, transformOrigin: "50% 50%" };
    const MOBILE_MAIN3_REST_Y = -90;
    const popOrder = [
      { el: sample, key: "sample" },
      { el: main1, key: "main1" },
      { el: main2, key: "main2" },
      { el: main4, key: "main4" },
      { el: main5, key: "main5" }
    ];

    const setPopItemState = (layout, { visible = false } = {}) => {
      popOrder.forEach(({ el, key }) => {
        const pos = layout[key];
        gsap.set(el, {
          ...collageCenter,
          x: pos.x,
          y: pos.y,
          opacity: visible ? 1 : 0,
          scale: visible ? 1 : 0.55,
          autoAlpha: visible ? 1 : 0
        });
      });
    };
    let introTimeline = null;
    let scrollLockCleanup = null;

    const lockScroll = () => {
      document.body.classList.add("is-hero-intro-lock");
      const preventScroll = (event) => {
        event.preventDefault();
      };
      const options = { passive: false };
      window.addEventListener("wheel", preventScroll, options);
      window.addEventListener("touchmove", preventScroll, options);
      scrollLockCleanup = () => {
        document.body.classList.remove("is-hero-intro-lock");
        window.removeEventListener("wheel", preventScroll, options);
        window.removeEventListener("touchmove", preventScroll, options);
        scrollLockCleanup = null;
      };
    };

    const unlockScroll = () => {
      scrollLockCleanup?.();
    };

    const getMain3RiseDistance = () => {
      const visualH = visualImage.offsetHeight || 280;
      return Math.max(visualH * 0.58, 220 * getMobileHeroScale());
    };

    /** Figma 686-5538 — 텍스트 최종 위치 (히어로 영역 상단 기준) */
    const MOBILE_TEXT_FINAL_TOP_RATIO = 0.12;

    const getMobileHeroAreaHeight = () => {
      const headerPx =
        parseFloat(getComputedStyle(document.documentElement).fontSize) * 5.6 || 56;
      return window.innerHeight - headerPx;
    };

    const getTextRiseDistance = () => {
      const sectionInner = hero.querySelector(".section-inner");
      const areaH = sectionInner?.offsetHeight || getMobileHeroAreaHeight();
      const textH = textBlock.offsetHeight;

      if (!textH) {
        return areaH * 0.28;
      }

      const startCenterY = areaH * 0.5;
      const endCenterY = areaH * MOBILE_TEXT_FINAL_TOP_RATIO + textH * 0.5;
      return Math.max(startCenterY - endCenterY, 40);
    };

    const setInitialState = () => {
      const riseDistance = getMain3RiseDistance();
      const layout = getMobileCollageSpreadLayout(visualImage);

      gsap.set(textBlock, { y: 0 });
      gsap.set(textLines, { y: 36, opacity: 0 });
      gsap.set(textLines[textLines.length - 1], { y: 24 });

      gsap.set(main3, {
        ...collageCenter,
        x: 0,
        y: riseDistance,
        opacity: 0,
        scale: 0.94,
        autoAlpha: 0
      });

      setPopItemState(layout, { visible: false });

      gsap.set(cursor, {
        ...collageCenter,
        opacity: 0,
        autoAlpha: 0,
        scale: 0.92,
        rotation: -8
      });
    };

    const setFinalState = () => {
      const layout = getMobileCollageSpreadLayout(visualImage);
      const textRise = getTextRiseDistance();

      gsap.set(textBlock, { y: -textRise });
      gsap.set(textLines, { clearProps: "opacity,transform" });
      gsap.set(main3, {
        ...collageCenter,
        x: 0,
        y: MOBILE_MAIN3_REST_Y,
        opacity: 1,
        scale: 1,
        autoAlpha: 1
      });
      setPopItemState(layout, { visible: true });
      gsap.set(cursor, { ...collageCenter, opacity: 0, autoAlpha: 0 });
    };

    const addCursorClickMotion = (timeline) => {
      timeline
        .add(() => {
          const clickPos = getMobileCursorClickOffset(main3, visualImage);
          gsap.set(cursor, {
            ...collageCenter,
            x: clickPos.x,
            y: clickPos.y + MOBILE_MAIN3_REST_Y,
            opacity: 0,
            scale: 0.92,
            rotation: -8,
            autoAlpha: 0
          });
        })
        .to(cursor, {
          autoAlpha: 1,
          opacity: 1,
          rotation: 0,
          scale: 1,
          duration: 0.55,
          ease: "power2.out"
        })
        .to(cursor, {
          scale: 0.8,
          duration: 0.14,
          ease: "power1.inOut"
        })
        .to(
          main3,
          {
            scale: 0.97,
            duration: 0.14,
            ease: "power1.inOut"
          },
          "<"
        )
        .to(cursor, {
          scale: 1,
          duration: 0.2,
          ease: "power2.out"
        })
        .to(
          main3,
          {
            scale: 1,
            duration: 0.2,
            ease: "back.out(2.2)"
          },
          "<"
        );
    };

    const addPopInSequence = (timeline) => {
      const layout = getMobileCollageSpreadLayout(visualImage);

      popOrder.forEach(({ el, key }, index) => {
        const pos = layout[key];
        timeline.fromTo(
          el,
          {
            ...collageCenter,
            x: pos.x,
            y: pos.y,
            scale: 0.55,
            opacity: 0,
            autoAlpha: 0
          },
          {
            x: pos.x,
            y: pos.y,
            scale: 1,
            opacity: 1,
            autoAlpha: 1,
            duration: 0.48,
            ease: "back.out(2.4)"
          },
          index === 0 ? "pop" : `pop+=${index * 0.14}`
        );
      });
    };

    const playIntro = () => {
      if (!shouldPlayIntro) {
        setFinalState();
        return;
      }

      setInitialState();
      lockScroll();

      const textRise = getTextRiseDistance();

      introTimeline = gsap.timeline({
        onComplete: () => {
          unlockScroll();
          gsap.set(textLines, { clearProps: "opacity,transform" });
        }
      });

      introTimeline
        .to(textLines, {
          y: 0,
          opacity: 1,
          duration: 0.78,
          stagger: 0.16,
          ease: "power3.out"
        })
        .to({}, { duration: 0.2 })
        .to(
          textBlock,
          {
            y: -textRise,
            duration: RISE_DURATION,
            ease: RISE_EASE
          },
          "rise"
        )
        .to(
          main3,
          {
            y: MOBILE_MAIN3_REST_Y,
            opacity: 1,
            scale: 1,
            autoAlpha: 1,
            duration: RISE_DURATION,
            ease: RISE_EASE
          },
          "rise"
        );

      addCursorClickMotion(introTimeline);
      introTimeline.to(cursor, { autoAlpha: 0, duration: 0.2, ease: "power2.out" });
      addPopInSequence(introTimeline);

      introTimeline.to({}, { duration: 0.15 });
    };

    gsap.set(textLines, { opacity: 0 });

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        requestAnimationFrame(playIntro);
      });
    } else {
      requestAnimationFrame(() => requestAnimationFrame(playIntro));
    }

    return () => {
      if (introTimeline) {
        introTimeline.kill();
        introTimeline = null;
      }
      unlockScroll();
      gsap.set([textBlock, textLines, main3, cursor, ...popOrder.map(({ el }) => el)], { clearProps: "all" });
    };
  };

  window.LandingGsapMobile = {
    init() {
      this.destroy();
      mobileContext = gsap.context(() => {
        destroyHeroMobileSequence = setupHeroMobileSequence();
        destroySectionScrollReveals = setupSectionScrollReveals();
      });
    },

    refresh() {
      ScrollTrigger.refresh();
    },

    destroy() {
      destroyHeroMobileSequence();
      destroyHeroMobileSequence = () => {};
      destroySectionScrollReveals();
      destroySectionScrollReveals = () => {};
      if (mobileContext) {
        mobileContext.revert();
        mobileContext = null;
      }
    }
  };
})();
