(() => {
  "use strict";

  const initHeader = () => {
    const header = document.querySelector(".header");
    if (!header) {
      return;
    }

    const updateHeaderScrolled = () => {
      let shouldBeScrolled = window.scrollY > 0;
      if (typeof window.ScrollTrigger !== "undefined") {
        const heroTrigger = ScrollTrigger.getById("hero-visual-sequence");
        if (heroTrigger) {
          shouldBeScrolled = heroTrigger.progress >= 0.999;
        }
      }
      header.classList.toggle("is-scrolled", shouldBeScrolled);
    };

    window.__landingUpdateHeaderScrolled = updateHeaderScrolled;
    updateHeaderScrolled();
    window.addEventListener("scroll", updateHeaderScrolled, { passive: true });
  };

  const initInquiry = () => {
    const consentRow = document.getElementById("consentRow");
    const consentCheckbox = document.getElementById("consentCheckbox");
    const inquiryForm = document.querySelector(".inquiry-form");
    const inquiryHero = document.querySelector(".inquiry-hero");
    const submitButton = document.getElementById("submitButton");
    const openPolicyModal = document.getElementById("openPolicyModal");
    const policyModal = document.getElementById("policyModal");
    const agreePolicyButton = document.getElementById("agreePolicyButton");

    if (
      !consentRow ||
      !consentCheckbox ||
      !inquiryForm ||
      !inquiryHero ||
      !submitButton ||
      !openPolicyModal ||
      !policyModal ||
      !agreePolicyButton
    ) {
      return;
    }

    const closeModalButtons = policyModal.querySelectorAll("[data-close-modal]");

    let agreed = false;

    const renderConsent = () => {
      consentRow.classList.toggle("is-checked", agreed);
      submitButton.disabled = !agreed;
    };

    let lockedScrollY = 0;
    let isScrollLocked = false;

    const lockPageScroll = () => {
      if (isScrollLocked) {
        return;
      }

      isScrollLocked = true;
      lockedScrollY = window.scrollY;
      document.documentElement.classList.add("is-modal-open");
      document.body.classList.add("is-modal-open");
      document.body.style.top = `-${lockedScrollY}px`;
    };

    const unlockPageScroll = () => {
      if (!isScrollLocked) {
        return;
      }

      isScrollLocked = false;
      document.documentElement.classList.remove("is-modal-open");
      document.body.classList.remove("is-modal-open");
      document.body.style.top = "";
      window.scrollTo(0, lockedScrollY);
    };

    const updateScrollLock = () => {
      if (policyModal.classList.contains("is-open")) {
        lockPageScroll();
        return;
      }

      unlockPageScroll();
    };

    const openModal = () => {
      policyModal.classList.add("is-open");
      policyModal.setAttribute("aria-hidden", "false");
      updateScrollLock();
    };

    const closeModal = () => {
      policyModal.classList.remove("is-open");
      policyModal.setAttribute("aria-hidden", "true");
      updateScrollLock();
    };

    const showSubmitComplete = () => {
      inquiryHero.classList.add("is-submitted");
    };

    consentCheckbox.addEventListener("click", () => {
      agreed = !agreed;
      renderConsent();
    });

    openPolicyModal.addEventListener("click", openModal);

    closeModalButtons.forEach((button) => {
      button.addEventListener("click", closeModal);
    });

    agreePolicyButton.addEventListener("click", () => {
      agreed = true;
      renderConsent();
      closeModal();
    });

    inquiryForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!agreed) {
        return;
      }
      showSubmitComplete();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && policyModal.classList.contains("is-open")) {
        closeModal();
      }
    });
  };

  const initAnchorNav = () => {
    if (!document.getElementById("main")) {
      return;
    }

    const header = document.querySelector(".header");
    const mobileTabNav = document.querySelector(".mobile-tab-nav");
    const mobileTabLinks = mobileTabNav
      ? Array.from(mobileTabNav.querySelectorAll(".mobile-tab-nav__link[href^='#']"))
      : [];
    const mqMobile = window.matchMedia("(max-width: 1024px)");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let anchorNavSession = 0;

    const getNavOffset = () => {
      let offset = header?.offsetHeight ?? 0;
      if (mqMobile.matches && mobileTabNav) {
        offset += mobileTabNav.offsetHeight;
      }
      return offset;
    };

    const setActiveMobileTab = (hash) => {
      if (!hash) {
        return;
      }
      mobileTabLinks.forEach((link) => {
        link.classList.toggle("is-active", link.getAttribute("href") === hash);
      });
    };

    const updateActiveMobileTabFromScroll = () => {
      if (!mqMobile.matches || !mobileTabLinks.length) {
        return;
      }

      const section3 = document.querySelector("#section3");
      const section7 = document.querySelector("#section7");
      const scrollMarker = window.scrollY + getNavOffset() + 1;
      let activeHash = "#section1";

      if (section7 && scrollMarker >= section7.offsetTop) {
        activeHash = "#section7";
      } else if (section3 && scrollMarker >= section3.offsetTop) {
        activeHash = "#section3";
      }

      setActiveMobileTab(activeHash);
    };

    const finalizeScrollSync = () => {
      if (typeof ScrollTrigger !== "undefined") {
        ScrollTrigger.refresh();
      }
      window.LandingGsapPc?.reconcileScrollState?.();
      window.__landingUpdateHeaderScrolled?.();
      updateActiveMobileTabFromScroll();
    };

    const waitForScrollEnd = (callback) => {
      if (prefersReducedMotion.matches) {
        callback();
        return;
      }

      let done = false;
      const finish = () => {
        if (done) {
          return;
        }
        done = true;
        window.clearTimeout(timeoutId);
        callback();
      };
      const timeoutId = window.setTimeout(finish, 4000);

      if ("onscrollend" in window) {
        window.addEventListener("scrollend", finish, { once: true, passive: true });
      }

      let lastY = window.scrollY;
      let stableFrames = 0;
      const check = () => {
        if (done) {
          return;
        }
        const y = window.scrollY;
        if (y === lastY) {
          stableFrames += 1;
          if (stableFrames >= 4) {
            finish();
            return;
          }
        } else {
          stableFrames = 0;
          lastY = y;
        }
        requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
    };

    const resolveScrollTop = (target) => {
      if (typeof ScrollTrigger !== "undefined") {
        ScrollTrigger.refresh();
      }

      const headerOffset = getNavOffset();
      const anchorTop = window.LandingGsapPc?.resolveAnchorScrollTop?.(target, headerOffset);
      if (anchorTop != null) {
        return anchorTop;
      }

      return Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerOffset);
    };

    const scrollToTarget = (target, hash) => {
      const session = ++anchorNavSession;
      window.LandingGsapPc?.abortTransientState?.();
      window.LandingGsapPc?.prepareAnchorNavigation?.(target);

      const top = resolveScrollTop(target);
      const distance = Math.abs(window.scrollY - top);
      const useSmooth = !prefersReducedMotion.matches && distance >= 2;

      if (hash) {
        setActiveMobileTab(hash);
      }

      const complete = () => {
        if (session !== anchorNavSession) {
          return;
        }
        const snapTop = resolveScrollTop(target);
        if (Math.abs(window.scrollY - snapTop) > 2) {
          window.scrollTo({ top: snapTop, behavior: "auto" });
        }
        finalizeScrollSync();
      };

      window.scrollTo({
        top,
        behavior: useSmooth ? "smooth" : "auto"
      });

      if (useSmooth) {
        waitForScrollEnd(complete);
        return;
      }

      requestAnimationFrame(() => {
        requestAnimationFrame(complete);
      });
    };

    const bindAnchorLink = (link) => {
      link.addEventListener("click", (event) => {
        const hash = link.getAttribute("href");
        if (!hash || hash === "#") {
          return;
        }

        const target = document.querySelector(hash);
        if (!target) {
          return;
        }

        event.preventDefault();
        scrollToTarget(target, hash);
      });
    };

    document.querySelectorAll(".header .nav-links a[href^='#']").forEach(bindAnchorLink);
    mobileTabLinks.forEach(bindAnchorLink);

    window.addEventListener("scroll", updateActiveMobileTabFromScroll, { passive: true });
    window.addEventListener("resize", updateActiveMobileTabFromScroll, { passive: true });
    updateActiveMobileTabFromScroll();
  };

  const initDeviceCarousels = () => {
    const mqMobile = window.matchMedia("(max-width: 1024px)");
    const SWIPE_THRESHOLD = 42;

    document.querySelectorAll("#section3 .divice-pc, #section4 .divice-mo").forEach((panel) => {
      const slide = panel.querySelector(".device-slide");
      const items = panel.querySelectorAll(".device-slide .item");
      const dots = panel.querySelectorAll(".device-dots .dot");
      if (!slide || !items.length || !dots.length || items.length !== dots.length) {
        return;
      }

      let activeIndex = 0;

      const setSlide = (nextIndex) => {
        activeIndex = (nextIndex + items.length) % items.length;
        items.forEach((item, index) => {
          item.classList.toggle("is-active", index === activeIndex);
        });
        dots.forEach((dot, index) => {
          const isActive = index === activeIndex;
          dot.classList.toggle("is-active", isActive);
          dot.setAttribute("aria-selected", isActive ? "true" : "false");
          dot.tabIndex = isActive ? 0 : -1;
        });
      };

      if (panel.dataset.deviceCarouselReady === "true") {
        setSlide(activeIndex);
        return;
      }

      dots.forEach((dot, index) => {
        dot.addEventListener("click", (event) => {
          event.stopPropagation();
          setSlide(index);
        });
      });

      let touchStartX = 0;
      let touchStartY = 0;
      let tracking = false;

      slide.addEventListener(
        "touchstart",
        (event) => {
          if (!mqMobile.matches) {
            return;
          }
          const touch = event.changedTouches[0];
          touchStartX = touch.clientX;
          touchStartY = touch.clientY;
          tracking = true;
        },
        { passive: true }
      );

      slide.addEventListener(
        "touchend",
        (event) => {
          if (!mqMobile.matches || !tracking) {
            return;
          }
          tracking = false;
          const touch = event.changedTouches[0];
          const deltaX = touch.clientX - touchStartX;
          const deltaY = touch.clientY - touchStartY;
          if (Math.abs(deltaX) < SWIPE_THRESHOLD || Math.abs(deltaX) < Math.abs(deltaY)) {
            return;
          }
          setSlide(deltaX < 0 ? activeIndex + 1 : activeIndex - 1);
        },
        { passive: true }
      );

      slide.addEventListener("touchcancel", () => {
        tracking = false;
      });

      panel.dataset.deviceCarouselReady = "true";
      setSlide(0);
    });
  };

  initHeader();
  initInquiry();
  initAnchorNav();
  initDeviceCarousels();
})();
