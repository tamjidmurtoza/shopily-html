/*=============================================================
  Shopily Dashboard (Admin & Seller) scripts
  ---------------------------------------------------------------
  01. Theme mode (shares the "shopily-theme" key with the storefront)
  01.1 LTR / RTL demo switcher ("shopily-dir" key, ?dir=rtl|ltr)
  02. Sidebar toggle & submenus
  03. Profile dropdown
  04. Modals  ([data-modal-open="#id"], [data-modal-close])
  05. Pill tabs
  06. Charts (Chart.js) - only runs when the canvas exists
  07. Custom selects (Tom Select) - every <select>, opt out with [data-native-select]
  08. Language dropdown (choice is remembered across dashboard pages)
  09. Sticky top bar (hides on scroll down, shows on scroll up)
  10. Drag to scroll (horizontally scrollable tables)
===============================================================*/
(() => {
  "use strict";

  const ready = (fn) => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  };

  // closest() that tolerates non-element event targets (document, text nodes)
  const closest = (target, selector) => (target instanceof Element ? target.closest(selector) : null);

  ready(() => {
    themeMode();
    directionSwitcher();
    sidebar();
    profileDropdown();
    modals();
    pillTabs();
    charts();
    customSelects();
    languageDropdown();
    stickyTopbar();
    dragScroll();
  });

  /*-------------------------------------------------------------
    01. Theme mode
  -------------------------------------------------------------*/
  /* LTR / RTL demo switcher (same "shopily-dir" key as the storefront).
     The direction is applied before first paint by the inline script
     after <body>. Set DIR_SWITCHER to false to remove the button. */
  const DIR_SWITCHER = true;

  function directionSwitcher() {
    if (!DIR_SWITCHER) return;
    const isRtl = document.documentElement.getAttribute("dir") === "rtl";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cs_dir_switcher";
    btn.textContent = isRtl ? "LTR" : "RTL";
    btn.setAttribute("aria-label", isRtl ? "Switch to left-to-right layout" : "Switch to right-to-left layout");
    btn.addEventListener("click", () => {
      const next = isRtl ? "ltr" : "rtl";
      try {
        localStorage.setItem("shopily-dir", next);
      } catch (e) {}
      const url = new URL(window.location.href);
      url.searchParams.set("dir", next);
      window.location.href = url.toString();
    });
    document.body.appendChild(btn);
  }

  function themeMode() {
    const storageKey = "shopily-theme";
    try {
      if (localStorage.getItem(storageKey) === "dark") {
        document.body.classList.add("cs_dark");
      }
    } catch (e) {}

    document.querySelectorAll(".cs_dash_mode_toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        const isDark = document.body.classList.toggle("cs_dark");
        try {
          localStorage.setItem(storageKey, isDark ? "dark" : "light");
        } catch (e) {}
        document.dispatchEvent(new CustomEvent("cs:themechange", { bubbles: true }));
      });
    });
  }

  /*-------------------------------------------------------------
    02. Sidebar
  -------------------------------------------------------------*/
  function sidebar() {
    const body = document.body;

    // Highlight the current page. Detail pages can point at their parent
    // list page with <body data-dash-active="orders.html">.
    const current = body.dataset.dashActive || window.location.pathname.split("/").pop() || "index.html";
    const link = [...document.querySelectorAll(".cs_dash_nav a")].find(
      (a) => (a.getAttribute("href") || "").split("/").pop() === current
    );
    if (link) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
      const parent = link.closest(".cs_dash_has_sub");
      if (parent) {
        parent.classList.add("open");
        parent.querySelectorAll(":scope > .cs_dash_nav_link").forEach((el) => el.setAttribute("aria-expanded", "true"));
      }
    }

    document.querySelectorAll(".cs_dash_sidebar_toggle").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (window.matchMedia("(min-width: 1400px)").matches) {
          body.classList.toggle("cs_sidebar_collapsed");
        } else {
          body.classList.toggle("cs_sidebar_open");
        }
      });
    });

    document.querySelectorAll(".cs_dash_overlay").forEach((overlay) => {
      overlay.addEventListener("click", () => {
        body.classList.remove("cs_sidebar_open");
      });
    });

    // POS pages collapse the sidebar into a 70px icon rail (see _pos.scss), where the
    // inline submenus are hidden. There a submenu opens as a flyout beside the rail.
    const isRail = () =>
      body.classList.contains("cs_dash_pos_page") &&
      body.classList.contains("cs_sidebar_collapsed") &&
      window.matchMedia("(min-width: 1400px)").matches;

    const closeFlyouts = () => {
      document.querySelectorAll(".cs_dash_has_sub.cs_flyout").forEach((item) => {
        item.classList.remove("cs_flyout");
        item.querySelector(":scope > .cs_dash_nav_link")?.setAttribute("aria-expanded", String(item.classList.contains("open")));
      });
    };

    const openFlyout = (item, navLink) => {
      const submenu = item.querySelector(":scope > .cs_dash_submenu");
      if (!submenu) return;
      submenu.dataset.title = navLink.querySelector("span")?.textContent.trim() || "";
      item.classList.add("cs_flyout");
      navLink.setAttribute("aria-expanded", "true");
      // Line up with the icon, but keep the whole panel inside the viewport
      const top = Math.min(navLink.getBoundingClientRect().top, window.innerHeight - submenu.offsetHeight - 10);
      submenu.style.setProperty("--flyout-top", `${Math.max(10, top)}px`);
    };

    // Icon-only rail: show each item's name on hover
    document.querySelectorAll(".cs_dash_nav_link").forEach((navLink) => {
      const label = navLink.querySelector("span")?.textContent.trim();
      if (label && !navLink.title) navLink.title = label;
    });

    document.querySelectorAll(".cs_dash_has_sub > .cs_dash_nav_link").forEach((navLink) => {
      navLink.addEventListener("click", (e) => {
        e.preventDefault();
        const item = navLink.parentElement;

        if (isRail()) {
          const wasOpen = item.classList.contains("cs_flyout");
          closeFlyouts();
          if (!wasOpen) openFlyout(item, navLink);
          return;
        }

        item.classList.toggle("open");
        navLink.setAttribute("aria-expanded", String(item.classList.contains("open")));
      });
    });

    document.addEventListener("click", (e) => {
      if (!closest(e.target, ".cs_dash_has_sub.cs_flyout")) closeFlyouts();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeFlyouts();
    });
    window.addEventListener("resize", closeFlyouts);
    document.querySelector(".cs_dash_nav")?.addEventListener("scroll", closeFlyouts, { passive: true });
    document.querySelectorAll(".cs_dash_sidebar_toggle").forEach((btn) => btn.addEventListener("click", closeFlyouts));
  }

  /*-------------------------------------------------------------
    03. Profile dropdown
  -------------------------------------------------------------*/
  function profileDropdown() {
    document.querySelectorAll(".cs_dash_profile_btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const wrap = btn.closest(".cs_dash_profile");
        wrap?.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(!!wrap?.classList.contains("open")));
      });
    });

    document.addEventListener("click", (e) => {
      if (!closest(e.target, ".cs_dash_profile")) {
        document.querySelectorAll(".cs_dash_profile").forEach((el) => el.classList.remove("open"));
        document.querySelectorAll(".cs_dash_profile_btn").forEach((el) => el.setAttribute("aria-expanded", "false"));
      }
    });
  }

  /*-------------------------------------------------------------
    04. Modals
  -------------------------------------------------------------*/
  function modals() {
    const closeModals = (list) => {
      list.forEach((modal) => modal.classList.remove("active"));
      if (!document.querySelector(".cs_dash_modal.active")) {
        document.body.classList.remove("cs_dash_modal_open");
      }
    };

    document.addEventListener("click", (e) => {
      const opener = closest(e.target, "[data-modal-open]");
      if (opener) {
        e.preventDefault();
        const selector = opener.dataset.modalOpen;
        const targets = selector ? document.querySelectorAll(selector) : [];
        if (targets.length) {
          targets.forEach((modal) => modal.classList.add("active"));
          document.body.classList.add("cs_dash_modal_open");
        }
      }

      const closer = closest(e.target, "[data-modal-close]");
      if (closer) {
        e.preventDefault();
        const modal = closer.closest(".cs_dash_modal");
        closeModals(modal ? [modal] : []);
      }

      // Click on the backdrop (the modal element itself)
      if (e.target instanceof Element && e.target.classList.contains("cs_dash_modal")) {
        closeModals([e.target]);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModals(document.querySelectorAll(".cs_dash_modal.active"));
    });
  }

  /*-------------------------------------------------------------
    05. Pill tabs
  -------------------------------------------------------------*/
  function pillTabs() {
    document.querySelectorAll(".cs_dash_pill_tabs button").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");
        [...btn.parentElement.children].forEach((sib) => {
          if (sib === btn) return;
          sib.classList.remove("active");
          sib.setAttribute("aria-pressed", "false");
        });
      });
    });
  }

  /*-------------------------------------------------------------
    06. Charts
  -------------------------------------------------------------*/
  function charts() {
    if (typeof Chart === "undefined") return;

    // Anchor tooltips to the top of a bar / the point itself
    Chart.Tooltip.positioners.top = (items) => {
      if (!items.length) return false;
      const el = items[0].element;
      return { x: el.x, y: el.y - 4 };
    };

    const blue = "#3f85fe";
    const green = "#30a346";
    const teal = "#38cb89";
    const red = "#ef4b4b";
    const days = ["1 Jan", "2 Jan", "3 Jan", "4 Jan", "5 Jan", "6 Jan", "7 Jan", "8 Jan", "9 Jan", "10 Jan", "11 Jan", "12 Jan"];
    const instances = [];
    // In RTL the timeline runs right-to-left and the value axis sits on the right
    const rtl = document.documentElement.getAttribute("dir") === "rtl";

    function palette() {
      const dark = document.body.classList.contains("cs_dark");
      return {
        text: dark ? "#9d9d9d" : "#6e6e6e",
        grid: dark ? "#2a2a2a" : "#e8e8e8",
        card: dark ? "#191919" : "#fff",
        heading: dark ? "#fff" : "#191919",
      };
    }

    function tooltip(label, prefix) {
      const c = palette();
      return {
        backgroundColor: c.card,
        titleColor: c.heading,
        bodyColor: c.text,
        borderColor: c.grid,
        borderWidth: 1,
        padding: 12,
        displayColors: false,
        rtl: rtl,
        titleAlign: "center",
        bodyAlign: "center",
        titleFont: { family: "Rubik", size: 25, weight: "500" },
        bodyFont: { family: "Rubik", size: 12 },
        callbacks: {
          title: (items) => (prefix || "") + items[0].formattedValue,
          label: () => label,
        },
      };
    }

    // Keep one tooltip visible at rest (as in the design); hovering shows others,
    // and leaving the chart brings the pinned one back.
    function pinTooltip(chart, index) {
      function show() {
        const el = chart.getDatasetMeta(0).data[index];
        if (!el) return;
        const active = [{ datasetIndex: 0, index: index }];
        chart.setActiveElements(active);
        chart.tooltip.setActiveElements(active, { x: el.x, y: el.y });
        chart.update("none");
      }
      // The pinned slice/bar keeps its normal color
      chart.data.datasets.forEach((ds) => {
        ds.hoverBackgroundColor = ds.backgroundColor;
      });
      chart.update("none");
      // Wait for the entry animation so the tooltip anchors to final positions
      setTimeout(show, 1050);
      chart.canvas.addEventListener("mouseleave", () => {
        setTimeout(show, 0);
      });
    }

    function axes(prefix) {
      const c = palette();
      return {
        x: {
          reverse: rtl,
          grid: { display: false },
          border: { display: false },
          ticks: { color: c.text, font: { family: "Rubik", size: 14 } },
        },
        y: {
          position: rtl ? "right" : "left",
          beginAtZero: true,
          grid: { color: c.grid, drawTicks: false },
          border: { display: false },
          ticks: {
            color: c.text,
            padding: 15,
            font: { family: "Rubik", size: 14 },
            callback: (v) => (prefix || "") + v,
          },
        },
      };
    }

    // Revenue status (bar)
    const revenue = document.getElementById("revenueChart");
    if (revenue) {
      const scales = axes("$");
      scales.y.max = 250;
      scales.y.ticks.stepSize = 50;
      const revenueChart = new Chart(revenue, {
        type: "bar",
        data: {
          labels: days,
          datasets: [
            {
              data: [196, 158, 170, 238, 111, 250, 140, 187, 151, 187, 226, 187],
              backgroundColor: blue,
              borderRadius: { topLeft: 20, topRight: 20 },
              borderSkipped: false,
              maxBarThickness: 20,
              barPercentage: 0.55,
            },
          ],
        },
        options: {
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: Object.assign(tooltip("Revenue", "$"), { yAlign: "bottom", position: "top" }),
          },
          scales: scales,
        },
      });
      instances.push(revenueChart);
      pinTooltip(revenueChart, 7);
    }

    // Selling / joining status (line)
    const selling = document.getElementById("sellingChart");
    if (selling) {
      const ctx = selling.getContext("2d");
      const fill = ctx.createLinearGradient(0, 0, 0, 300);
      fill.addColorStop(0, "rgba(25,25,25,0.05)");
      fill.addColorStop(1, "rgba(25,25,25,0)");
      const label = selling.dataset.label || "Sells";
      // Peaks and dips sit between the dates (x is a day index, 0 = 1 Jan),
      // tracing the curve from the design.
      const points = [
        { x: 0, y: 0 },
        { x: 1.2, y: 9.5 },
        { x: 2.4, y: 4 },
        { x: 3.6, y: 12 },
        { x: 4.75, y: 6.5 },
        { x: 5.35, y: 9 },
        { x: 6.35, y: 3.5 },
        { x: 7.6, y: 13.5 },
        { x: 8.6, y: 9.5 },
        { x: 10.25, y: 24.5 },
        { x: 10.9, y: 19.5 },
      ];
      const scales = axes();
      Object.assign(scales.x, { type: "linear", min: 0, max: 11 });
      Object.assign(scales.x.ticks, { stepSize: 1, padding: 12, callback: (v) => days[v] });
      scales.y.max = 25;
      scales.y.ticks.stepSize = 5;
      const sellingChart = new Chart(selling, {
        type: "line",
        data: {
          datasets: [
            {
              data: points,
              borderColor: blue,
              borderWidth: 3,
              backgroundColor: fill,
              fill: true,
              cubicInterpolationMode: "monotone",
              pointRadius: (c) => (c.dataIndex === c.dataset.data.length - 1 ? 6 : 0),
              pointHoverRadius: 6,
              pointBackgroundColor: blue,
              pointBorderWidth: 0,
            },
          ],
        },
        options: {
          maintainAspectRatio: false,
          interaction: { mode: "nearest", axis: "x", intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: Object.assign(tooltip(label), { yAlign: "bottom", position: "top" }),
          },
          scales: scales,
        },
      });
      instances.push(sellingChart);
      pinTooltip(sellingChart, 3);
    }

    // Activity overview (doughnut)
    const activity = document.getElementById("activityChart");
    if (activity) {
      const activityChart = new Chart(activity, {
        type: "doughnut",
        // Clockwise from 9 o'clock, as in the design
        data: {
          labels: ["Ordered", "Pending", "Canceled", "Delivered"],
          datasets: [
            {
              data: [20, 8, 9, 24],
              backgroundColor: [blue, teal, red, green],
              borderWidth: 0,
              hoverOffset: 6,
            },
          ],
        },
        options: {
          cutout: "68%",
          rotation: -90,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              displayColors: false,
              backgroundColor: "#004ed6",
              bodyFont: { family: "Rubik", size: 12 },
              callbacks: {
                title: () => "",
                label: (i) => i.label + ": " + i.formattedValue,
              },
            },
          },
        },
      });
      instances.push(activityChart);
      pinTooltip(activityChart, 0);
    }

    // Earning / total overview (pie)
    const overview = document.getElementById("overviewChart");
    if (overview) {
      // Labels/values are given in legend order (blue, green, teal) and drawn
      // clockwise from 12 o'clock as teal, green, blue - the teal slice pulled out.
      const labels = (overview.dataset.labels || "Available,Withdraw,Pending").split(",");
      const values = overview.dataset.values ? overview.dataset.values.split(",").map(Number) : [31, 44, 25];
      const prefix = overview.dataset.prefix || "";
      const suffix = overview.dataset.suffix || "";
      const order = [2, 1, 0];
      const colors = [blue, green, teal];
      const overviewChart = new Chart(overview, {
        type: "pie",
        data: {
          labels: order.map((i) => labels[i]),
          datasets: [
            {
              data: order.map((i) => values[i]),
              backgroundColor: order.map((i) => colors[i]),
              borderWidth: 3,
              borderColor: palette().card,
              offset: [16, 0, 0],
              hoverOffset: 10,
            },
          ],
        },
        options: {
          maintainAspectRatio: false,
          layout: { padding: 10 },
          plugins: {
            legend: { display: false },
            tooltip: {
              displayColors: false,
              backgroundColor: "#1a9e63",
              bodyFont: { family: "Rubik", size: 12 },
              callbacks: {
                title: () => "",
                label: (i) => (suffix ? prefix + i.formattedValue + suffix : i.label + ": " + prefix + i.formattedValue),
              },
            },
          },
        },
      });
      instances.push(overviewChart);
      pinTooltip(overviewChart, 0);
    }

    // Re-color axes when the theme changes
    document.addEventListener("cs:themechange", () => {
      const c = palette();
      instances.forEach((chart) => {
        if (chart.options.scales && chart.options.scales.x) {
          chart.options.scales.x.ticks.color = c.text;
          chart.options.scales.y.ticks.color = c.text;
          chart.options.scales.y.grid.color = c.grid;
          Object.assign(chart.options.plugins.tooltip, {
            backgroundColor: c.card,
            titleColor: c.heading,
            bodyColor: c.text,
            borderColor: c.grid,
          });
        }
        if (chart.config.type === "pie") {
          chart.data.datasets[0].borderColor = c.card;
        }
        chart.update();
      });
    });
  }

  /*-------------------------------------------------------------
    07. Custom selects (Tom Select)
    The original <select> stays in the DOM and keeps firing "change",
    so page scripts listening on it work unchanged.
  -------------------------------------------------------------*/
  function customSelects() {
    if (typeof TomSelect === "undefined") return;
    const instances = [];

    document.querySelectorAll("select:not([data-native-select]):not(.tomselected)").forEach((select) => {
      instances.push(
        new TomSelect(select, {
          create: false,
          controlInput: null, // no search box, so no text caret in the control
          allowEmptyOption: true, // show an empty first option ("Select ...") as the text
          maxOptions: null,
          dropdownParent: "body",
          dropdownClass: "ts-dropdown cs_dash_ts_dropdown",
        }),
      );
    });

    // The dropdown lives in <body>: keep it attached while a modal/card scrolls
    document.addEventListener(
      "scroll",
      () => instances.forEach((ts) => ts.isOpen && ts.positionDropdown()),
      { capture: true, passive: true },
    );
  }

  /*-------------------------------------------------------------
    08. Language dropdown
  -------------------------------------------------------------*/
  function languageDropdown() {
    const storageKey = "shopily-dash-lang";
    const wraps = document.querySelectorAll(".cs_dash_lang_wrap");
    if (!wraps.length) return;

    const setOpen = (wrap, open) => {
      wrap.classList.toggle("open", open);
      wrap.querySelector(".cs_dash_lang")?.setAttribute("aria-expanded", String(open));
    };
    const closeAll = () => wraps.forEach((wrap) => setOpen(wrap, false));

    const apply = (wrap, code) => {
      const option = wrap.querySelector(`[data-lang="${code}"]`);
      if (!option) return;
      wrap.querySelectorAll("[data-lang]").forEach((el) => {
        el.classList.toggle("active", el === option);
        el.setAttribute("aria-current", String(el === option));
      });
      const btn = wrap.querySelector(".cs_dash_lang");
      const icon = btn?.querySelector("img");
      if (icon && option.dataset.langFlag) icon.src = option.dataset.langFlag;
      btn?.setAttribute("aria-label", `Change language (current: ${option.textContent.trim()})`);
    };

    let saved = null;
    try {
      saved = localStorage.getItem(storageKey);
    } catch (e) {}
    wraps.forEach((wrap) => apply(wrap, saved || "en"));

    // Capture phase: runs before the profile dropdown's stopPropagation, so only one menu is open at a time
    document.addEventListener(
      "click",
      (e) => {
        const wrap = closest(e.target, ".cs_dash_lang_wrap");
        if (!wrap) return closeAll();

        if (closest(e.target, ".cs_dash_lang")) {
          const willOpen = !wrap.classList.contains("open");
          closeAll();
          setOpen(wrap, willOpen);
          return;
        }

        const option = closest(e.target, "[data-lang]");
        if (option) {
          wraps.forEach((w) => apply(w, option.dataset.lang));
          try {
            localStorage.setItem(storageKey, option.dataset.lang);
          } catch (err) {}
          closeAll();
        }
      },
      true,
    );

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAll();
    });
  }

  /*-------------------------------------------------------------
    09. Sticky top bar
  -------------------------------------------------------------*/
  function stickyTopbar() {
    const bar = document.querySelector(".cs_dash_topbar");
    if (!bar) return;

    let lastY = window.scrollY;

    // Cheap class toggles only, so it runs straight on each scroll event
    const update = () => {
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY;
      const start = bar.offsetHeight + 20; // only hide once the bar has scrolled past its own height

      bar.classList.toggle("cs_stuck", y > 20);

      if (Math.abs(delta) < 5) return; // ignore tiny jitters (trackpads, bounce)
      const hide = delta > 0 && y > start && !bar.matches(":focus-within, :has(.open)");
      bar.classList.toggle("cs_hidden", hide);
      lastY = y;
    };

    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  /*-------------------------------------------------------------
    10. Drag to scroll
    Mouse only (touch already scrolls natively). The grab cursor shows
    only while the content is wider than its box.
  -------------------------------------------------------------*/
  function dragScroll() {
    const boxes = document.querySelectorAll(".cs_dash_table_wrap, .cs_dash_invoice_wrap, [data-drag-scroll]");
    if (!boxes.length) return;

    const skip = "input, select, textarea, label, [contenteditable], .ts-wrapper";

    const refresh = (box) => box.classList.toggle("cs_draggable", box.scrollWidth > box.clientWidth + 1);

    const observer = "ResizeObserver" in window ? new ResizeObserver((entries) => entries.forEach((e) => refresh(e.target))) : null;

    boxes.forEach((box) => {
      refresh(box);
      observer?.observe(box);
      if (box.firstElementChild) observer?.observe(box.firstElementChild);

      let startX = 0;
      let startLeft = 0;
      let moved = false;
      let pointerId = null;

      box.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        if (!box.classList.contains("cs_draggable") || closest(e.target, skip)) return;
        pointerId = e.pointerId;
        startX = e.clientX;
        startLeft = box.scrollLeft;
        moved = false;
      });

      box.addEventListener("pointermove", (e) => {
        if (pointerId !== e.pointerId) return;
        const dx = e.clientX - startX;
        if (!moved && Math.abs(dx) < 5) return; // a plain click stays a click
        if (!moved) {
          moved = true;
          box.classList.add("cs_dragging");
          box.setPointerCapture(pointerId);
        }
        box.scrollLeft = startLeft - dx;
      });

      const end = (e) => {
        if (pointerId !== e.pointerId) return;
        pointerId = null;
        box.classList.remove("cs_dragging");
      };
      box.addEventListener("pointerup", end);
      box.addEventListener("pointercancel", end);

      // A drag that ends on a link or button must not also click it
      box.addEventListener(
        "click",
        (e) => {
          if (!moved) return;
          moved = false;
          e.preventDefault();
          e.stopPropagation();
        },
        true,
      );
    });

    window.addEventListener("resize", () => boxes.forEach(refresh));
  }
})();
