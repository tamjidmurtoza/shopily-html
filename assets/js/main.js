(() => {
  "use strict";

  /*
  |--------------------------------------------------------------------------
  | Template Name: Shopily
  | Author: Laralink
  | Version: 1.0.0
  |--------------------------------------------------------------------------
  |--------------------------------------------------------------------------
  | TABLE OF CONTENTS:
  |--------------------------------------------------------------------------
  |
  | 00. Helpers
  | 01. Mobile Menu
  | 02. Sticky Header (see 35)
  | 03. Header Dropdowns (language, account, all categories)
  | 04. Light / Dark Mode Toggle
  | 04.1 LTR / RTL Demo Switcher
  | 05. Sidebar Menu
  | 06. Dynamic Background
  | 07. Swiper Slider
  | 08. Modal Video
  | 09. Scroll Up
  | 10. Review
  | 11. Offer Countdown Timer
  | 12. Tabs
  | 13. List And Grid View
  | 14. Increment Decrement
  | 15. Cart Drawer Open / Close
  | 16. Floating Filter Open / Close
  | 17. Review Option Open / Close
  | 18. Address Modal Open / Close
  | 19. Add Card Modal Open / Close
  | 20. Image Zoom
  | 21. Progress Bar
  | 22. Coupon Code Copy
  | 23. Liquor Age Confirm Modal
  | 24. Dialog Helpers
  | 25. Product Quick View
  | 26. Auth Forms
  | 27. Order Tracking, Invoice, Compare, Store Search
  | 28. Newsletter Popup
  | 29. Cookie Consent
  | 30. Custom Select (Tom Select)
  | 31. Current Year
  | 32. Viewport Width Variable (--cs-vw)
  | 33. Header Search Modal (under 992px)
  | 34. Keep Header Dropdowns On Screen
  | 35. Sticky Header (hides on scroll down, shows on scroll up)
  | 36. Preloader
  |
  */

  /*=============================================================
    00. Helpers
  ===============================================================*/
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [
    ...scope.querySelectorAll(selector),
  ];
  const on = (selector, event, handler) =>
    $$(selector).forEach((el) => el.addEventListener(event, handler));
  const siblings = (el) =>
    el.parentElement
      ? [...el.parentElement.children].filter((child) => child !== el)
      : [];

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const duration = (ms) => (reduceMotion ? 0 : ms);

  const storage = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {
        /* storage unavailable (private mode, blocked site data) */
      }
    },
  };

  const isHidden = (el) => getComputedStyle(el).display === "none";

  // Height animations (replacement for jQuery slideUp / slideDown / slideToggle)
  const runningSlides = new WeakMap();

  function slide(el, open, ms = 400) {
    if (!el) return;

    // Reverse from the current height when an animation is still running
    const running = runningSlides.get(el);
    const currentHeight = el.offsetHeight;
    running?.animation.cancel();

    const wasHidden = !running && isHidden(el);
    if (open) {
      el.style.display = "";
      if (isHidden(el)) el.style.display = "block";
    } else if (wasHidden) {
      return;
    }

    const from = running
      ? currentHeight
      : open && wasHidden
        ? 0
        : el.offsetHeight;
    const to = open ? el.scrollHeight : 0;
    const finish = () => {
      runningSlides.delete(el);
      el.style.overflow = "";
      if (!open) el.style.display = "none";
    };

    if (!duration(ms) || from === to) {
      finish();
      return;
    }

    el.style.overflow = "hidden";
    const animation = el.animate(
      [{ height: `${from}px` }, { height: `${to}px` }],
      { duration: ms, easing: "ease" },
    );
    runningSlides.set(el, { animation, open });
    animation.onfinish = finish;
  }

  const slideUp = (el, ms) => slide(el, false, ms);
  const slideToggle = (el, ms) => {
    const running = runningSlides.get(el);
    slide(el, running ? !running.open : isHidden(el), ms);
  };

  function fade(el, show, ms = 400) {
    if (show) {
      el.style.display = "";
      if (isHidden(el)) el.style.display = "block";
    }
    const animation = el.animate(
      [{ opacity: show ? 0 : 1 }, { opacity: show ? 1 : 0 }],
      {
        duration: duration(ms),
        easing: "ease",
      },
    );
    return animation.finished.then(() => {
      if (!show) el.style.display = "none";
    });
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /*--------------------------------------------------------------
    Scripts initialization
  --------------------------------------------------------------*/
  let scrollTicking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        showScrollUp();
        scrollTicking = false;
      });
    },
    { passive: true },
  );

  /*===========================================================
    33. Header Search Modal
    Under 992px the inline header search is hidden (CSS) and the
    [data-search-open] button next to the account button opens
    this modal instead. Built once, on first open.
  ============================================================*/
  function headerSearchModal() {
    const toggles = $$("[data-search-open]");
    if (!toggles.length) return;
    let modal = null;

    function build() {
      const source = $(".cs_site_header .cs_header_search");
      const action = source?.getAttribute("action") || "#";
      const placeholder =
        $(".cs_header_search_input", source || document)?.getAttribute(
          "placeholder",
        ) || "Search products";
      document.body.insertAdjacentHTML(
        "beforeend",
        `<div class="cs_qv_modal cs_search_modal" id="headerSearchModal" role="dialog" aria-modal="true" aria-labelledby="headerSearchTitle" aria-hidden="true">
          <div class="cs_qv_overlay" data-search-close></div>
          <div class="cs_qv_dialog cs_search_dialog">
            <button type="button" class="cs_qv_close" aria-label="Close search" data-search-close><i class="fa-solid fa-xmark"></i></button>
            <h2 class="cs_search_modal_title" id="headerSearchTitle">Search products</h2>
            <form action="${action}" class="cs_search_modal_form" role="search">
              <input type="search" name="search" placeholder="${placeholder}" aria-label="Search products">
              <button type="submit" aria-label="Search"><i class="fa-solid fa-magnifying-glass"></i></button>
            </form>
          </div>
        </div>`,
      );
      modal = $("#headerSearchModal");
      $$("[data-search-close]", modal).forEach((el) =>
        el.addEventListener("click", () => closeDialog(modal)),
      );
    }

    toggles.forEach((btn) =>
      btn.addEventListener("click", () => {
        if (!modal) build();
        openDialog(modal);
        $("input", modal)?.focus();
      }),
    );

    // Back on a wide screen the inline search returns: don't leave the modal open
    window
      .matchMedia("(min-width: 992px)")
      .addEventListener?.("change", (e) => {
        if (e.matches && modal?.classList.contains("active"))
          closeDialog(modal);
      });
  }

  /*===========================================================
    34. Keep Header Dropdowns On Screen
  ============================================================*/
  function headerDropdownsInView() {
    const gutter = 8;
    const selector =
      ".cs_site_header .cs_header_dropdown, .cs_site_header .cs_nav_list ul";

    const fit = () => {
      const vw = document.documentElement.clientWidth;
      const els = $$(selector);
      els.forEach((el) => {
        el.style.transition = "none";
        el.style.translate = "";
      });
      els.forEach((el) => {
        if (getComputedStyle(el).position !== "absolute") return;
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        let shift = 0;
        if (r.right > vw - gutter) shift = vw - gutter - r.right;
        if (r.left + shift < gutter) shift = gutter - r.left;
        if (shift) el.style.translate = `${Math.round(shift)}px 0`;
      });
      void document.body.offsetWidth;
      els.forEach((el) => (el.style.transition = ""));
    };

    let timer = null;
    window.addEventListener(
      "resize",
      () => {
        clearTimeout(timer);
        timer = setTimeout(fit, 150);
      },
      { passive: true },
    );
    window.addEventListener("load", fit);
    document.fonts?.ready.then(fit);
    fit();
  }

  /*===========================================================
    35. Sticky Header
  ============================================================*/
  function hideOnScrollHeader() {
    const header = $(".cs_site_header");
    if (!header) return;
    let lastY = window.scrollY;

    const isBusy = () =>
      header.classList.contains("active") ||
      !!$(".cs_header_dropdown_wrap.active", header) ||
      header.matches(":focus-within");

    const update = () => {
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY;
      header.classList.toggle("cs_stuck", y > 0);
      if (Math.abs(delta) < 5) return;
      const hide = delta > 0 && y > header.offsetHeight && !isBusy();
      header.classList.toggle("cs_hidden", hide);
      lastY = y;
    };

    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  /*===========================================================
    32. Viewport Width Variable
  ============================================================*/
  function viewportWidthVar() {
    const root = document.documentElement;
    const set = () =>
      root.style.setProperty("--cs-vw", `${root.clientWidth / 100}px`);
    set();
    window.addEventListener("resize", set, { passive: true });
    window.addEventListener("load", set);
  }

  /*===========================================================
    Slider controls within 1920px
    On screens wider than 1920px, slider arrows / dots that are placed
    against a full-width section drift to the screen edges. Shift any
    control outside the centred 1920px area inward by the extra space,
    so it sits where it does on a 1920px screen.
  ============================================================*/
  function sliderControlsInView() {
    const MAX = 1920;
    const controls = $$(".cs_left_arrow, .cs_right_arrow, .swiper-pagination");
    if (!controls.length) return;

    const update = () => {
      const width = document.documentElement.clientWidth;
      const gutter = Math.max(0, (width - MAX) / 2);
      controls.forEach((el) => (el.style.translate = ""));
      if (!gutter) return;
      // Measure everything first, then write, to avoid layout thrashing.
      // These controls are offset by a % of the screen width, so scale their
      // distance from the edge back to a 1920px screen, then add the gutter.
      const scale = MAX / width;
      const shifts = controls.map((el) => {
        const box = el.getBoundingClientRect();
        if (!box.width) return 0;
        if (box.left < gutter - 1) {
          const edge = box.left;
          return gutter + edge * scale - edge;
        }
        if (box.right > width - gutter + 1) {
          const edge = width - box.right;
          return -(gutter + edge * scale - edge);
        }
        return 0;
      });
      controls.forEach((el, i) => {
        if (shifts[i]) el.style.translate = `${shifts[i]}px 0`;
      });
    };

    let frame;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("load", schedule);
  }

  function init() {
    preloader();
    viewportWidthVar();
    mainNav();
    headerDropdown();
    themeModeToggle();
    directionSwitcher();
    sidebarMenu();
    dynamicBackground();
    swiperInit();
    sliderControlsInView();
    modalVideo();
    scrollUp();
    review();
    offerCountdownTimer();
    tabs();
    listAndGridView();
    incrementDecrement();
    cartDrawerToggle();
    filterOptionToggle();
    reviewOptionToggle();
    addressModalToggle();
    cardModalToggle();
    imageZoom();
    progressBar();
    copyCouponCode();
    ageConfirmModal();
    dialogKeyboard();
    quickView();
    authForms();
    shopTools();
    newsletterPopup();
    cookieConsent();
    customSelect();
    currentYear();
    headerSearchModal();
    headerDropdownsInView();
    hideOnScrollHeader();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  /*=============================================================
    01. Mobile Menu
  ===============================================================*/
  function mainNav() {
    $$(".cs_nav").forEach((nav) =>
      nav.insertAdjacentHTML(
        "beforeend",
        '<button type="button" class="cs_menu_toggle" aria-label="Toggle menu" aria-expanded="false"><span></span></button>',
      ),
    );
    $$(".menu-item-has-children").forEach((item) => {
      const label = ($(":scope > a", item)?.textContent || "")
        .trim()
        .replace(/[<>"&]/g, "");
      item.insertAdjacentHTML(
        "beforeend",
        `<button type="button" class="cs_menu_dropdown_toggle" aria-expanded="false" aria-label="Toggle ${label || "sub"} menu"><span></span></button>`,
      );
    });

    $$(
      '.cs_site_header[data-menu-toggle="actions"] .cs_header_actions',
    ).forEach((actions) =>
      actions.insertAdjacentHTML(
        "beforeend",
        '<button type="button" class="cs_menu_toggle" aria-label="Toggle menu" aria-expanded="false"><span></span></button>',
      ),
    );

    on(".cs_menu_toggle", "click", (e) => {
      const toggle = e.currentTarget;
      const header = toggle.closest(".cs_site_header");
      const nav = toggle.closest(".cs_nav") || (header && $(".cs_nav", header));
      const open = !toggle.classList.contains("active");

      new Set([
        toggle,
        ...(header ? $$(".cs_menu_toggle", header) : []),
      ]).forEach((el) => {
        el.classList.toggle("active", open);
        el.setAttribute("aria-expanded", String(open));
      });
      if (nav)
        $$(":scope > .cs_nav_list_wrap", nav).forEach((el) =>
          el.classList.toggle("active", open),
        );
      $$(".cs_site_header").forEach((el) =>
        el.classList.toggle("active", open),
      );
    });

    on(".cs_menu_dropdown_toggle", "click", (e) => {
      const toggle = e.currentTarget;
      const expanded = toggle.classList.toggle("active");
      toggle.setAttribute("aria-expanded", String(expanded));
      siblings(toggle)
        .filter((el) => el.matches("ul"))
        .forEach((ul) => slideToggle(ul));
      toggle.parentElement.classList.toggle("active");
    });
  }

  /*=============================================================
    03. Header Dropdowns
  ===============================================================*/
  function headerDropdown() {
    on(".cs_header_dropdown_btn", "click", (e) => {
      const btn = e.currentTarget;
      const wrap = btn.closest(".cs_header_dropdown_wrap");
      e.preventDefault();
      e.stopPropagation();
      $$(".cs_header_dropdown_wrap.active")
        .filter((el) => el !== wrap)
        .forEach((el) => el.classList.remove("active"));
      if (!wrap) return;
      const isOpen = wrap.classList.toggle("active");
      btn.setAttribute("aria-expanded", isOpen);
    });

    document.addEventListener("click", (e) => {
      if (e.target.closest(".cs_header_dropdown_wrap")) return;
      $$(".cs_header_dropdown_wrap.active").forEach((wrap) => {
        wrap.classList.remove("active");
        $$(".cs_header_dropdown_btn", wrap).forEach((btn) =>
          btn.setAttribute("aria-expanded", false),
        );
      });
    });
  }

  /*=============================================================
    04. Light / Dark Mode Toggle
  ===============================================================*/
  function themeModeToggle() {
    const storageKey = "shopily-theme";
    const body = document.body;
    const savedTheme = storage.get(storageKey);
    if (savedTheme === "dark") {
      body.classList.add("cs_dark");
    } else if (savedTheme === "light") {
      body.classList.remove("cs_dark");
    }

    const toggles = $$(".cs_mode_toggle");
    const syncPressed = (isDark) =>
      toggles.forEach((toggle) => toggle.setAttribute("aria-pressed", isDark));

    syncPressed(body.classList.contains("cs_dark"));
    toggles.forEach((toggle) =>
      toggle.addEventListener("click", () => {
        const isDark = body.classList.toggle("cs_dark");
        syncPressed(isDark);
        storage.set(storageKey, isDark ? "dark" : "light");
      }),
    );
  }

  /*=============================================================
    04.1 LTR / RTL Demo Switcher
    The direction is applied before first paint by the inline
    script after <body> (reads ?dir=rtl|ltr or the saved choice).
    Set DIR_SWITCHER to false to remove the floating demo button.
  ===============================================================*/
  const DIR_SWITCHER = true;

  function directionSwitcher() {
    if (!DIR_SWITCHER) return;
    const isRtl = document.documentElement.getAttribute("dir") === "rtl";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cs_dir_switcher";
    btn.textContent = isRtl ? "LTR" : "RTL";
    btn.setAttribute(
      "aria-label",
      isRtl ? "Switch to left-to-right layout" : "Switch to right-to-left layout",
    );
    btn.addEventListener("click", () => {
      const next = isRtl ? "ltr" : "rtl";
      storage.set("shopily-dir", next);
      const url = new URL(window.location.href);
      url.searchParams.set("dir", next);
      window.location.href = url.toString();
    });
    document.body.appendChild(btn);
  }

  /*=============================================================
    05. Sidebar Menu
  ===============================================================*/
  function sidebarMenu() {
    on(".sidebar_toggler", "click", (e) => {
      const toggler = e.currentTarget;
      const isActive = toggler.classList.toggle("active");
      toggler.innerHTML = isActive
        ? '<i class="fa-solid fa-chevron-left"></i>'
        : '<i class="fa-solid fa-chevron-right"></i>';
      toggler.parentElement.classList.toggle("active");
    });

    on(".cs_side_header .menu-item-has-children > a", "click", (e) => {
      e.preventDefault();
      const link = e.currentTarget;
      const item = link.parentElement;

      siblings(link)
        .filter((el) => el.matches("ul"))
        .forEach((ul) => slideToggle(ul));
      item.classList.toggle("active");

      siblings(item)
        .filter((el) => el.matches(".menu-item-has-children"))
        .forEach((sibling) => {
          sibling.classList.remove("active");
          [...sibling.children]
            .filter((child) => child.matches("ul"))
            .forEach((ul) => slideUp(ul));
        });
    });
  }

  /*=============================================================
    06. Dynamic Background
  ===============================================================*/
  function dynamicBackground() {
    $$("[data-src]").forEach((el) => {
      el.style.backgroundImage = `url(${el.dataset.src})`;
    });
  }

  /*=============================================================
    07. Swiper Slider
  ===============================================================*/
  function swiperInit() {
    if (typeof Swiper === "undefined") return;

    $$(".cs_slider").forEach((slider) => {
      const container = $(".cs_slider_container", slider);
      const swiperWrapper = $(".swiper-wrapper", slider);
      const status = $(".cs_slider_number", slider);
      if (!container || !swiperWrapper) return;

      const data = container.dataset;
      const int = (value, fallback) => {
        const n = parseInt(value, 10);
        return Number.isNaN(n) ? fallback : n;
      };

      // Read data attributes
      let autoPlayVar = int(data.autoplay, 0);
      let autoplaySpdVar = 6000;
      if (autoPlayVar > 1) {
        autoplaySpdVar = autoPlayVar;
        autoPlayVar = 1;
      }

      const speedVar = int(data.speed, 0) || 600;
      const loopVar = Boolean(int(data.loop, 0));
      const centerVar = Boolean(int(data.center, 0));
      const fadeVar = int(data.fadeSlide, 0) === 1;
      const gapVar = int(data.gap, 24);
      let slidesPerView = int(data.slidesPerView, 0) || 3;

      // Responsive breakpoints
      let breakpoints = {};
      if (data.slidesPerView === "responsive") {
        const size = (key, fallback) => int(data[key], 0) || fallback;
        breakpoints = {
          1400: {
            slidesPerView: size("xxlSlides", 3),
            spaceBetween: size("xxlGap", gapVar),
          },
          1200: {
            slidesPerView: size("xlSlides", 3),
            spaceBetween: size("xlGap", gapVar),
          },
          1024: {
            slidesPerView: size("lgSlides", 3),
            spaceBetween: size("lgGap", gapVar),
          },
          768: {
            slidesPerView: size("mdSlides", 2),
            spaceBetween: size("mdGap", gapVar),
          },
          575: {
            slidesPerView: size("smSlides", 1),
            spaceBetween: size("smGap", gapVar),
          },
          0: {
            slidesPerView: size("xsSlides", 1),
            spaceBetween: size("xsGap", gapVar),
          },
        };
        slidesPerView = int(data.addSlides, 0) || 3;
      }

      // Navigation & pagination
      const paginationEl = $(".swiper-pagination", slider);

      // Count the real slides before Swiper adds any loop helpers
      const totalSlides = $$(":scope > .swiper-slide", swiperWrapper).length;
      const renderStatus = (swiper) => {
        if (!status) return;
        const current = swiper.realIndex + 1;
        status.innerHTML = `
              <span class="cs_current_number" data-number="${current}"><span>${current}</span></span>
              <span class="cs_slider_number_seperator"></span>
              <span class="cs_total_numbers" data-number="${totalSlides}"><span>${totalSlides}</span></span>
            `;
      };

      new Swiper(container, {
        loop: loopVar,
        speed: speedVar,
        slidesPerView,
        slidesPerGroup: 1,
        spaceBetween: gapVar,
        centeredSlides: centerVar,
        effect: fadeVar ? "fade" : "slide",
        autoplay:
          autoPlayVar && !reduceMotion
            ? { delay: autoplaySpdVar, disableOnInteraction: false }
            : false,
        navigation: {
          nextEl: $(".cs_right_arrow", slider),
          prevEl: $(".cs_left_arrow", slider),
        },
        pagination: paginationEl ? { el: paginationEl, clickable: true } : {},
        breakpoints,
        on: {
          init: renderStatus,
          slideChange: renderStatus,
        },
      });
    });

    /*================================================
      Product Single Slider
    ==================================================*/
    if ($(".cs_single_product_slider")) {
      const productNav = new Swiper(".cs_single_product_nav", {
        spaceBetween: 20,
        slidesPerView: 5,
        freeMode: true,
        navigation: false,
        watchSlidesProgress: true,
        breakpoints: {
          320: { slidesPerView: 3, spaceBetween: 10 },
          450: { slidesPerView: 4, spaceBetween: 30 },
          768: { slidesPerView: 5, spaceBetween: 20 },
          1024: { slidesPerView: 5, spaceBetween: 20 },
        },
      });

      // Initialize Main slider with connection to thumbnails
      new Swiper(".cs_single_product_slider", {
        spaceBetween: 0,
        slidesPerView: 1,
        effect: "slide",
        fadeEffect: { crossFade: true },
        thumbs: { swiper: productNav },
        loop: false,
        autoplay: false,
      });
    }
  }

  /*=============================================================
    08. Modal Video
  ===============================================================*/
  function modalVideo() {
    if (!$(".cs_video_open")) return;

    document.body.insertAdjacentHTML(
      "beforeend",
      `
        <div class="cs_video_popup">
          <div class="cs_video_popup-overlay"></div>
          <div class="cs_video_popup-content">
            <div class="cs_video_popup-layer"></div>
            <div class="cs_video_popup_container">
              <div class="cs_video_popup-align">
                <div class="embed-responsive embed-responsive-16by9">
                  <iframe class="embed-responsive-item" src="about:blank"></iframe>
                </div>
              </div>
              <div class="cs_video_popup_close"></div>
            </div>
          </div>
        </div>
      `,
    );

    const popup = $(".cs_video_popup");
    const iframe = $(".cs_video_popup_container iframe");

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest(".cs_video_open");
      if (!trigger) return;
      e.preventDefault();
      iframe.src = trigger.getAttribute("href");
      popup.classList.add("active");
    });

    on(".cs_video_popup_close, .cs_video_popup-layer", "click", (e) => {
      e.preventDefault();
      popup.classList.remove("active");
      document.documentElement.classList.remove("overflow-hidden");
      iframe.src = "about:blank";
    });
  }

  /*=============================================================
    09. Scroll Up
  ===============================================================*/
  function scrollUp() {
    on(".cs_scrollup", "click", (e) => {
      e.preventDefault();
      window.scrollTo(0, 0);
    });
  }

  /* For Scroll Up */
  function showScrollUp() {
    const active = window.scrollY >= 350;
    $$(".cs_scrollup").forEach((btn) => btn.classList.toggle("active", active));
  }

  /*=============================================================
    10. Review
  ===============================================================*/
  function review() {
    $$(".cs_rating").forEach((rating) => {
      const width = `${parseFloat(rating.dataset.rating) * 20}%`;
      $$(".cs_rating_percentage", rating).forEach(
        (bar) => (bar.style.width = width),
      );
    });

    // Customer feedback stars
    // (role="radiogroup": click, Enter/Space and arrow keys all work)
    const rate = (star) => {
      const group = star.parentElement;
      const all = [...group.children];
      const index = all.indexOf(star);
      all.forEach((el, i) => {
        el.classList.toggle("fa-solid", i <= index);
        el.setAttribute("aria-checked", String(i === index));
        el.tabIndex = i === index ? 0 : -1;
      });
      group.dataset.rating = String(index + 1);
    };
    on(".cs_input_rating i", "click", (e) => rate(e.currentTarget));
    on(".cs_input_rating i", "keydown", (e) => {
      const star = e.currentTarget;
      const rtl = document.documentElement.dir === "rtl";
      const next = rtl ? "ArrowLeft" : "ArrowRight";
      const prev = rtl ? "ArrowRight" : "ArrowLeft";
      let target = null;
      if (e.key === "Enter" || e.key === " ") target = star;
      else if (e.key === next || e.key === "ArrowUp")
        target = star.nextElementSibling;
      else if (e.key === prev || e.key === "ArrowDown")
        target = star.previousElementSibling;
      if (!target) return;
      e.preventDefault();
      rate(target);
      target.focus();
    });
  }

  /*===========================================================
    11. Offer Countdown Timer
  =============================================================*/
  function offerCountdownTimer() {
    const countdownEl = $(".cs_countdown");
    if (!countdownEl) return;

    // data-endtime accepts:
    //  - a number of hours (e.g. "720" = 30 days): an evergreen offer. The
    //    deadline is remembered per page, so reloading keeps counting down,
    //    and a new cycle starts automatically when it runs out (never "Ended").
    //  - a fixed date ("2027-12-31T23:59:59"): shows "Offer Ended" after it.
    const rawEnd = (countdownEl.dataset.endtime || "").trim();
    const isRelative = /^\d+(\.\d+)?$/.test(rawEnd);
    const cycle = isRelative ? Number(rawEnd) * 60 * 60 * 1000 : 0;
    const storeKey = `shopily-countdown:${window.location.pathname}`;
    let endTime;
    if (isRelative) {
      const saved = parseInt(storage.get(storeKey), 10);
      endTime = saved > Date.now() && saved - Date.now() <= cycle ? saved : Date.now() + cycle;
      storage.set(storeKey, String(endTime));
    } else {
      endTime = new Date(rawEnd).getTime();
    }
    if (Number.isNaN(endTime) || (isRelative && !cycle)) return;
    const hoursEl = $("#cs_hours", countdownEl);
    const minutesEl = $("#cs_minutes", countdownEl);
    const secondsEl = $("#cs_seconds", countdownEl);
    const setText = (el, value) => el && (el.textContent = value);

    let timer;
    const updateCountdown = () => {
      if (isRelative && endTime <= Date.now()) {
        // evergreen offer: roll over to the next cycle
        while (endTime <= Date.now()) endTime += cycle;
        storage.set(storeKey, String(endTime));
      }
      const countdownTime = endTime - Date.now();

      if (countdownTime > 0) {
        const hours = Math.floor(countdownTime / (1000 * 60 * 60));
        const minutes = Math.floor(
          (countdownTime % (1000 * 60 * 60)) / (1000 * 60),
        );
        const seconds = Math.floor((countdownTime % (1000 * 60)) / 1000);

        setText(hoursEl, String(hours).padStart(2, "0"));
        setText(minutesEl, String(minutes).padStart(2, "0"));
        setText(secondsEl, String(seconds).padStart(2, "0"));
      } else {
        clearInterval(timer);
        countdownEl.textContent = "Offer Ended";
      }
    };

    timer = setInterval(updateCountdown, 1000);
    updateCountdown();
  }

  /*===========================================================
    12. Tabs
  =============================================================*/
  function tabs() {
    on(".cs_tab_links a", "click", (e) => {
      e.preventDefault();
      const link = e.currentTarget;
      const target = link.getAttribute("href");

      let panels = [];
      try {
        panels = $$(`.cs_tabs ${target}`);
      } catch {}
      panels.forEach((panel) => {
        panel.classList.add("active");
        siblings(panel).forEach((el) => el.classList.remove("active"));
      });

      for (
        let li = link.parentElement?.closest("li");
        li;
        li = li.parentElement?.closest("li")
      ) {
        li.classList.add("active");
        siblings(li).forEach((el) => el.classList.remove("active"));
      }
    });
  }

  /*===========================================================
    13. List And Grid View
  ============================================================*/
  function listAndGridView() {
    const setView = (btn, addClass, removeClass) => {
      btn.classList.add("active");
      siblings(btn).forEach((el) => el.classList.remove("active"));
      $$(".cs_products_view").forEach((view) => {
        view.classList.add(addClass);
        view.classList.remove(removeClass);
      });
    };

    on(".cs_list_view", "click", (e) =>
      setView(
        e.currentTarget,
        "cs_products_list_style_1",
        "cs_products_grid_style_2",
      ),
    );
    on(".cs_grid_view", "click", (e) =>
      setView(
        e.currentTarget,
        "cs_products_grid_style_2",
        "cs_products_list_style_1",
      ),
    );
  }

  /*===========================================================
    14. Increment Decrement
  ============================================================*/
  function incrementDecrement() {
    const quantityInputs = (btn) =>
      siblings(btn).filter((el) => el.matches(".cs_quantity_input"));

    // Product page: "Total Price" = unit price (data-unit-price) x quantity
    const updateTotal = (input) => {
      const box = input.closest(".cs_product_shipping_info");
      const totalEl = box && $(".cs_toal_price_amount[data-unit-price]", box);
      if (!totalEl) return;
      const qty = Math.max(1, parseInt(input.value, 10) || 1);
      const unit = parseFloat(totalEl.dataset.unitPrice) || 0;
      totalEl.textContent = `$${(unit * qty).toFixed(2)}`;
    };

    on(".cs_increament", "click", (e) => {
      const inputs = quantityInputs(e.currentTarget);
      const count = parseInt(inputs[0]?.value, 10) || 1;
      inputs.forEach((input) => {
        input.value = count + 1;
        updateTotal(input);
      });
    });

    on(".cs_decreament", "click", (e) => {
      const inputs = quantityInputs(e.currentTarget);
      const count = parseInt(inputs[0]?.value, 10) || 1;
      if (count > 1)
        inputs.forEach((input) => {
          input.value = count - 1;
          updateTotal(input);
        });
    });

    // Typed quantities (clamped to 1 or more once the field loses focus)
    on(".cs_quantity_input", "input", (e) => updateTotal(e.currentTarget));
    on(".cs_quantity_input", "change", (e) => {
      const input = e.currentTarget;
      if (!(parseInt(input.value, 10) >= 1)) input.value = 1;
      updateTotal(input);
    });
  }

  /*===========================================================
    15. Cart Drawer Open / Close
  ============================================================*/
  function addToCartCount(qty = 1) {
    $$(".cs_header_cart_count").forEach((el) => {
      el.textContent = (parseInt(el.textContent, 10) || 0) + qty;
    });
  }

  // Shared open / close for the slide-in drawers and simple modals
  function toggleOverlay(selector, open) {
    $$(selector).forEach((el) => el.classList.toggle("active", open));
    document.body.classList.toggle("hidden", open);
  }

  function cartDrawerToggle() {
    // Add to cart: only update the header cart count
    on(".cs_add_to_cart_btn, .addToCartButton", "click", (e) => {
      e.preventDefault();
      addToCartCount();
    });

    // Header cart icon: open the drawer
    on(".cs_header_cart", "click", (e) => {
      if (!$(".cs_fullscreen_cart")) return;
      e.preventDefault();
      toggleOverlay(".cs_fullscreen_cart", true);
    });

    on("#cartCloseButton, .cs_cart_overlay", "click", () =>
      toggleOverlay(".cs_fullscreen_cart", false),
    );
  }

  /*===========================================================
    16. Floating Filter Open / Close
  ============================================================*/
  function filterOptionToggle() {
    on("#openFilterBtn", "click", () =>
      toggleOverlay(".cs_fullscreen_filter", true),
    );
    on("#filterCloseButton, .cs_filter_overlay", "click", () =>
      toggleOverlay(".cs_fullscreen_filter", false),
    );

    // Shop sidebar filter:
    const shopFilter = $(
      ".cs_products_with_filter > .cs_product_filter_style_1",
    );
    if (!shopFilter) return;
    const toggleShopFilter = (open) => {
      shopFilter.classList.toggle("active", open);
      $$(".cs_shop_filter_overlay").forEach((el) =>
        el.classList.toggle("active", open),
      );
      document.body.classList.toggle("hidden", open);
      $$("#openShopFilterBtn").forEach((el) =>
        el.setAttribute("aria-expanded", String(open)),
      );
    };
    on("#openShopFilterBtn", "click", () => toggleShopFilter(true));
    on("#shopFilterCloseBtn, .cs_shop_filter_overlay", "click", () =>
      toggleShopFilter(false),
    );
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && shopFilter.classList.contains("active"))
        toggleShopFilter(false);
    });
    window.matchMedia("(min-width: 992px)").addEventListener("change", (e) => {
      if (e.matches && shopFilter.classList.contains("active"))
        toggleShopFilter(false);
    });
  }

  /*===========================================================
    17. Review Option Open / Close
  ============================================================*/
  function reviewOptionToggle() {
    on("#openReviewBtn, .openReviewBtn", "click", () =>
      toggleOverlay("#reviewModal", true),
    );
    on("#reviewCloseButton, .cs_review_overlay", "click", () =>
      toggleOverlay("#reviewModal", false),
    );
  }

  /*===========================================================
    18. Address Modal Open / Close
  ============================================================*/
  function addressModalToggle() {
    on("#addressModalBtn", "click", () => toggleOverlay("#addressModal", true));
    on(".closeAddressModal", "click", () =>
      toggleOverlay(".cs_address_modal", false),
    );
  }

  /*===========================================================
    19. Add Card Modal Open / Close
  ============================================================*/
  function cardModalToggle() {
    on("#addCardModalBtn", "click", (e) => {
      toggleOverlay("#cardModal", true);
      $$(".cs_custom_checkbox input", e.currentTarget).forEach(
        (input) => (input.checked = true),
      );
    });
    on(".closeCardModal", "click", () => toggleOverlay("#cardModal", false));
  }

  /*===========================================================
    20. Image Zoom
  ============================================================*/
  function imageZoom() {
    $$(".cs_zoom_plus").forEach((box) => {
      const source = $("img", box);
      const url = source?.dataset.src || source?.currentSrc || source?.src;
      if (!url) return;

      const zoomImg = new Image();
      zoomImg.className = "zoomImg";
      zoomImg.alt = "";
      zoomImg.setAttribute("role", "presentation");

      zoomImg.addEventListener("load", () => {
        if (!/(absolute|fixed)/.test(getComputedStyle(box).position)) {
          box.style.position = "relative";
        }
        box.style.overflow = "hidden";
        Object.assign(zoomImg.style, {
          position: "absolute",
          top: "0",
          left: "0",
          opacity: "0",
          width: `${zoomImg.naturalWidth}px`,
          height: `${zoomImg.naturalHeight}px`,
          border: "none",
          maxWidth: "none",
          maxHeight: "none",
          pointerEvents: "none",
          transition: `opacity ${duration(120)}ms`,
        });
        box.append(zoomImg);
        box.style.cursor = "zoom-in";

        const move = (pageX, pageY) => {
          const rect = box.getBoundingClientRect();
          const x = Math.min(
            Math.max(pageX - (rect.left + window.scrollX), 0),
            rect.width,
          );
          const y = Math.min(
            Math.max(pageY - (rect.top + window.scrollY), 0),
            rect.height,
          );
          const ratioX = (zoomImg.naturalWidth - rect.width) / rect.width;
          const ratioY = (zoomImg.naturalHeight - rect.height) / rect.height;
          zoomImg.style.left = `${-(x * ratioX)}px`;
          zoomImg.style.top = `${-(y * ratioY)}px`;
        };
        const show = (visible) => (zoomImg.style.opacity = visible ? "1" : "0");

        box.addEventListener("mouseenter", (e) => {
          move(e.pageX, e.pageY);
          show(true);
        });
        box.addEventListener("mousemove", (e) => move(e.pageX, e.pageY));
        box.addEventListener("mouseleave", () => show(false));

        box.addEventListener(
          "touchstart",
          (e) => {
            const touch = e.touches[0];
            move(touch.pageX, touch.pageY);
            show(true);
          },
          { passive: true },
        );
        box.addEventListener(
          "touchmove",
          (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            move(touch.pageX, touch.pageY);
          },
          { passive: false },
        );
        box.addEventListener("touchend", () => show(false));
      });

      zoomImg.src = url;
    });
  }

  /*===========================================================
    21. Progress Bar
  ===========================================================*/
  function progressBar() {
    $$(".cs_progress").forEach((progress) => {
      const width = `${progress.dataset.progress}%`;
      $$(".cs_progress_in", progress).forEach(
        (bar) => (bar.style.width = width),
      );
    });
  }

  /*===========================================================
    22. Coupon Code Copy
  ===========================================================*/
  function copyCouponCode() {
    const showTooltip = async (message) => {
      // Remove existing tooltip if any
      $$(".cs_tooltip").forEach((el) => el.remove());

      const tooltip = document.createElement("span");
      tooltip.className = "cs_tooltip";
      tooltip.textContent = message;
      document.body.append(tooltip);

      // Fade in tooltip and remove after 2 seconds
      await fade(tooltip, true, 200);
      await wait(2000);
      await fade(tooltip, false, 300);
      tooltip.remove();
    };

    on(".cs_coupon_btn", "click", async (e) => {
      const couponCode = e.currentTarget.value;
      try {
        await navigator.clipboard.writeText(couponCode);
        showTooltip(`Copied: ${couponCode}`);
      } catch {
        /* clipboard unavailable (insecure context or permission denied) */
      }
    });

    on("#couponCodeToggler", "click", (e) => {
      siblings(e.currentTarget)
        .filter((el) => el.matches(".cs_coupon_code_container"))
        .forEach((el) => slideToggle(el, 250));
    });
  }

  /*=============================================================
    23. Liquor Age Confirm Modal
  ===============================================================*/
  function ageConfirmModal() {
    const modal = $("#ageConfirmModal");
    if (!modal) return;

    const storageKey = "liquorAgeVerified";
    if (storage.get(storageKey) === "true") return;

    const buttons = $$(".cs_age_modal_btn", modal);
    const first = buttons[0];
    const last = buttons.at(-1);
    const lockScroll = (lock) =>
      [document.documentElement, document.body].forEach((el) =>
        el.classList.toggle("cs_age_modal_open", lock),
      );

    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
    lockScroll(true);
    first?.focus();

    // Keep keyboard focus inside the dialog while it is open
    modal.addEventListener("keydown", (e) => {
      if (e.key !== "Tab" || !first) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    on("#ageConfirmYes", "click", () => {
      storage.set(storageKey, "true");
      modal.classList.remove("active");
      modal.setAttribute("aria-hidden", "true");
      lockScroll(false);
    });

    on("#ageConfirmNo", "click", () => {
      window.location.href = "../index.html";
    });
  }

  /*=============================================================
    24. Dialog helpers
  ===============================================================*/
  let dialogReturnFocus = null;

  function openDialog(dialog) {
    dialogReturnFocus = document.activeElement;
    dialog.classList.add("active");
    dialog.setAttribute("aria-hidden", "false");
    document.body.classList.add("hidden");
    $(".cs_qv_close", dialog)?.focus();
  }

  function closeDialog(dialog) {
    dialog.classList.remove("active");
    dialog.setAttribute("aria-hidden", "true");
    if (!$(".cs_qv_modal.active, .cs_newsletter_popup.active")) {
      document.body.classList.remove("hidden");
    }
    dialogReturnFocus?.focus();
  }

  function dialogKeyboard() {
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      $$(".cs_qv_modal.active, .cs_newsletter_popup.active").forEach(
        closeDialog,
      );
    });
  }

  // Path back to the site root
  function siteRoot() {
    const href =
      $('link[href*="assets/css/style"]')?.getAttribute("href") ?? "";
    return href.replace(/assets\/css\/style.*$/, "");
  }

  /*=============================================================
    25. Product Quick View
  ===============================================================*/
  function quickView() {
    const triggers =
      ".cs_view_btn:not(.cs_list_view):not(.cs_grid_view):not(.addToCartButton)";
    let modal = null;

    function build() {
      const root = siteRoot();
      document.body.insertAdjacentHTML(
        "beforeend",
        `<div class="cs_qv_modal" id="quickViewModal" role="dialog" aria-modal="true" aria-labelledby="quickViewTitle" aria-hidden="true">
          <div class="cs_qv_overlay"></div>
          <div class="cs_qv_dialog">
            <button type="button" class="cs_qv_close" aria-label="Close quick view"><i class="fa-solid fa-xmark"></i></button>
            <div class="cs_qv_body">
              <div class="cs_qv_media"><img src="" alt=""></div>
              <div class="cs_qv_info">
                <h2 class="cs_qv_title" id="quickViewTitle"></h2>
                <div class="cs_review_wrapper cs_fs_14"><div class="cs_rating"><div class="cs_rating_percentage"></div></div><p class="cs_reviews_count mb-0"></p></div>
                <div class="cs_qv_price"><span class="cs_qv_now"></span><s class="cs_qv_old"></s></div>
                <p class="mb-0">Crafted from quality materials and backed by our seller guarantee. Free returns within 30 days and secure checkout on every order.</p>
                <div class="cs_qv_actions">
                  <div class="cs_quantity_controls">
                    <button type="button" class="cs_quantity_button cs_qv_minus cs_center cs_radius_5 cs_primary_color" aria-label="Decrease quantity">−</button>
                    <input type="number" name="quantity" class="cs_quantity_input cs_center cs_primary_color" value="1" min="1" aria-label="Quantity">
                    <button type="button" class="cs_quantity_button cs_qv_plus cs_center cs_radius_5 cs_primary_color" aria-label="Increase quantity">+</button>
                  </div>
                  <button type="button" class="cs_btn_style_1 cs_accent_bg cs_white_color cs_radius_5 cs_qv_add"><span>Add To Cart</span></button>
                </div>
                <ul class="cs_qv_links">
                  <li><a href="#" class="cs_qv_details"><i class="fa-regular fa-file-lines"></i>View full details</a></li>
                  <li><a href="${root}compare.html"><i class="fa-solid fa-code-compare"></i>Add to compare</a></li>
                  <li><a href="${root}wishlist.html"><i class="fa-regular fa-heart"></i>Add to wishlist</a></li>
                </ul>
              </div>
            </div>
          </div>
        </div>`,
      );
      modal = $("#quickViewModal");
      const qtyInput = $(".cs_quantity_input", modal);

      modal.addEventListener("click", (e) => {
        if (e.target.closest(".cs_qv_close, .cs_qv_overlay")) {
          closeDialog(modal);
          return;
        }
        const stepBtn = e.target.closest(".cs_qv_plus, .cs_qv_minus");
        if (stepBtn) {
          const qty = parseInt(qtyInput.value, 10) || 1;
          qtyInput.value = stepBtn.classList.contains("cs_qv_plus")
            ? qty + 1
            : Math.max(1, qty - 1);
          return;
        }
        if (e.target.closest(".cs_qv_add")) {
          addToCartCount(parseInt(qtyInput.value, 10) || 1);
          closeDialog(modal);
        }
      });
    }

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest(triggers);
      const card = trigger?.closest('[class*="cs_product_style_"]');
      if (!card) return;
      e.preventDefault();
      if (!modal) build();

      const img = $("img", card);
      const title = $(".cs_product_title", card);
      const link =
        title?.querySelector("a")?.getAttribute("href") ||
        $('a[href*="product-details"]', card)?.getAttribute("href") ||
        "product-details.html";

      // Current price without any struck-through old price inside it
      const priceEl = $(".cs_price, .cs_product_price", card)?.cloneNode(true);
      priceEl
        ?.querySelectorAll(":scope > s, :scope > del")
        .forEach((el) => el.remove());
      const price = priceEl?.textContent.trim() ?? "";
      const oldPrice =
        $(".cs_compare_price, s, del", card)?.textContent.trim() ?? "";
      const rating = parseFloat($(".cs_rating", card)?.dataset.rating) || 0;
      const reviews = $(".cs_reviews_count", card)?.textContent.trim() ?? "";

      const modalImg = $(".cs_qv_media img", modal);
      modalImg.src = img?.getAttribute("src") ?? "";
      modalImg.alt = img?.getAttribute("alt") ?? "";
      $(".cs_qv_title", modal).textContent =
        title?.textContent.trim() || "Product";
      $(".cs_qv_now", modal).textContent = price;
      $(".cs_qv_old", modal).textContent = oldPrice;
      $(".cs_review_wrapper", modal).style.display = rating > 0 ? "" : "none";
      $(".cs_rating_percentage", modal).style.width = `${rating * 20}%`;
      $(".cs_reviews_count", modal).textContent = reviews;
      $(".cs_qv_details", modal).setAttribute("href", link);
      $(".cs_quantity_input", modal).value = 1;
      openDialog(modal);
    });
  }

  /*=============================================================
    26. Auth Forms
  ===============================================================*/
  function authForms() {
    on(".cs_password_toggle", "click", (e) => {
      const toggle = e.currentTarget;
      const input = siblings(toggle).find((el) => el.matches("input"));
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      toggle.setAttribute(
        "aria-label",
        show ? "Hide password" : "Show password",
      );
      $$("i", toggle).forEach((icon) => {
        icon.classList.toggle("fa-eye");
        icon.classList.toggle("fa-eye-slash");
      });
    });

    const roleTabs = $$(".cs_auth_tabs button");
    const signInForm = $("#signInForm");

    const selectRole = (role) => {
      roleTabs.forEach((tab) => {
        const active = tab.dataset.role === role;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", active);
      });
      signInForm?.setAttribute("data-role", role);
    };

    roleTabs.forEach((tab) =>
      tab.addEventListener("click", () => selectRole(tab.dataset.role)),
    );
    if (roleTabs.length && window.location.hash === "#seller")
      selectRole("seller");

    // Demo only: send the visitor to the matching dashboard
    signInForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      window.location.href =
        signInForm.getAttribute("data-role") === "seller"
          ? "seller/index.html"
          : "account-dashboard.html";
    });
  }

  /*=============================================================
    27. Order Tracking, Invoice, Compare, Store Search
  ===============================================================*/
  function shopTools() {
    $("#trackOrderForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      $$(".cs_track_result").forEach((el) => el.classList.add("active"));
      const orderId = $("#trackOrderId");
      if (orderId)
        orderId.textContent = $("#orderIdInput")?.value || "#5411101";
      $("#trackResult")?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
      });
    });

    on(".cs_print_invoice", "click", () => window.print());

    on(".cs_compare_remove", "click", (e) => {
      const cell = e.currentTarget.closest("td");
      if (!cell) return;
      const index = [...cell.parentElement.children].indexOf(cell);
      $$(".cs_compare_table tr").forEach((row) =>
        row.children[index]?.remove(),
      );

      const firstRow = $(".cs_compare_table tr");
      if (!firstRow || !$$(":scope > td", firstRow).length) {
        $$(".cs_compare_wrap").forEach((wrap) =>
          wrap.replaceWith(
            Object.assign(document.createElement("p"), {
              className: "text-center cs_fs_18",
              innerHTML:
                'No products to compare. <a href="shop.html">Continue shopping</a>',
            }),
          ),
        );
      }
    });

    $("#storeSearch")?.addEventListener("input", (e) => {
      const term = e.currentTarget.value.toLowerCase();
      $$(".cs_store_item").forEach((item) => {
        item.style.display = item.textContent.toLowerCase().includes(term)
          ? ""
          : "none";
      });
    });

    on(".cs_fbt_list input", "change", () => {
      const checked = $$(".cs_fbt_list input:checked");
      const total = checked.reduce(
        (sum, input) => sum + (parseFloat(input.dataset.price) || 0),
        0,
      );
      const totalEl = $("#fbtTotal");
      const countEl = $("#fbtCount");
      if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;
      if (countEl) countEl.textContent = checked.length;
    });
  }

  /*=============================================================
    28. Newsletter Popup
  ===============================================================*/
  function newsletterPopup() {
    const popup = $("#newsletterPopup");
    if (!popup) return;

    const key = "shopily-newsletter-hidden";
    if (storage.get(key) === "true") return;
    const remember = () => storage.set(key, "true");

    const timer = setTimeout(() => {
      const busy =
        $(".cs_qv_modal.active") ||
        document.documentElement.classList.contains("cs_age_modal_open");
      if (!busy) openDialog(popup);
    }, 5000);

    popup.addEventListener("click", (e) => {
      if (!e.target.closest(".cs_qv_close, .cs_qv_overlay")) return;
      if ($(".cs_np_dismiss input", popup)?.checked) remember();
      closeDialog(popup);
    });

    $("form", popup)?.addEventListener("submit", (e) => {
      e.preventDefault();
      remember();
      clearTimeout(timer);
      e.currentTarget.outerHTML =
        '<p class="cs_accent_color cs_medium cs_fs_18 cs_mb_16">Thanks for subscribing! Check your inbox for your 10% code.</p>';
      setTimeout(() => closeDialog(popup), 2500);
    });
  }

  /*=============================================================
    29. Cookie Consent
  ===============================================================*/
  function cookieConsent() {
    const bar = $("#cookieBar");
    if (!bar) return;

    const key = "shopily-cookie-consent";
    if (storage.get(key)) return;

    setTimeout(() => {
      bar.classList.add("active");
      bar.setAttribute("aria-hidden", "false");
    }, 1200);

    $$("[data-cookie]", bar).forEach((btn) =>
      btn.addEventListener("click", () => {
        storage.set(key, btn.dataset.cookie);
        bar.classList.remove("active");
        bar.setAttribute("aria-hidden", "true");
      }),
    );
  }

  /*=============================================================
    30. Custom Select (Tom Select)
  ===============================================================*/
  function customSelect() {
    if (typeof TomSelect === "undefined") return;
    $$(".tom_select").forEach(
      (select) =>
        new TomSelect(select, {
          create: false,
          // Short option lists:
          controlInput: null,
          // Show the empty first option
          allowEmptyOption: true,
          onDropdownOpen: (dropdown) => dropdown.classList.add("active"),
          onDropdownClose: (dropdown) => dropdown.classList.remove("active"),
        }),
    );
  }

  /*=============================================================
    31. Current Year
  ===============================================================*/
  function currentYear() {
    const year = new Date().getFullYear();
    $$(".cs_getting_year").forEach((el) => (el.textContent = year));
  }

  /*=============================================================
    36. Preloader
  ===============================================================*/
  function preloader() {
    const loader = $(".cs_preloader");
    if (!loader) return;
    const hide = () => {
      loader.classList.add("cs_preloader_done");
      setTimeout(() => loader.remove(), duration(450));
    };
    if (document.readyState === "complete") hide();
    else window.addEventListener("load", hide, { once: true });
  }
})();
