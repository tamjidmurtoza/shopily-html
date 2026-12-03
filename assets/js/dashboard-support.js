/*--------------------------------------------------------------
  Shopily dashboard - support, messages, reviews, refunds
----------------------------------------------------------------
  01. Table filter (status select) + search
  02. Message option dropdown (ticket reply)
  03. Reply editor toolbar
  04. Chat: contact switching, search, send message
  05. Reviews: delete row
  06. Refund approval popup
--------------------------------------------------------------*/
(() => {
  "use strict";

  const ready = (fn) => {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  };

  const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];
  const closest = (target, selector) => (target instanceof Element ? target.closest(selector) : null);

  const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  // Fade an element's opacity to 0, then hide it with display: none
  const fadeOut = (el, duration = 400) =>
    new Promise((resolve) => {
      const done = () => {
        el.style.display = "none";
        resolve();
      };
      if (reduceMotion() || typeof el.animate !== "function") {
        done();
        return;
      }
      el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], {
        duration,
        easing: "ease-in-out",
        fill: "forwards",
      }).finished.then(done, done);
    });

  // Show / hide a row via inline display
  const toggleDisplay = (el, show) => {
    el.style.display = show ? "" : "none";
  };

  ready(() => {
    tableFilter();
    moreMenu();
    editor();
    chat();
    reviews();
    refund();
  });

  /* 01. Table filter + search */
  function tableFilter() {
    function apply(table) {
      if (!table) return;
      const id = table.getAttribute("id");
      const status = (document.querySelector(`[data-table-filter="#${id}"]`)?.value || "").toLowerCase();
      const term = (document.querySelector(`[data-table-search="#${id}"]`)?.value || "").toLowerCase().trim();
      qsa("tbody tr", table).forEach((row) => {
        const okStatus = !status || String(row.dataset.status) === status;
        const okTerm = !term || row.textContent.toLowerCase().includes(term);
        toggleDisplay(row, okStatus && okTerm);
      });
    }
    qsa("[data-table-filter]").forEach((select) => {
      select.addEventListener("change", () => {
        if (select.dataset.tableFilter) qsa(select.dataset.tableFilter).forEach(apply);
      });
    });
    qsa("[data-table-search]").forEach((input) => {
      input.addEventListener("input", () => {
        if (input.dataset.tableSearch) qsa(input.dataset.tableSearch).forEach(apply);
      });
    });
  }

  /* 02. Message option dropdown */
  function moreMenu() {
    const closeAll = (except) => {
      qsa(".cs_dash_more").forEach((more) => {
        if (more === except) return;
        more.classList.remove("active");
        qsa(":scope > button", more).forEach((btn) => btn.setAttribute("aria-expanded", "false"));
      });
    };

    // Capture phase on document, so stopPropagation() here also keeps the
    // other document-level click handlers (e.g. the profile dropdown
    // "click outside" in dashboard.js) from running.
    document.addEventListener(
      "click",
      (e) => {
        const btn = closest(e.target, ".cs_dash_more > button");
        if (!btn) return;
        e.stopPropagation();
        const more = btn.parentElement;
        closeAll(more);
        more.classList.toggle("active");
        btn.setAttribute("aria-expanded", String(more.classList.contains("active")));
      },
      true
    );
    document.addEventListener("click", () => {
      closeAll(null);
    });
  }

  /* 03. Reply editor */
  function editor() {
    qsa(".cs_dash_editor_toolbar [data-cmd]").forEach((btn) => {
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        document.execCommand(btn.dataset.cmd, false, null);
      });
    });
    qsa(".cs_dash_reply_form").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        qsa(".cs_dash_editor_area", form).forEach((area) => {
          area.replaceChildren();
          area.focus();
        });
      });
    });
  }

  /* 04. Chat */
  function chat() {
    const contacts = qsa(".cs_dash_chat_contact");
    if (!contacts.length) return;

    contacts.forEach((c) => {
      c.addEventListener("click", () => {
        const { name, img } = c.dataset;
        const online = String(c.dataset.online) === "true";
        const statusLabel = online ? "Online" : "Offline";
        contacts.forEach((el) => el.classList.remove("active"));
        c.classList.add("active");
        qsa(".cs_dash_chat_unread", c).forEach((el) => el.remove());
        if (name !== undefined) {
          qsa(".cs_dash_chat_header_name").forEach((el) => {
            el.textContent = name;
          });
        }
        if (img !== undefined) {
          qsa(".cs_dash_chat_header_img").forEach((el) => el.setAttribute("src", img));
        }
        qsa(".cs_dash_chat_header_status").forEach((el) => {
          el.textContent = statusLabel;
        });
        const statusSrc = c.querySelector(".cs_dash_chat_status")?.getAttribute("src");
        qsa(".cs_dash_chat_header .cs_dash_chat_status").forEach((el) => {
          if (statusSrc != null) el.setAttribute("src", statusSrc);
          el.setAttribute("alt", statusLabel);
        });
        if (img !== undefined) {
          qsa(".cs_dash_chat_msg:not(.cs_me) .cs_dash_chat_msg_avatar img").forEach((el) => el.setAttribute("src", img));
        }
      });
    });

    document.getElementById("chatSearch")?.addEventListener("input", (e) => {
      const term = e.currentTarget.value.toLowerCase().trim();
      contacts.forEach((c) => {
        const li = c.closest("li");
        if (li) toggleDisplay(li, !term || String(c.dataset.name).toLowerCase().includes(term));
      });
    });

    qsa(".cs_dash_chat_form").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = form.querySelector("input");
        const text = (input?.value ?? "").trim();
        if (!text) return;
        const box = document.querySelector(".cs_dash_chat_messages");
        if (box) {
          const avatar = box.querySelector(".cs_me .cs_dash_chat_msg_avatar")?.cloneNode(true);
          const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          const msg = document.createElement("div");
          msg.className = "cs_dash_chat_msg cs_me";
          msg.innerHTML = '<div class="cs_dash_chat_bubble"><p></p><time></time></div>';
          msg.querySelector("p").textContent = text;
          msg.querySelector("time").textContent = time;
          msg.querySelector("time").setAttribute("datetime", new Date().toISOString());
          if (avatar) msg.prepend(avatar);
          box.append(msg);
          box.scrollTop = box.scrollHeight;
        }
        qsa("input", form).forEach((el) => {
          el.value = "";
        });
        input.focus();
      });
    });
  }

  /* 05. Reviews */
  function reviews() {
    document.addEventListener("click", (e) => {
      const row = closest(e.target, "[data-row-delete]")?.closest("tr");
      if (row) fadeOut(row, 200).then(() => row.remove());
    });
    qsa("[data-approval]").forEach((toggle) => {
      toggle.addEventListener("change", () => {
        const row = toggle.closest("tr");
        if (row) row.dataset.status = toggle.checked ? "approved" : "non approved";
      });
    });
  }

  /* 06. Refund approval popup */
  function refund() {
    let row = null;
    const badge = { Approved: "cs_green", Pending: "cs_blue", Rejected: "cs_red" };
    const setStatusText = (text) => {
      qsa("#refundModal .cs_dash_refund_status").forEach((el) => {
        el.textContent = text;
      });
    };

    document.addEventListener("click", (e) => {
      const trigger = closest(e.target, "[data-refund-status]");
      if (!trigger) return;
      row = trigger.closest("tr");
      setStatusText(trigger.dataset.refundStatus);
    });

    qsa("[data-refund-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const status = btn.dataset.refundAction;
        setStatusText(status);
        if (row) {
          row.dataset.status = status.toLowerCase();
          qsa(".cs_dash_badge", row).forEach((el) => {
            el.classList.remove("cs_green", "cs_blue", "cs_red");
            if (badge[status]) el.classList.add(badge[status]);
            el.textContent = status;
          });
          qsa("[data-refund-status]", row).forEach((el) => {
            el.dataset.refundStatus = status;
          });
        }
        btn.closest(".cs_dash_modal")?.querySelector("[data-modal-close]")?.click();
      });
    });
  }
})();
