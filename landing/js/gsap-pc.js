/**
 * Landing GSAP — PC only (min-width: 1025px)
 */
(() => {
  "use strict";

  let section5LoopTween = null;
  let section5LoopDelay = null;
  let section5LoopPaused = false;
  let destroySection5Loop = () => {};
  let destroyHeroSequence = () => {};
  let reconcileSection2ScrollState = null;
  let reconcileShowcaseScrollState = null;
  let showcaseControllers = [];
  let releaseHeroScrollLock = () => {};
  let abortHeroIntro = () => {};

  const getScrollTriggerPosition = (st, key) => {
    const value = st?.[key];
    return typeof value === "function" ? value() : value;
  };
  const ANCHOR_SCROLL_TRIGGERS = {
    section1: "section1-anchor",
    section3: "section3-anchor",
    section7: "section7-anchor"
  };

  const ANCHOR_MARKER_CONFIG = [
    ["section1-anchor", "#section1"],
    ["section3-anchor", "#section3"],
    ["section7-anchor", "#section7"]
  ];

  const setupAnchorMarkers = () => {
    ANCHOR_MARKER_CONFIG.forEach(([id, trigger]) => {
      ScrollTrigger.getById(id)?.kill();
      if (!document.querySelector(trigger)) {
        return;
      }
      ScrollTrigger.create({
        id,
        trigger,
        start: "top top",
        invalidateOnRefresh: true
      });
    });
  };

  const getAnchorScrollTop = (target, headerOffset = 0) => {
    const triggerId = ANCHOR_SCROLL_TRIGGERS[target?.id];
    if (!triggerId || typeof ScrollTrigger === "undefined") {
      return null;
    }

    const st = ScrollTrigger.getById(triggerId);
    if (!st) {
      return null;
    }

    const start = typeof st.start === "function" ? st.start() : st.start;
    if (!Number.isFinite(start)) {
      return null;
    }

    return Math.max(0, start - headerOffset);
  };

  const getHeroLayoutScale = () => {
    if (window.innerWidth <= 1024) {
      return 1;
    }

    const visualImage = document.querySelector("#visual .visual-image");
    if (visualImage) {
      const raw = getComputedStyle(visualImage).getPropertyValue("--hero-layout-scale").trim();
      const parsed = parseFloat(raw);
      if (!Number.isNaN(parsed)) {
        return parsed;
      }
    }

    const minWidth = 1000;
    const fullWidth = 1440;
    const minScale = 0.72;

    if (window.innerWidth >= fullWidth) {
      return 1;
    }
    if (window.innerWidth <= minWidth) {
      return minScale;
    }

    return minScale + 0.3 * ((window.innerWidth - minWidth) / (fullWidth - minWidth));
  };

  /** 좁은 PC(1025~1300)에서 layout 대비 spread를 덜 줄여 퍼짐 유지 */
  const getHeroSpreadScale = () => {
    const layoutScale = getHeroLayoutScale();
    if (layoutScale >= 1) {
      return 1;
    }

    const minSpread = 0.62;
    const progress = Math.max(0, (layoutScale - 0.72) / (1 - 0.72));
    // 1025px대 초반 구간에서 spread가 너무 모이지 않도록 보정
    const boostedProgress = Math.min(1, progress * 1.2 + 0.1);
    return minSpread + (1 - minSpread) * boostedProgress;
  };

  const heroSpread = (value) => () => value * getHeroSpreadScale();

  const setupProblemsLoop = () => {
    const masonry = document.querySelector("#section1 .problems-masonry");
    if (!masonry) {
      return;
    }

    const cols = masonry.querySelectorAll(".problems-col");
    if (!cols.length) {
      return;
    }

    const speedPxPerSecond = 50;

    cols.forEach((col, index) => {
      gsap.killTweensOf(col);

      if (!col.dataset.loopReady) {
        col.innerHTML += col.innerHTML;
        col.dataset.loopReady = "true";
      }

      const loopDistance = col.scrollHeight / 2;
      if (!loopDistance) {
        return;
      }

      const duration = loopDistance / speedPxPerSecond;
      const isLeftColumn = index === 0;

      if (isLeftColumn) {
        gsap.set(col, { y: -loopDistance });
        gsap.to(col, {
          y: 0,
          duration,
          ease: "none",
          repeat: -1
        });
        return;
      }

      gsap.set(col, { y: 0 });
      gsap.to(col, {
        y: -loopDistance,
        duration,
        ease: "none",
        repeat: -1
      });
    });
  };

  const setupSection5Loop = () => {
    const section = document.querySelector("#section5");
    const list = section?.querySelector("ul");
    if (!section || !list) {
      return () => {};
    }

    if (section5LoopTween) {
      section5LoopTween.kill();
      section5LoopTween = null;
    }
    if (section5LoopDelay) {
      section5LoopDelay.kill();
      section5LoopDelay = null;
    }
    section5LoopPaused = false;

    const cards = list.querySelectorAll("li");
    const cardHandlers = [];

    cards.forEach((item) => {
      if (item.dataset.hoverReady === "true") {
        return;
      }
      item.dataset.hoverReady = "true";

      const onEnter = () => {
        section5LoopPaused = true;
        if (section5LoopDelay) {
          section5LoopDelay.kill();
          section5LoopDelay = null;
        }
        if (section5LoopTween) {
          gsap.to(section5LoopTween, {
            timeScale: 0,
            duration: 0.35,
            ease: "power2.out",
            overwrite: true
          });
        }
      };
      const onLeave = () => {
        section5LoopPaused = false;
        if (section5LoopTween) {
          gsap.to(section5LoopTween, {
            timeScale: 1,
            duration: 0.3,
            ease: "power2.out",
            overwrite: true
          });
          return;
        }
        if (!section5LoopDelay) {
          section5LoopDelay = gsap.delayedCall(0.2, runStep);
        }
      };

      item.addEventListener("mouseenter", onEnter);
      item.addEventListener("mouseleave", onLeave);
      cardHandlers.push({ item, onEnter, onLeave });
    });

    const scheduleNextStep = (delaySec = 1) => {
      if (section5LoopPaused) {
        return;
      }
      if (section5LoopDelay) {
        section5LoopDelay.kill();
      }
      section5LoopDelay = gsap.delayedCall(delaySec, runStep);
    };

    const runStep = () => {
      section5LoopDelay = null;
      if (section5LoopPaused) {
        return;
      }
      const firstCard = list.firstElementChild;
      if (!firstCard) {
        return;
      }
      const gap =
        parseFloat(window.getComputedStyle(list).columnGap || window.getComputedStyle(list).gap || "0") || 0;
      const stepDistance = firstCard.getBoundingClientRect().width + gap;
      if (!stepDistance) {
        scheduleNextStep(1);
        return;
      }

      gsap.killTweensOf([list, firstCard]);
      gsap.set(firstCard, { transformOrigin: "50% 50%" });
      section5LoopTween = gsap.timeline({
        onComplete: () => {
          list.appendChild(firstCard);
          gsap.set(list, { x: 0 });
          gsap.set(firstCard, { autoAlpha: 1, scale: 1, clearProps: "transform,opacity" });
          section5LoopTween = null;
          scheduleNextStep(1);
        }
      });

      section5LoopTween
        .to(firstCard, {
          autoAlpha: 0,
          scale: 0.94,
          duration: 0.34,
          ease: "power2.in"
        }, 0)
        .to(list, {
          x: -stepDistance,
          duration: 0.4,
          ease: "power2.inOut"
        }, 0.18);
    };

    gsap.set(list, { x: 0 });
    scheduleNextStep(1);

    return () => {
      if (section5LoopTween) {
        section5LoopTween.kill();
        section5LoopTween = null;
      }
      if (section5LoopDelay) {
        section5LoopDelay.kill();
        section5LoopDelay = null;
      }
      section5LoopPaused = false;
      cardHandlers.forEach(({ item, onEnter, onLeave }) => {
        item.removeEventListener("mouseenter", onEnter);
        item.removeEventListener("mouseleave", onLeave);
      });
      gsap.set(list, { x: 0, clearProps: "transform" });
    };
  };

  const setupTrendInteractions = (updateHeaderScrolled) => {
    setupAnchorMarkers();

    const heroCollageHandoff = {
      freeze: null,
      release: null
    };

    const revealFromBottom = (trigger, targets, options = {}) => {
      const nodes = gsap.utils.toArray(targets).filter((node) => node);
      if (!nodes.length) {
        return;
      }
      gsap.from(nodes, {
        y: options.y ?? 40,
        opacity: 0,
        duration: options.duration ?? 0.9,
        stagger: options.stagger ?? 0.12,
        ease: options.ease ?? "power3.out",
        scrollTrigger: {
          trigger,
          start: options.start ?? "top 78%",
          toggleActions: "play none none reverse"
        }
      });
    };

    const setupHeroScrollSequence = (onScrollTimelineReady) => {
      const hero = document.querySelector("#visual");
      if (!hero) {
        return () => {};
      }
      const visualImage = hero.querySelector(".visual-image");
      const collageItem = (srcPartial) =>
        hero.querySelector(`.hero-collage-item[src*="${srcPartial}"]`);
      const main3 = collageItem("img_main_3");
      const sample = hero.querySelector('.hero-collage-item[src$="img_main.png"]');
      const main1 = collageItem("img_main_1");
      const main2 = collageItem("img_main_2");
      const main4 = collageItem("img_main_4");
      const main5 = collageItem("img_main_5");
      const cursor = hero.querySelector(".hero-collage-cursor");
      if (!visualImage || !main3 || !sample || !main1 || !main2 || !main4 || !main5 || !cursor) {
        return () => {};
      }

      const spreadCards = [main1, main2, main3, main4, main5];
      const heroTextTargets = gsap.utils.toArray("#visual .text > h1, #visual .text > p, #visual .text > a.btn-primary");
      const shouldPlayIntro = window.scrollY <= 80;
      const collageCenter = { xPercent: -50, yPercent: -50, transformOrigin: "50% 50%" };
      const collageBurstItems = [sample, main1, main2, main4, main5];

      const MAIN3_INTRO_GAP = 32;

      const resetMain3CollageAnchor = () => {
        gsap.set(main3, { clearProps: "top,left,bottom,xPercent,yPercent,transformOrigin" });
      };

      const positionMain3IntroRest = () => {
        const btn = hero.querySelector(".text > a.btn-primary");
        if (!btn || !visualImage) {
          return { riseDistance: 480 };
        }

        const visualRect = visualImage.getBoundingClientRect();
        const btnRect = btn.getBoundingClientRect();
        const restTop = Math.max(0, btnRect.bottom - visualRect.top + MAIN3_INTRO_GAP);

        gsap.set(main3, {
          top: restTop,
          left: "50%",
          bottom: "auto",
          xPercent: -50,
          yPercent: 0,
          transformOrigin: "50% 100%"
        });

        const cardHeight = main3.offsetHeight || 222;
        const riseDistance = window.innerHeight - visualRect.top - restTop + cardHeight * 0.35;

        return { riseDistance: Math.max(riseDistance, 380), restTop };
      };

      const getCursorClickOffset = () => {
        const scale = getHeroLayoutScale();
        return {
          x: 151.5 * scale,
          y: 87 * scale
        };
      };

      const getHeroBurstOriginY = () => 360 * getHeroLayoutScale();

      gsap.set(main3, { ...collageCenter, x: 0, y: 480 * getHeroLayoutScale(), opacity: 0, scale: 0.94 });
      gsap.set(collageBurstItems, {
        ...collageCenter,
        x: 0,
        y: getHeroBurstOriginY(),
        opacity: 0,
        scale: 0.68
      });
      gsap.set(cursor, {
        ...collageCenter,
        x: getCursorClickOffset().x,
        y: getCursorClickOffset().y,
        opacity: 0,
        scale: 0.92,
        rotation: -8
      });

      if (shouldPlayIntro) {
        gsap.set(heroTextTargets, { y: 36, opacity: 0 });
        gsap.set(heroTextTargets[2], { y: 24, opacity: 0 });
        const { riseDistance } = positionMain3IntroRest();
        gsap.set(main3, { x: 0, y: riseDistance, opacity: 0, scale: 0.94 });
      }

      let introCursorRestPosition = null;
      let main4FloatTween = null;
      let main5FloatTween = null;
      let introTimeline = null;
      let scrollTimeline = null;
      let heroIntroLockCleanup = null;
      let collageFrozenAtEnd = false;

      const freezeHeroCollage = () => {
        if (!visualImage || visualImage.dataset.frozen === "true") {
          return;
        }

        const rect = visualImage.getBoundingClientRect();
        gsap.set(visualImage, {
          position: "fixed",
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          margin: 0,
          zIndex: 19,
          pointerEvents: "none",
          autoAlpha: 1
        });
        visualImage.dataset.frozen = "true";
        hero.classList.add("is-hero-collage-frozen");
      };

      const releaseHeroCollage = ({ fadeOut = false } = {}) => {
        if (!visualImage || visualImage.dataset.frozen !== "true") {
          return;
        }

        collageFrozenAtEnd = false;

        const complete = () => {
          gsap.set(visualImage, {
            clearProps: "position,top,left,width,height,margin,zIndex,opacity,visibility"
          });
          delete visualImage.dataset.frozen;
          hero.classList.remove("is-hero-collage-frozen");
        };

        if (fadeOut) {
          gsap.to(visualImage, {
            autoAlpha: 0,
            duration: 0.45,
            ease: "power2.out",
            overwrite: "auto",
            onComplete: complete
          });
          return;
        }

        gsap.killTweensOf(visualImage);
        complete();
      };

      heroCollageHandoff.freeze = freezeHeroCollage;
      heroCollageHandoff.release = releaseHeroCollage;

      const ensureFloatingTweens = () => {
        if (!main4FloatTween) {
          main4FloatTween = gsap.fromTo(
            main4,
            { yPercent: -50 },
            {
              yPercent: -62,
              duration: 1.7,
              repeat: -1,
              yoyo: true,
              ease: "sine.inOut",
              paused: true
            }
          );
        }
        if (!main5FloatTween) {
          main5FloatTween = gsap.fromTo(
            main5,
            { yPercent: -50 },
            {
              yPercent: -38,
              duration: 2,
              repeat: -1,
              yoyo: true,
              ease: "sine.inOut",
              paused: true
            }
          );
        }
      };
      const setFloatingActive = (active) => {
        ensureFloatingTweens();
        if (active) {
          main4FloatTween.play();
          main5FloatTween.play();
          return;
        }
        main4FloatTween.pause(0);
        main5FloatTween.pause(0);
        gsap.set([main4, main5], { yPercent: -50 });
      };

      const onHeaderSync = typeof updateHeaderScrolled === "function" ? updateHeaderScrolled : () => {};
      const setHeroExitPhase = (active) => {
        hero.classList.toggle("is-hero-exit-phase", active);
      };

      const lockHeroScroll = () => {
        document.body.classList.add("is-hero-intro-lock");
        const preventScroll = (event) => {
          event.preventDefault();
        };
        const options = { passive: false };
        window.addEventListener("wheel", preventScroll, options);
        window.addEventListener("touchmove", preventScroll, options);
        heroIntroLockCleanup = () => {
          document.body.classList.remove("is-hero-intro-lock");
          window.removeEventListener("wheel", preventScroll, options);
          window.removeEventListener("touchmove", preventScroll, options);
          heroIntroLockCleanup = null;
        };
      };

      const unlockHeroScroll = () => {
        if (heroIntroLockCleanup) {
          heroIntroLockCleanup();
        }
      };

      releaseHeroScrollLock = unlockHeroScroll;
      abortHeroIntro = () => {
        if (introTimeline) {
          introTimeline.kill();
          introTimeline = null;
        }
        unlockHeroScroll();
      };

      const setScrollPhaseStartState = () => {
        resetMain3CollageAnchor();
        gsap.set(main3, {
          ...collageCenter,
          x: 0,
          y: getHeroBurstOriginY(),
          autoAlpha: 0,
          opacity: 0,
          scale: 0.68
        });
        gsap.set(cursor, { autoAlpha: 0 });
        gsap.set(sample, {
          ...collageCenter,
          x: 0,
          y: getHeroBurstOriginY(),
          opacity: 0,
          scale: 0.68
        });
        gsap.set([main1, main2, main4, main5], {
          ...collageCenter,
          x: 0,
          y: getHeroBurstOriginY(),
          opacity: 0,
          scale: 0.68,
          autoAlpha: 0
        });
      };

      const setScrollHandoffAfterIntro = () => {
        gsap.set(sample, {
          ...collageCenter,
          x: 0,
          y: getHeroBurstOriginY(),
          opacity: 0,
          scale: 0.68
        });
        gsap.set(main3, { x: 0, y: 0, opacity: 1, scale: 1, autoAlpha: 1 });
        gsap.set(cursor, { ...collageCenter, autoAlpha: 1, opacity: 1 });
        gsap.set([main1, main2, main4, main5], {
          ...collageCenter,
          x: 0,
          y: getHeroBurstOriginY(),
          opacity: 0,
          scale: 0.68,
          autoAlpha: 0
        });
      };

      const buildScrollTimeline = ({ main3FromIntro = false } = {}) => {
        const existing = ScrollTrigger.getById("hero-visual-sequence");
        if (existing) {
          existing.kill();
        }
        if (scrollTimeline) {
          scrollTimeline.kill();
          scrollTimeline = null;
        }

        scrollTimeline = gsap.timeline({
          scrollTrigger: {
            id: "hero-visual-sequence",
            trigger: hero,
            start: "top top",
            end: "+=4000",
            scrub: 0.85,
            pin: true,
            pinSpacing: true,
            anticipatePin: 0,
            preventOverlaps: true,
            invalidateOnRefresh: true,
            onToggle: (self) => {
              hero.classList.toggle("is-hero-pinned", self.isActive);
            },
            onUpdate: (self) => {
              setFloatingActive(self.progress >= 0.7 && self.progress < 0.86);
              setHeroExitPhase(self.progress >= 0.86);
              if (self.progress >= 0.999 && !collageFrozenAtEnd) {
                collageFrozenAtEnd = true;
                freezeHeroCollage();
              } else if (self.progress < 0.999 && collageFrozenAtEnd) {
                releaseHeroCollage();
              }
              onHeaderSync();
            },
            onRefresh: () => {
              onHeaderSync();
            },
            onLeave: (self) => {
              setHeroExitPhase(false);
              hero.classList.remove("is-hero-pinned");
              setFloatingActive(false);
              if (self.direction === 1) {
                if (!collageFrozenAtEnd) {
                  freezeHeroCollage();
                  collageFrozenAtEnd = true;
                }
                if (scrollTimeline) {
                  scrollTimeline.progress(1);
                }
              }
            },
            onEnterBack: () => {
              setHeroExitPhase(false);
              releaseHeroCollage();
            },
            onKill: () => {
              setHeroExitPhase(false);
              hero.classList.remove("is-hero-pinned");
              unlockHeroScroll();
            }
          }
        });

        const spreadDuration = 2.9;
        const spreadEase = "power2.inOut";

        scrollTimeline
          .to(sample, {
            opacity: 1,
            scale: 1,
            y: heroSpread(208),
            duration: spreadDuration,
            ease: spreadEase
          }, "spread")
          .to(main1, {
            x: heroSpread(430),
            y: heroSpread(100),
            autoAlpha: 1,
            scale: 1,
            duration: spreadDuration,
            ease: spreadEase
          }, "spread")
          .to(main2, {
            x: heroSpread(420),
            y: heroSpread(-200),
            autoAlpha: 1,
            scale: 1,
            duration: spreadDuration,
            ease: spreadEase
          }, "spread")
          .to(main4, {
            x: heroSpread(590),
            y: heroSpread(-290),
            autoAlpha: 1,
            scale: 1,
            duration: spreadDuration,
            ease: spreadEase
          }, "spread")
          .to(main5, {
            x: heroSpread(-600),
            y: heroSpread(30),
            autoAlpha: 1,
            scale: 1,
            duration: spreadDuration,
            ease: spreadEase
          }, "spread")
          .to(main3, {
            x: heroSpread(-510),
            y: heroSpread(-220),
            autoAlpha: 1,
            scale: 1,
            duration: spreadDuration,
            ease: spreadEase
          }, "spread");

        if (main3FromIntro && introCursorRestPosition) {
          scrollTimeline.to(
            cursor,
            {
              x: () => introCursorRestPosition.x - 510 * getHeroSpreadScale(),
              y: () => introCursorRestPosition.y - 220 * getHeroSpreadScale(),
              autoAlpha: 1,
              duration: spreadDuration,
              ease: spreadEase
            },
            "spread"
          );
        }

        scrollTimeline
          .to({}, { duration: 0.8 })
          .to(
            [main5, main1, main2, main4, main3, cursor],
            {
              y: () => `-=${72 * getHeroLayoutScale()}`,
              duration: 1.35,
              ease: "power2.inOut",
              stagger: {
                each: 0.17,
                from: "start"
              }
            },
            "exitLift"
          )
          .to(
            sample,
            {
              y: () => `-=${3 * getHeroLayoutScale()}`,
              duration: 1.35,
              ease: "power2.inOut"
            },
            "exitLift"
          );

        return scrollTimeline;
      };

      const playVisualIntro = () => {
        lockHeroScroll();
        introTimeline = gsap.timeline({
          onComplete: () => {
            unlockHeroScroll();
            setScrollHandoffAfterIntro();
            buildScrollTimeline({ main3FromIntro: true });
            if (typeof onScrollTimelineReady === "function") {
              onScrollTimelineReady();
            }
            onHeaderSync();
          }
        });

        introTimeline
          .fromTo(
            heroTextTargets[0],
            { y: 36, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.58, ease: "power3.out" }
          )
          .fromTo(
            heroTextTargets[1],
            { y: 36, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.5, ease: "power3.out" },
            ">0.06"
          )
          .fromTo(
            heroTextTargets[2],
            { y: 24, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" },
            ">0.06"
          )
          .to({}, { duration: 0.2 })
          .add(() => {
            const { riseDistance } = positionMain3IntroRest();
            gsap.set(main3, { x: 0, y: riseDistance, opacity: 0, scale: 0.94 });
          })
          .to(main3, {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 1.35,
            ease: "power2.inOut"
          })
          .add(() => {
            const clickPos = getCursorClickOffset();
            gsap.set(cursor, {
              ...collageCenter,
              x: clickPos.x,
              y: clickPos.y,
              opacity: 0,
              scale: 0.92,
              rotation: -8
            });
          })
          .to(cursor, {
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
          .to(main3, {
            scale: 0.97,
            duration: 0.14,
            ease: "power1.inOut"
          }, "<")
          .to(cursor, {
            scale: 1,
            duration: 0.2,
            ease: "power2.out"
          })
          .to(main3, {
            scale: 1,
            duration: 0.2,
            ease: "back.out(2.2)"
          }, "<")
          .add(() => {
            introCursorRestPosition = {
              x: Number(gsap.getProperty(cursor, "x")),
              y: Number(gsap.getProperty(cursor, "y"))
            };
          });
      };

      if (shouldPlayIntro) {
        playVisualIntro();
      } else {
        setScrollPhaseStartState();
        buildScrollTimeline();
        if (typeof onScrollTimelineReady === "function") {
          onScrollTimelineReady();
        }
      }

      return () => {
        if (introTimeline) {
          introTimeline.kill();
          introTimeline = null;
        }
        if (scrollTimeline) {
          scrollTimeline.scrollTrigger?.kill();
          scrollTimeline.kill();
          scrollTimeline = null;
        }
        unlockHeroScroll();
        setHeroExitPhase(false);
        releaseHeroCollage();
        hero.classList.remove("is-hero-pinned", "is-hero-collage-frozen");
        heroCollageHandoff.freeze = null;
        heroCollageHandoff.release = null;
        releaseHeroScrollLock = () => {};
        abortHeroIntro = () => {};
      };
    };

    const setupDevicePanelPagers = (panels) => {
      panels.forEach((panel) => {
        const items = panel.querySelectorAll(".device-slide .item");
        const dots = panel.querySelectorAll(".device-dots .dot");
        if (!items.length || !dots.length || items.length !== dots.length) {
          return;
        }

        const setSlide = (index) => {
          const clamped = Math.max(0, Math.min(items.length - 1, index));
          items.forEach((item, i) => {
            item.classList.toggle("is-active", i === clamped);
          });
          dots.forEach((dot, i) => {
            const on = i === clamped;
            dot.classList.toggle("is-active", on);
            dot.setAttribute("aria-selected", on ? "true" : "false");
            dot.tabIndex = on ? 0 : -1;
          });
        };

        if (panel.dataset.pagerReady !== "true") {
          dots.forEach((dot, i) => {
            dot.addEventListener("click", (event) => {
              event.stopPropagation();
              setSlide(i);
            });
          });
          panel.dataset.pagerReady = "true";
        }
        setSlide(0);
      });
    };

    const setShowcasePanel = (panels, nextIndex) => {
      panels.forEach((panel, i) => {
        const isActive = i === nextIndex;
        panel.classList.toggle("is-active", isActive);
        panel.style.pointerEvents = isActive ? "auto" : "none";
      });
    };

    const setupPinnedShowcase = (sectionSelector, panelSelector, triggerId) => {
      const section = document.querySelector(sectionSelector);
      if (!section) {
        return;
      }

      const panels = gsap.utils.toArray(`${sectionSelector} ${panelSelector}`);
      if (!panels.length) {
        return;
      }

      setupDevicePanelPagers(panels);
      setShowcasePanel(panels, 0);
      gsap.set(panels, { autoAlpha: 0 });
      gsap.set(panels[0], { autoAlpha: 1 });

      let activePanelIndex = 0;
      let passthroughApplied = false;

      const applyPassthrough = () => {
        if (passthroughApplied) {
          return;
        }
        passthroughApplied = true;
        section.classList.add("is-pass-through-complete");
      };

      const resetPassthrough = () => {
        if (!passthroughApplied) {
          return;
        }
        passthroughApplied = false;
        section.classList.remove("is-pass-through-complete");
      };

      const showPanel = (nextIndex) => {
        const clamped = Math.max(0, Math.min(panels.length - 1, nextIndex));
        if (clamped === activePanelIndex) {
          return;
        }

        const prev = panels[activePanelIndex];
        const next = panels[clamped];
        gsap.killTweensOf([prev, next]);
        setShowcasePanel(panels, clamped);
        gsap.set(prev, { autoAlpha: 0 });
        gsap.set(next, { autoAlpha: 1 });

        const nextTextNodes = next.querySelectorAll(".text > h2, .text > p");
        const prevTextNodes = prev.querySelectorAll(".text > h2, .text > p");
        gsap.killTweensOf(prevTextNodes);
        gsap.killTweensOf(nextTextNodes);
        gsap.set(prevTextNodes, { clearProps: "opacity,transform" });
        gsap.fromTo(
          nextTextNodes,
          { y: 16, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.34,
            stagger: 0.06,
            ease: "power2.out",
            overwrite: "auto",
            clearProps: "opacity,transform"
          }
        );
        activePanelIndex = clamped;
      };

      const maxStep = panels.length - 1;
      const stepScrollDistance = 1000;
      const holdScrollDistance = 900;
      const baseDistance = stepScrollDistance * (maxStep + 1);
      const totalDistance = baseDistance + holdScrollDistance;

      const reconcileFromScroll = () => {
        const st = ScrollTrigger.getById(triggerId);
        if (!st) {
          return;
        }

        const scrollY = window.scrollY;
        const start = getScrollTriggerPosition(st, "start");
        const end = getScrollTriggerPosition(st, "end");

        if (!Number.isFinite(start) || !Number.isFinite(end)) {
          return;
        }

        if (scrollY >= end - 2) {
          applyPassthrough();
          showPanel(maxStep);
          return;
        }

        resetPassthrough();

        if (scrollY <= start + 2) {
          showPanel(0);
          return;
        }

        if (maxStep <= 0) {
          return;
        }

        const progressInBase = Math.min((st.progress * totalDistance) / baseDistance, 1);
        const nextIndex = Math.min(maxStep, Math.floor(progressInBase * panels.length));
        showPanel(nextIndex);
      };

      showcaseControllers.push({
        reconcileFromScroll,
        resetPassthrough
      });

      ScrollTrigger.create({
        id: triggerId,
        trigger: section,
        start: "top top",
        end: `+=${totalDistance}`,
        pin: true,
        pinSpacing: true,
        scrub: 1,
        anticipatePin: 0,
        preventOverlaps: true,
        invalidateOnRefresh: true,
        onToggle: (self) => {
          section.classList.toggle("is-section-pinned", self.isActive);
        },
        onEnterBack: () => {
          resetPassthrough();
          showPanel(0);
        },
        onLeave: (self) => {
          showPanel(maxStep);
          if (self.direction === 1) {
            applyPassthrough();
          }
        },
        onLeaveBack: () => {
          resetPassthrough();
          showPanel(0);
        },
        onUpdate: () => {
          reconcileShowcaseScrollState?.();
        },
        onRefresh: reconcileFromScroll
      });

      reconcileFromScroll();
    };

    if (window.scrollY > 80) {
      gsap.fromTo(
        "#visual .text > h1, #visual .text > p",
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1,
          stagger: 0.14,
          ease: "power3.out",
          delay: 0.1,
          clearProps: "opacity,transform"
        }
      );
      gsap.fromTo(
        "#visual .text > a.btn-primary",
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          delay: 0.32,
          ease: "power3.out",
          clearProps: "opacity,transform"
        }
      );
    }
    const setupSectionScrollSequences = () => {
      reconcileSection2ScrollState = null;
      reconcileShowcaseScrollState = null;
      showcaseControllers = [];

      [
        "section1-entry-snap",
        "section2-entry-snap",
        "section3-entry-snap",
        "section4-entry-snap",
        "section1-reveal-pin",
        "section2-reveal-pin",
        "section3-showcase-pin",
        "section4-showcase-pin",
        "section1-2-crossfade-pin",
        "section2-hold-pin"
      ].forEach((id) => {
        const trigger = ScrollTrigger.getById(id);
        if (trigger) {
          trigger.kill();
        }
      });

      const section1 = document.querySelector("#section1");
      const section2 = document.querySelector("#section2");
      const section1Content = section1?.querySelector(".section-inner");
      const section2TextTargets = gsap.utils.toArray(
        "#section2 .text > img, #section2 .text h2 .line-row, #section2 .text > strong"
      );
      const section2Line = section2?.querySelector(".line");
      let section2FlowPlaceholder = null;
      let section12Timeline = null;
      let section2OverlayActive = false;
      let section2PassthroughApplied = false;
      let section2LayoutCollapsed = false;
      const section2Anchor = {
        parent: null,
        next: null
      };

      const applySection2LayoutCollapse = () => {
        if (!section2 || section2LayoutCollapsed || section2PassthroughApplied) {
          return;
        }
        section2.classList.add("is-pass-through-layout");
        section2LayoutCollapsed = true;
      };

      const clearSection2LayoutCollapse = () => {
        if (!section2 || !section2LayoutCollapsed) {
          return;
        }
        section2.classList.remove("is-pass-through-layout");
        section2LayoutCollapsed = false;
      };

      const resetSection2Passthrough = () => {
        if (!section2) {
          return;
        }
        section2.classList.remove("is-pass-through-complete", "is-pass-through-layout");
        section2PassthroughApplied = false;
        section2LayoutCollapsed = false;
      };

      const applySection2Passthrough = () => {
        if (!section2 || section2PassthroughApplied) {
          return;
        }
        clearSection2LayoutCollapse();
        section2.classList.remove("is-section2-overlay");
        section2.classList.add("is-pass-through-complete");
        section2PassthroughApplied = true;
        if (section2FlowPlaceholder?.isConnected) {
          section2FlowPlaceholder.style.height = "0px";
        }
      };

      const captureSection2Anchor = () => {
        if (!section2 || section2Anchor.parent) {
          return;
        }
        section2Anchor.parent = section2.parentNode;
        section2Anchor.next = section2.nextElementSibling;
      };

      const getCrossfadeProgress = () => {
        if (!section12Timeline) {
          return 1;
        }
        return section12Timeline.labels.crossfade / section12Timeline.duration();
      };

      const mountSection2Overlay = () => {
        if (!section2 || section2OverlayActive) {
          return;
        }
        captureSection2Anchor();
        section2OverlayActive = true;
        clearSection2LayoutCollapse();
        section2.classList.remove("is-pass-through-complete");

        if (!section2FlowPlaceholder) {
          section2FlowPlaceholder = document.createElement("div");
          section2FlowPlaceholder.className = "section2-flow-placeholder";
          section2FlowPlaceholder.setAttribute("aria-hidden", "true");
        }

        section2FlowPlaceholder.style.height = "0px";
        if (!section2FlowPlaceholder.isConnected && section2Anchor.parent) {
          section2Anchor.parent.insertBefore(section2FlowPlaceholder, section2);
        }

        section2.classList.add("is-section2-overlay");
      };

      const unmountSection2Overlay = () => {
        if (!section2 || !section2OverlayActive) {
          return;
        }
        section2OverlayActive = false;
        section2.classList.remove("is-section2-overlay");

        if (!section2PassthroughApplied) {
          section2FlowPlaceholder?.remove();
        }
      };

      const syncSection2OverlayByProgress = () => {
        if (!section12Timeline?.scrollTrigger?.isActive) {
          return;
        }

        const crossfadeAt = getCrossfadeProgress();
        const progress = section12Timeline.progress();
        const overlayUnmountBuffer = 0.04;

        if (progress >= crossfadeAt) {
          mountSection2Overlay();
          return;
        }

        if (progress < crossfadeAt - overlayUnmountBuffer) {
          unmountSection2Overlay();
          if (!section2PassthroughApplied) {
            applySection2LayoutCollapse();
          }
        }
      };

      const reconcileSection2StateFromScroll = () => {
        if (!section2 || !section12Timeline) {
          document.querySelector(".section2-flow-placeholder")?.remove();
          section2?.classList.remove("is-section2-overlay");
          return;
        }

        const st = section12Timeline.scrollTrigger;
        if (!st) {
          return;
        }

        const scrollY = window.scrollY;

        if (scrollY >= st.end - 2) {
          unmountSection2Overlay();
          section2FlowPlaceholder?.remove();
          applySection2Passthrough();
          return;
        }

        if (scrollY <= st.start + 2) {
          unmountSection2Overlay();
          section2FlowPlaceholder?.remove();
          resetSection2Passthrough();
          applySection2LayoutCollapse();
          return;
        }

        if (!st.isActive) {
          unmountSection2Overlay();
          section2FlowPlaceholder?.remove();
          clearSection2LayoutCollapse();
          section2.classList.remove("is-pass-through-complete");
          section2PassthroughApplied = false;
          return;
        }

        syncSection2OverlayByProgress();
      };

      reconcileSection2ScrollState = reconcileSection2StateFromScroll;

      if (section1 && section2 && section1Content && section2Line && section2TextTargets.length) {
        gsap.set(section2, {
          autoAlpha: 0,
          visibility: "hidden",
          pointerEvents: "none"
        });
        gsap.set(section2TextTargets, { autoAlpha: 0 });
        gsap.set(section2Line, {
          width: 0,
          marginLeft: 0,
          marginRight: 0,
          opacity: 0.55
        });
        section2.classList.add("is-pass-through-layout");
        section2LayoutCollapsed = true;

        section12Timeline = gsap.timeline({
          scrollTrigger: {
            id: "section1-2-crossfade-pin",
            trigger: section1,
            start: "top top",
            end: "+=5200",
            pin: true,
            pinSpacing: true,
            scrub: 1.2,
            anticipatePin: 0,
            preventOverlaps: true,
            invalidateOnRefresh: true,
            onToggle: (self) => {
              section1.classList.toggle("is-section-pinned", self.isActive);
            },
            onUpdate: reconcileSection2StateFromScroll,
            onRefresh: reconcileSection2StateFromScroll,
            onEnterBack: resetSection2Passthrough,
            onLeave: (self) => {
              unmountSection2Overlay();
              section2FlowPlaceholder?.remove();
              if (self.direction === 1) {
                applySection2Passthrough();
                if (typeof heroCollageHandoff.release === "function") {
                  heroCollageHandoff.release({ fadeOut: true });
                }
              }
            },
            onLeaveBack: () => {
              resetSection2Passthrough();
              unmountSection2Overlay();
              section2FlowPlaceholder?.remove();
            },
            onKill: () => {
              unmountSection2Overlay();
              resetSection2Passthrough();
              section2FlowPlaceholder?.remove();
              section2FlowPlaceholder = null;
              section2OverlayActive = false;
              section2Anchor.parent = null;
              section2Anchor.next = null;
              reconcileSection2ScrollState = null;
            }
          }
        })
          .fromTo("#section1 h2", { x: -90, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.9, ease: "power3.out" })
          .fromTo(
            "#section1 .problems-masonry",
            { x: 90, autoAlpha: 0 },
            { x: 0, autoAlpha: 1, duration: 0.95, ease: "power3.out" },
            "<0.08"
          )
          .to({}, { duration: 1.4 })
          .addLabel("crossfade")
          .fromTo(section1Content, { autoAlpha: 1 }, { autoAlpha: 0, duration: 2.4, ease: "none" }, "crossfade")
          .fromTo(
            section2,
            {
              autoAlpha: 0,
              visibility: "hidden",
              pointerEvents: "none"
            },
            {
              autoAlpha: 1,
              visibility: "visible",
              pointerEvents: "auto",
              duration: 2.4,
              ease: "none"
            },
            "crossfade"
          )
          .fromTo(
            section2TextTargets[0],
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 1.4, ease: "power1.out" },
            "crossfade+=0.6"
          )
          .fromTo(
            section2TextTargets.slice(1, 3),
            { autoAlpha: 0 },
            {
              autoAlpha: 1,
              duration: 1.2,
              stagger: 0.75,
              ease: "power1.out"
            },
            "crossfade+=1.1"
          )
          .fromTo(
            section2Line,
            {
              width: 0,
              marginLeft: 0,
              marginRight: 0,
              opacity: 0.55
            },
            {
              width: "8rem",
              marginLeft: "0.32rem",
              marginRight: "0.32rem",
              opacity: 0.88,
              duration: 1.85,
              ease: "power1.in"
            },
            "crossfade+=2.0"
          )
          .to(
            section2Line,
            {
              width: "10.6rem",
              marginLeft: "0.42rem",
              marginRight: "0.42rem",
              opacity: 1,
              duration: 0.2,
              ease: "power4.in"
            },
            ">"
          )
          .to(
            section2Line,
            {
              width: "10rem",
              marginLeft: "0.4rem",
              marginRight: "0.4rem",
              duration: 0.52,
              ease: "elastic.out(1, 0.58)"
            },
            ">"
          )
          .fromTo(
            section2TextTargets[3],
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 1.2, ease: "power1.out" },
            ">0.12"
          )
          .to({}, { duration: 1.6 });

        reconcileSection2StateFromScroll();
      }

      setupPinnedShowcase("#section3", ".divice-pc", "section3-showcase-pin");
      setupPinnedShowcase("#section4", ".divice-mo", "section4-showcase-pin");

      reconcileShowcaseScrollState = () => {
        showcaseControllers.forEach((controller) => controller.reconcileFromScroll());
      };
      reconcileShowcaseScrollState();
    };

    const finishPinnedScrollSetup = () => {
      setupSectionScrollSequences();
      setupAnchorMarkers();
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    };

    destroyHeroSequence = setupHeroScrollSequence(finishPinnedScrollSetup);

    revealFromBottom("#section5", "#section5 .text > *", { y: 42, stagger: 0.1 });

    const section6 = document.querySelector("#section6");
    const section6Heading = section6?.querySelector(".text > h2");
    const section6Cards = gsap.utils.toArray("#section6 ul li");
    if (section6 && section6Heading && section6Cards.length) {
      const section6Timeline = gsap.timeline({
        scrollTrigger: {
          trigger: "#section6",
          start: "top 92%",
          toggleActions: "play none none reverse"
        }
      });

      section6Timeline
        .from(section6Heading, {
          y: 28,
          opacity: 0,
          duration: 0.55,
          ease: "power3.out"
        })
        .from(
          section6Cards,
          {
            y: 24,
            autoAlpha: 0,
            duration: 0.45,
            stagger: 0.08,
            ease: "power3.out"
          },
          "<0.12"
        );
    }

    revealFromBottom("#section7", "#section7 h2, #section7 .tag, #section7 .qr", {
      y: 34,
      stagger: 0.08
    });

    ScrollTrigger.refresh();
  };

  let pcContext = null;

  window.LandingGsapPc = {
    init(options = {}) {
      this.destroy();
      pcContext = gsap.context(() => {
        setupTrendInteractions(options.updateHeaderScrolled);
        setupProblemsLoop();
        destroySection5Loop = setupSection5Loop();
      });
    },

    refresh() {
      setupProblemsLoop();
      destroySection5Loop();
      destroySection5Loop = setupSection5Loop();
      ScrollTrigger.refresh();
      releaseHeroScrollLock();
      reconcileSection2ScrollState?.();
      reconcileShowcaseScrollState?.();
    },

    abortTransientState() {
      abortHeroIntro();
    },

    reconcileScrollState() {
      reconcileSection2ScrollState?.();
      reconcileShowcaseScrollState?.();
    },

    prepareAnchorNavigation(target) {
      if (target?.id !== "section3") {
        return;
      }
      showcaseControllers.forEach((controller) => controller.resetPassthrough());
      if (typeof ScrollTrigger !== "undefined") {
        ScrollTrigger.refresh();
      }
    },

    resolveAnchorScrollTop(target, headerOffset = 0) {
      return getAnchorScrollTop(target, headerOffset);
    },

    destroy() {
      destroyHeroSequence();
      destroyHeroSequence = () => {};
      destroySection5Loop();
      destroySection5Loop = () => {};
      reconcileSection2ScrollState = null;
      reconcileShowcaseScrollState = null;
      showcaseControllers = [];
      releaseHeroScrollLock = () => {};
      abortHeroIntro = () => {};
      if (pcContext) {
        pcContext.revert();
        pcContext = null;
      }
    }
  };
})();
