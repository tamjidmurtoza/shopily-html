/*==============================================================
  Shopily - Landing (GSAP edition)
  Uses GSAP 3.13 + ScrollTrigger, ScrollSmoother, SplitText
  ---------------------------------------------------------------
  01. Setup & guards
  02. Smooth scroll + anchor links
  03. Preloader → hero intro
  04. Hero scroll & deck mouse tilt
  05. Velocity ticker
  06. Split headings (line reveals)
  07. Demos (horizontal gallery / mobile grid)
  08. Numbers
  09. Dashboards
  10. Light / dark circle reveal
  11. Stacking page cards
  12. Features, phones, CTA, footer
  13. Custom cursor
  14. Header (active link, mobile menu, year)
================================================================*/
(() => {
  "use strict";

  /*-------------------------------------------------------------
    01. Setup & guards
  -------------------------------------------------------------*/
  const root = document.documentElement;
  const $ = (s, scope = document) => scope.querySelector(s);
  const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];

  // Without GSAP, fall back to a plain static page
  if (!window.gsap || !window.ScrollTrigger) {
    root.classList.remove("js");
    return;
  }

  gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const ease = "expo.out";

  /*-------------------------------------------------------------
    02. Smooth scroll + anchor links
  -------------------------------------------------------------*/
  const smoother = reduce
    ? null
    : ScrollSmoother.create({
        wrapper: "#smooth-wrapper",
        content: "#smooth-content",
        smooth: 1.2,
        effects: true, // enables data-speed parallax
        smoothTouch: 0.1,
      });

  $$("[data-scroll]").forEach((link) =>
    link.addEventListener("click", (e) => {
      const target = $(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      if (smoother) smoother.scrollTo(target, true, "top top");
      else target.scrollIntoView();
    }),
  );

  /*-------------------------------------------------------------
    03. Preloader → hero intro
  -------------------------------------------------------------*/
  const loader = $(".loader");
  const ready = Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => (document.readyState === "complete" ? r() : window.addEventListener("load", r, { once: true }))),
  ]);

  // Hero title split into characters (after fonts so widths are right)
  let heroChars = [];
  const deckCards = $$(".deck-card");
  // Fan spacing follows the deck width so it scales with the screen
  const fan = (i, spread = 1) => {
    const w = $(".deck")?.offsetWidth || 200;
    return {
      rotation: (i - 3) * 8 * spread,
      x: (i - 3) * w * 0.22 * spread,
      y: Math.abs(i - 3) * w * 0.07 * spread,
    };
  };

  function heroIntro() {
    const tl = gsap.timeline({ defaults: { ease } });
    tl.from(heroChars, { yPercent: 115, rotate: 6, duration: 1.4, stagger: 0.025 })
      .from(".hero-meta span", { y: 20, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0.2)
      .from(deckCards, { y: 400, rotation: 0, x: 0, autoAlpha: 0, duration: 1.4, stagger: 0.07 }, 0.3)
      .to(deckCards, { ...fanTo(1), duration: 1.4, ease: "elastic.out(1, 0.75)" }, 1)
      .from(".hero-lead", { y: 30, autoAlpha: 0, duration: 1 }, 0.7)
      .from(".round", { scale: 0, rotate: -90, duration: 1.2 }, 0.8)
      .from(".header > *", { y: -30, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0.5);
    return tl;
  }

  // Function-based values so each card gets its own fan position
  function fanTo(spread) {
    return {
      rotation: (i) => fan(i, spread).rotation,
      x: (i) => fan(i, spread).x,
      y: (i) => fan(i, spread).y,
    };
  }

  ready.then(() => {
    // words + chars keeps each word together when the line wraps
    heroChars = SplitText.create(".hero-title .split", { type: "words,chars" }).chars;
    buildScrollScenes();

    if (reduce || !loader) {
      loader?.remove();
      gsap.set(deckCards, fanTo(1));
      return;
    }

    smoother?.paused(true);
    const counter = { v: 0 };
    const num = $(".loader-num");
    gsap
      .timeline()
      .from(".loader-word span", { yPercent: 110, duration: 1, stagger: 0.05, ease })
      .to(counter, {
        v: 100,
        duration: 1.6,
        ease: "power2.inOut",
        onUpdate: () => (num.textContent = Math.round(counter.v)),
      }, 0)
      .to(".loader-bar i", { scaleX: 1, duration: 1.6, ease: "power2.inOut" }, 0)
      .to(".loader-word span", { yPercent: -110, duration: 0.7, stagger: 0.03, ease: "power3.in" })
      .to(loader, { yPercent: -100, duration: 1.1, ease: "expo.inOut" }, "-=0.2")
      .add(() => {
        smoother?.paused(false);
        heroIntro();
      }, "-=0.55")
      .add(() => loader.remove());
  });

  /*-------------------------------------------------------------
    Everything scroll-driven is built once fonts are ready
  -------------------------------------------------------------*/
  function buildScrollScenes() {
    const mm = gsap.matchMedia();

    mm.add(
      {
        desktop: "(min-width: 992px)",
        mobile: "(max-width: 991px)",
        motion: "(prefers-reduced-motion: no-preference)",
      },
      (ctx) => {
        const { desktop, motion } = ctx.conditions;
        if (!motion) return;

        heroScroll();
        ticker();
        splitHeadings();
        if (desktop) {
          demosHorizontal();
          dashboardsPinned();
          modeReveal(true);
          stackCards();
        } else {
          demosGrid();
          dashboardsSimple();
          modeReveal(false);
        }
        numbers();
        extras();
      },
    );

    ScrollTrigger.refresh();
  }

  /*-------------------------------------------------------------
    04. Hero scroll & deck mouse tilt
  -------------------------------------------------------------*/
  function heroScroll() {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 1 },
    });
    tl.to(".hero-title .line:first-child", { xPercent: -12, ease: "none" }, 0)
      .to(".hero-title .line-indent", { xPercent: 10, ease: "none" }, 0)
      .to(".deck", { yPercent: -25, scale: 1.1, ease: "none" }, 0)
      .to(deckCards, { ...fanTo(2.2), ease: "none" }, 0);

    if (finePointer) {
      const rx = gsap.quickTo(".deck", "rotationY", { duration: 0.8, ease: "power3" });
      const ry = gsap.quickTo(".deck", "rotationX", { duration: 0.8, ease: "power3" });
      $(".hero").addEventListener("mousemove", (e) => {
        rx((e.clientX / innerWidth - 0.5) * 24);
        ry((e.clientY / innerHeight - 0.5) * -16);
      });
      gsap.set(".deck", { transformPerspective: 900 });
    }
  }

  /*-------------------------------------------------------------
    05. Velocity ticker - speeds up and flips with scroll
  -------------------------------------------------------------*/
  function ticker() {
    const loops = $$(".ticker-row").map((row, i) => {
      const track = $(".ticker-track", row);
      row.append(track.cloneNode(true));
      const tracks = $$(".ticker-track", row);
      return i % 2
        ? gsap.fromTo(tracks, { xPercent: -100 }, { xPercent: 0, duration: 28, ease: "none", repeat: -1 })
        : gsap.to(tracks, { xPercent: -100, duration: 28, ease: "none", repeat: -1 });
    });

    const skew = gsap.quickTo(".ticker-track span", "skewX", { duration: 0.5, ease: "power3" });
    let direction = 1;
    ScrollTrigger.create({
      trigger: ".ticker",
      start: "top bottom",
      end: "bottom top",
      onUpdate(self) {
        const v = self.getVelocity();
        direction = self.direction;
        const boost = 1 + Math.min(Math.abs(v) / 300, 5);
        loops.forEach((l) => gsap.to(l, { timeScale: direction * boost, duration: 0.2, overwrite: true }));
        skew(gsap.utils.clamp(-12, 12, v / -150));
      },
      onScrubComplete() {},
    });
    // Settle back to normal speed when scrolling stops
    ScrollTrigger.addEventListener("scrollEnd", () => {
      loops.forEach((l) => gsap.to(l, { timeScale: direction, duration: 1, overwrite: true }));
      skew(0);
    });
  }

  /*-------------------------------------------------------------
    06. Split headings - masked lines rise into place
  -------------------------------------------------------------*/
  function splitHeadings() {
    $$(".split-lines").forEach((el) => {
      SplitText.create(el, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 110,
            duration: 1.2,
            stagger: 0.1,
            ease,
            scrollTrigger: { trigger: el, start: "top 85%" },
          }),
      });
    });

    $$(".kicker").forEach((el) =>
      gsap.from(el, { x: -30, autoAlpha: 0, duration: 1, ease, scrollTrigger: { trigger: el, start: "top 90%" } }),
    );
  }

  /*-------------------------------------------------------------
    07. Demos
  -------------------------------------------------------------*/
  function demosHorizontal() {
    const track = $(".demos-track");
    const cards = $$(".demo-card");
    const current = $(".demos-current");
    const distance = () => track.scrollWidth - (innerWidth - track.getBoundingClientRect().left) + 60;

    const scroll = gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: ".demos-pin",
        start: "top top",
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate(self) {
          const n = Math.min(cards.length, Math.floor(self.progress * (cards.length - 1)) + 1);
          current.textContent = String(n).padStart(2, "0");
        },
      },
    });

    gsap.to(".demos-progress i", {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { trigger: ".demos-pin", start: "top top", end: () => `+=${distance()}`, scrub: true },
    });

    // Each card swings in as it enters from the right
    cards.forEach((card, i) => {
      gsap.from(card, {
        y: i % 2 ? 90 : -40,
        rotation: i % 2 ? 4 : -3,
        autoAlpha: 0.2,
        ease: "power2.out",
        scrollTrigger: {
          trigger: card,
          containerAnimation: scroll,
          start: "left 100%",
          end: "left 60%",
          scrub: true,
        },
      });
    });
  }

  function demosGrid() {
    gsap.set(".demo-card", { y: 60, autoAlpha: 0 });
    ScrollTrigger.batch(".demo-card", {
      start: "top 92%",
      onEnter: (batch) => gsap.to(batch, { y: 0, autoAlpha: 1, duration: 1, stagger: 0.1, ease }),
    });
  }

  /*-------------------------------------------------------------
    08. Numbers - count up and rise
  -------------------------------------------------------------*/
  function numbers() {
    // Odometer style: every digit is a vertical reel that rolls to its value
    $$("[data-count]").forEach((el) => {
      const value = String(el.dataset.count);
      el.setAttribute("aria-label", value);
      el.textContent = "";
      const reels = [...value].map((char, i) => {
        const digit = document.createElement("span");
        digit.className = "count-digit";
        digit.setAttribute("aria-hidden", "true");
        if (!/\d/.test(char)) {
          digit.textContent = char;
          el.appendChild(digit);
          return null;
        }
        const d = +char;
        // one or two full turns (left digits spin less), then land on the digit
        const turns = 1 + (i > 0 ? 1 : 0);
        const cells = [];
        for (let t = 0; t < turns; t++) for (let n = 0; n < 10; n++) cells.push(n);
        for (let n = 0; n <= d; n++) cells.push(n);
        digit.innerHTML =
          `<span class="count-digit-size">${d}</span>` +
          `<span class="count-reel">${cells.map((n) => `<span>${n}</span>`).join("")}</span>`;
        el.appendChild(digit);
        return { reel: digit.lastChild, steps: cells.length - 1 };
      }).filter(Boolean);

      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", once: true } });
      reels.forEach(({ reel, steps }, i) => {
        tl.fromTo(
          reel,
          { xPercent: -50, yPercent: 0 },
          { yPercent: (-100 * steps) / (steps + 1), duration: 2.4 + i * 0.25, ease: "expo.out" },
          i * 0.08
        );
      });
    });
    gsap.from(".number", {
      y: 80,
      autoAlpha: 0,
      duration: 1.2,
      stagger: 0.12,
      ease,
      scrollTrigger: { trigger: ".numbers", start: "top 80%" },
    });
  }

  /*-------------------------------------------------------------
    09. Dashboards - screen tilts up, then switches light → dark → seller
  -------------------------------------------------------------*/
  function dashboardsPinned() {
    gsap.set(".dash-label-seller", { autoAlpha: 0, y: 30 });
    gsap
      .timeline({
        scrollTrigger: { trigger: ".dash-pin", start: "top top", end: "+=180%", pin: true, scrub: 1 },
      })
      .from(".dash-screen", { rotationX: 40, scale: 0.62, y: 120, duration: 1, ease: "power2.out" })
      .from(".dash-label-admin", { x: -60, autoAlpha: 0, duration: 0.4 }, 0.6)
      .to(".dash-img-dark", { opacity: 1, duration: 0.4 }, 1.2)
      .to(".dash-screen", { scale: 1.04, duration: 0.6 }, 1.2)
      .to(".dash-img-dark", { opacity: 0, duration: 0.3 }, 1.9)
      .to(".dash-img-seller", { opacity: 1, duration: 0.4 }, 1.9)
      .to(".dash-screen", { scale: 1, duration: 0.6 }, 1.9)
      .to(".dash-label-admin", { y: -30, autoAlpha: 0, duration: 0.3 }, 1.9)
      .to(".dash-label-seller", { y: 0, autoAlpha: 1, duration: 0.3 }, 2.1)
      .to({}, { duration: 0.3 });
  }

  function dashboardsSimple() {
    gsap.from(".dash-screen", {
      y: 80,
      rotationX: 20,
      autoAlpha: 0,
      duration: 1.3,
      ease,
      scrollTrigger: { trigger: ".dash-stage", start: "top 85%" },
    });
  }

  /*-------------------------------------------------------------
    10. Light / dark - circle wipe + the section turns dark
  -------------------------------------------------------------*/
  function modeReveal(pin) {
    const tl = gsap.timeline({
      scrollTrigger: pin
        ? { trigger: ".mode-pin", start: "top top", end: "+=130%", pin: true, scrub: 1 }
        : { trigger: ".mode-frame", start: "top 75%", end: "bottom 40%", scrub: 1 },
    });
    tl.from(".mode-frame", { scale: 0.85, rotation: -3, duration: 0.6 })
      .to(".mode-dark-img", { clipPath: "circle(150% at 85% 6%)", duration: 1, ease: "power2.inOut" }, 0.4)
      .to(".mode", { backgroundColor: "#111110", color: "#efece4", duration: 1 }, 0.4)
      .to(".mode-light-word", { opacity: 0.25, duration: 0.6 }, 0.6)
      .to(".mode-dark-word", { color: "#d4ff3a", webkitTextStrokeColor: "#d4ff3a", duration: 0.6 }, 0.8);
  }

  /*-------------------------------------------------------------
    11. Stacking page cards
  -------------------------------------------------------------*/
  function stackCards() {
    const cards = $$(".stack-card");
    cards.forEach((card, i) => {
      if (i === cards.length - 1) return;
      ScrollTrigger.create({
        trigger: card,
        start: `top ${90 + i * 18}px`,
        endTrigger: cards[cards.length - 1],
        end: `top ${90 + (cards.length - 1) * 18}px`,
        pin: true,
        pinSpacing: false,
      });
      gsap.to(card, {
        scale: 1 - (cards.length - i) * 0.025,
        filter: "brightness(0.85)",
        ease: "none",
        scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: `top ${90 + (i + 1) * 18}px`, scrub: true },
      });
    });
  }

  /*-------------------------------------------------------------
    12. Features, phones, CTA, footer
  -------------------------------------------------------------*/
  function extras() {
    // Feature rows slide in one by one
    gsap.from(".feature-list li", {
      x: -60,
      autoAlpha: 0,
      duration: 1,
      stagger: 0.08,
      ease,
      scrollTrigger: { trigger: ".feature-list", start: "top 80%" },
    });

    // Phones: rotate in (parallax speed comes from data-speed)
    gsap.from(".resp-phones .phone", {
      rotation: (i) => (i ? 12 : -12),
      y: 120,
      ease: "none",
      scrollTrigger: { trigger: ".resp", start: "top bottom", end: "center center", scrub: 1 },
    });

    // Stack cards on mobile: simple rise
    if (!window.matchMedia("(min-width: 992px)").matches) {
      gsap.utils.toArray(".stack-card").forEach((card) =>
        gsap.from(card, { y: 80, autoAlpha: 0, duration: 1, ease, scrollTrigger: { trigger: card, start: "top 88%" } }),
      );
    }

    // CTA headline: characters wave up while scrolling in
    const ctaChars = SplitText.create(".cta-title .split", { type: "words,chars" }).chars;
    gsap.from(ctaChars, {
      yPercent: 100,
      rotation: 10,
      autoAlpha: 0,
      stagger: 0.03,
      ease: "power3.out",
      scrollTrigger: { trigger: ".cta", start: "top 75%", end: "top 15%", scrub: 1 },
    });
    gsap.from(".cta-actions > *", {
      scale: 0.6,
      autoAlpha: 0,
      duration: 1,
      stagger: 0.12,
      ease: "back.out(1.6)",
      scrollTrigger: { trigger: ".cta-actions", start: "top 90%" },
    });

    // Giant footer word rises letter by letter
    const footChars = SplitText.create(".footer-big", { type: "chars" }).chars;
    gsap.from(footChars, {
      yPercent: 100,
      stagger: 0.05,
      ease: "power3.out",
      scrollTrigger: { trigger: ".footer", start: "top 85%", end: "bottom bottom", scrub: 1 },
    });
  }

  /*-------------------------------------------------------------
    13. Custom cursor
  -------------------------------------------------------------*/
  if (finePointer && !reduce) {
    const cursor = $(".cursor");
    const label = $(".cursor-label");
    const cx = gsap.quickTo(cursor, "x", { duration: 0.45, ease: "power3" });
    const cy = gsap.quickTo(cursor, "y", { duration: 0.45, ease: "power3" });
    let shown = false;
    window.addEventListener("mousemove", (e) => {
      if (!shown) {
        shown = true;
        gsap.set(cursor, { x: e.clientX, y: e.clientY });
        gsap.to(cursor, { autoAlpha: 1, duration: 0.3 });
      }
      cx(e.clientX);
      cy(e.clientY);
    });

    document.addEventListener("mouseover", (e) => {
      const withLabel = e.target.closest("[data-cursor]");
      const link = e.target.closest("a, button");
      cursor.classList.toggle("is-label", Boolean(withLabel));
      cursor.classList.toggle("is-link", Boolean(link));
      if (withLabel) label.textContent = withLabel.dataset.cursor;
    });
    document.addEventListener("mouseleave", () => gsap.to(cursor, { autoAlpha: 0 }));
    document.addEventListener("mouseenter", () => gsap.to(cursor, { autoAlpha: 1 }));
  } else {
    $(".cursor")?.remove();
  }

  /*-------------------------------------------------------------
    14. Header: active link, mobile menu, year
  -------------------------------------------------------------*/
  $$(".nav a[data-scroll]").forEach((link) => {
    const section = $(link.getAttribute("href"));
    if (!section) return;
    ScrollTrigger.create({
      trigger: section,
      start: "top 50%",
      end: "bottom 50%",
      toggleClass: { targets: link, className: "active" },
    });
  });

  const burger = $(".burger");
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    burger?.setAttribute("aria-expanded", open);
    burger?.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    smoother?.paused(open);
    if (open && !reduce) {
      gsap.fromTo(".nav a", { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, stagger: 0.06, duration: 0.8, ease, delay: 0.25 });
    }
  }
  burger?.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("menu-open")) {
      setMenu(false);
      burger.focus();
    }
  });
  // Leaving mobile width with the menu open: reset it
  window.matchMedia("(min-width: 992px)").addEventListener("change", (e) => {
    if (e.matches) {
      setMenu(false);
      gsap.set(".nav a", { clearProps: "all" });
    }
  });

  $$(".year").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
