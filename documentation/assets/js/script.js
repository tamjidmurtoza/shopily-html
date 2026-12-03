/*==============================================================
  Shopily Documentation scripts (no dependencies)
  ---------------------------------------------------------------
  01. Theme (light / dark, remembered per browser)
  02. Mobile sidebar
  03. Active section in the sidebar (scrollspy)
  04. Sidebar search
  05. Copy buttons on code blocks
  06. Back to top
================================================================*/
(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const root = document.documentElement;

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
        /* storage unavailable */
      }
    },
  };

  /*-------------------------------------------------------------
    01. Theme
  -------------------------------------------------------------*/
  const themeKey = "shopily-docs-theme";
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
  const applyTheme = (theme) => {
    root.setAttribute("data-theme", theme);
    $$(".theme-toggle").forEach((btn) => {
      btn.setAttribute("aria-pressed", theme === "dark");
      const label = $(".theme-label", btn);
      if (label) label.textContent = theme === "dark" ? "Light mode" : "Dark mode";
    });
  };

  applyTheme(storage.get(themeKey) || (prefersDark.matches ? "dark" : "light"));
  $$(".theme-toggle").forEach((btn) =>
    btn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      storage.set(themeKey, next);
      applyTheme(next);
    }),
  );

  /*-------------------------------------------------------------
    02. Mobile sidebar
  -------------------------------------------------------------*/
  const sidebar = $(".doc-sidebar");
  const overlay = $(".doc-overlay");
  const menuToggle = $(".menu-toggle");

  const setMenu = (open) => {
    sidebar.classList.toggle("open", open);
    overlay.hidden = !open;
    menuToggle?.setAttribute("aria-expanded", open);
    if (open) $(".doc-search input")?.focus({ preventScroll: true });
  };

  menuToggle?.addEventListener("click", () => setMenu(!sidebar.classList.contains("open")));
  overlay?.addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sidebar.classList.contains("open")) {
      setMenu(false);
      menuToggle?.focus();
    }
  });
  $$(".doc-nav a").forEach((link) =>
    link.addEventListener("click", () => {
      if (sidebar.classList.contains("open")) setMenu(false);
    }),
  );

  /*-------------------------------------------------------------
    03. Scrollspy
  -------------------------------------------------------------*/
  const navLinks = $$(".doc-nav a");
  const sections = navLinks
    .map((link) => document.getElementById(link.hash.slice(1)))
    .filter(Boolean);

  const setActive = (id) => {
    navLinks.forEach((link) => {
      const active = link.hash === `#${id}`;
      link.classList.toggle("active", active);
      if (active) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const offset = window.innerHeight * 0.3;
      let current = sections[0]?.id;
      sections.forEach((section) => {
        if (section.getBoundingClientRect().top - offset <= 0) current = section.id;
      });
      // Last section is short: mark it once the page bottom is reached
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) {
        current = sections.at(-1)?.id;
      }
      setActive(current);
      $(".back-to-top")?.classList.toggle("show", window.scrollY > 600);
      ticking = false;
    });
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /*-------------------------------------------------------------
    04. Sidebar search
  -------------------------------------------------------------*/
  const search = $(".doc-search input");
  const empty = $(".doc-nav-empty");

  search?.addEventListener("input", () => {
    const term = search.value.trim().toLowerCase();
    let shown = 0;
    navLinks.forEach((link) => {
      const section = document.getElementById(link.hash.slice(1));
      // Match the link text and the section's own text
      const haystack = `${link.textContent} ${section?.textContent ?? ""}`.toLowerCase();
      const match = !term || haystack.includes(term);
      link.parentElement.hidden = !match;
      if (match) shown++;
    });
    if (empty) empty.style.display = shown ? "none" : "block";
  });

  /*-------------------------------------------------------------
    05. Copy buttons
  -------------------------------------------------------------*/
  $$(".code").forEach((block) => {
    const pre = $("pre", block);
    if (!pre) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy-btn";
    btn.textContent = "Copy";
    btn.setAttribute("aria-label", "Copy code to clipboard");
    block.append(btn);

    btn.addEventListener("click", async () => {
      const text = pre.innerText;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Fallback for file:// pages where the async clipboard is blocked
        const area = Object.assign(document.createElement("textarea"), { value: text });
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.append(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      btn.textContent = "Copied";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = "Copy";
        btn.classList.remove("copied");
      }, 1600);
    });
  });

  /*-------------------------------------------------------------
    06. Back to top
  -------------------------------------------------------------*/
  $(".back-to-top")?.addEventListener("click", () => {
    window.scrollTo({ top: 0 });
    $("#top")?.focus({ preventScroll: true });
  });
})();
