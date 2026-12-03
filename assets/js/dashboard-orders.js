/*--------------------------------------------------------------
>> Dashboard: Orders + POS pages
----------------------------------------------------------------
01. Order list filters (payment / delivery status, order ID)
02. Order list delete row
03. Order details print invoice
04. POS product filter (category + search)
05. POS cart (add, quantity +/-, remove, totals, reset)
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
  const siblings = (el, selector) =>
    el.parentElement ? [...el.parentElement.children].filter((sib) => sib !== el && (!selector || sib.matches(selector))) : [];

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

  ready(() => {
    /*--------------------------------------------------------------
      01. Order list filters
    --------------------------------------------------------------*/
    const orderTables = qsa(".cs_dash_order_table");

    function filterOrders() {
      const field = (name) => document.querySelector(`.cs_dash_order_filters [name='${name}']`)?.value;
      const delivery = field("delivery");
      const payment = field("payment");
      const query = (field("order_id") ?? "").trim().toLowerCase().replace("#", "");
      let visible = 0;

      orderTables.forEach((table) => {
        qsa("tbody tr", table).forEach((row) => {
          const id = (row.firstElementChild?.textContent ?? "").toLowerCase().replace("#", "");
          const match =
            (!delivery || row.dataset.delivery === delivery) &&
            (!payment || row.dataset.payment === payment) &&
            (!query || id.includes(query));
          row.classList.toggle("cs_hidden", !match);
          if (match) visible++;
        });
      });
      orderTables.forEach((table) => {
        siblings(table, ".cs_dash_table_empty").forEach((empty) => {
          empty.hidden = visible > 0;
        });
      });
    }

    if (orderTables.length) {
      qsa(".cs_dash_order_filters").forEach((form) => {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          filterOrders();
        });
      });
      qsa(".cs_dash_order_filters select").forEach((select) => {
        select.addEventListener("change", filterOrders);
      });
    }

    /*--------------------------------------------------------------
      02. Order list delete row
    --------------------------------------------------------------*/
    document.addEventListener("click", (e) => {
      const btn = e.target instanceof Element ? e.target.closest(".cs_dash_order_delete") : null;
      const row = btn?.closest("tr");
      if (row) fadeOut(row, 200).then(() => row.remove());
    });

    /*--------------------------------------------------------------
      03. Order details print invoice
    --------------------------------------------------------------*/
    qsa(".cs_dash_print_invoice").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.print();
      });
    });

    /*--------------------------------------------------------------
      04. POS product filter
    --------------------------------------------------------------*/
    const posGrids = qsa(".cs_dash_pos_grid");
    const posCategory = document.getElementById("posCategory");
    const posSearch = document.getElementById("posSearch");

    function filterProducts() {
      const category = posCategory?.value;
      const query = (posSearch?.value ?? "").trim().toLowerCase();
      let visible = 0;

      posGrids.forEach((grid) => {
        qsa(":scope > li", grid).forEach((item) => {
          const name = String(item.querySelector(".cs_dash_pos_product")?.dataset.name).toLowerCase();
          const match = (!category || item.dataset.category === category) && (!query || name.includes(query));
          item.classList.toggle("cs_hidden", !match);
          if (match) visible++;
        });
      });
      qsa(".cs_dash_pos_empty").forEach((empty) => {
        empty.hidden = visible > 0;
      });
    }

    if (posGrids.length) {
      posCategory?.addEventListener("change", filterProducts);
      posSearch?.addEventListener("input", filterProducts);
      qsa(".cs_dash_pos_toolbar").forEach((form) => {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          filterProducts();
        });
      });
    }

    /*--------------------------------------------------------------
      05. POS cart
    --------------------------------------------------------------*/
    const cart = document.querySelector(".cs_dash_pos_cart tbody");
    if (!cart) return;

    const money = (n) => `$${Math.abs(n).toFixed(2)}`;
    const num = (val) => {
      const n = parseFloat(String(val).replace(/[^0-9.]/g, ""));
      return isNaN(n) ? 0 : n;
    };
    // "10%" -> 10% of base, "5" -> 5
    const amountOrPercent = (val, base) => {
      const str = String(val).trim();
      if (!str) return 0;
      return str.includes("%") ? (base * num(str)) / 100 : num(str);
    };
    const htmlEntities = { "&": "&", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    const escapeHtml = (str) => String(str).replace(/[&<>"']/g, (ch) => htmlEntities[ch]);
    const inputValue = (id) => document.getElementById(id)?.value;
    const cartRows = () => qsa(":scope > tr[data-id]", cart);
    const setText = (selector, text) => {
      qsa(selector).forEach((el) => {
        el.textContent = text;
      });
    };

    function renumber() {
      const rows = cartRows();
      rows.forEach((row, i) => {
        qsa(":scope > .cs_no", row).forEach((cell) => {
          cell.textContent = String(i + 1).padStart(2, "0");
        });
      });
      qsa(":scope > .cs_dash_pos_cart_empty", cart).forEach((el) => el.remove());
      if (!rows.length) {
        cart.insertAdjacentHTML(
          "beforeend",
          '<tr class="cs_dash_pos_cart_empty"><td colspan="5">No items in cart. Click a product to add it.</td></tr>'
        );
      }
    }

    function updateTotals() {
      let subtotal = 0;
      cartRows().forEach((row) => {
        subtotal += num(row.dataset.price) * num(row.querySelector("output")?.textContent ?? "");
      });
      const discount = Math.min(amountOrPercent(inputValue("posDiscount"), subtotal), subtotal);
      const vat = amountOrPercent(inputValue("posVat"), subtotal - discount);
      const total = subtotal - discount + vat;
      const paid = num(inputValue("posPaid"));
      const due = total - paid;

      setText("[data-pos='subtotal']", money(subtotal));
      setText("[data-pos='discount']", `-${money(discount)}`);
      setText("[data-pos='vat']", `+${money(vat)}`);
      setText("[data-pos='total']", money(total));
      setText("[data-pos='due']", due >= 0 ? `Due ${money(due)}` : `Change ${money(due)}`);
    }

    function addToCart(product) {
      const id = String(product.dataset.id);
      const existing = cartRows().find((row) => row.dataset.id === id);
      if (existing) {
        const out = existing.querySelector("output");
        if (out) out.textContent = String(num(out.textContent) + 1);
      } else {
        const name = escapeHtml(product.dataset.name);
        const price = num(product.dataset.price);
        cart.insertAdjacentHTML(
          "beforeend",
          `<tr data-id="${escapeHtml(id)}" data-price="${price}">` +
            '<td class="cs_no"></td>' +
            `<td class="cs_item"><span class="cs_dash_pos_item_name" title="${name}">${name}</span></td>` +
            '<td class="cs_qty"><div class="cs_dash_qty">' +
            '<button type="button" class="cs_minus" aria-label="Decrease quantity"></button>' +
            '<output aria-live="polite">1</output>' +
            '<button type="button" class="cs_plus" aria-label="Increase quantity"></button>' +
            "</div></td>" +
            `<td class="cs_price">${money(price)}</td>` +
            '<td class="cs_action"><div class="cs_dash_table_actions"><button type="button" class="cs_dash_pos_remove" aria-label="Remove item">' +
            '<img src="../assets/img/dashboard/icon-delete.svg" alt=""></button></div></td>' +
            "</tr>"
        );
      }
      renumber();
      updateTotals();
    }

    qsa(".cs_dash_pos_product").forEach((product) => {
      product.addEventListener("click", () => {
        addToCart(product);
      });
    });

    // Delegated: rows are added later
    cart.addEventListener("click", (e) => {
      if (!(e.target instanceof Element)) return;

      const qtyBtn = e.target.closest(".cs_plus, .cs_minus");
      if (qtyBtn && cart.contains(qtyBtn)) {
        const out = siblings(qtyBtn, "output")[0];
        if (out) {
          const qty = num(out.textContent) + (qtyBtn.classList.contains("cs_plus") ? 1 : -1);
          out.textContent = String(Math.max(1, qty));
        }
        updateTotals();
      }

      const removeBtn = e.target.closest(".cs_dash_pos_remove");
      if (removeBtn && cart.contains(removeBtn)) {
        removeBtn.closest("tr")?.remove();
        renumber();
        updateTotals();
      }
    });

    ["posDiscount", "posVat", "posPaid"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", updateTotals);
    });

    qsa("[data-pos-reset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cart.replaceChildren();
        ["posDiscount", "posVat", "posPaid"].forEach((id) => {
          const input = document.getElementById(id);
          if (input) input.value = "";
        });
        const customer = document.getElementById("posCustomer");
        if (customer) {
          customer.selectedIndex = 0;
          customer.tomselect?.setValue(customer.value, true); // keep the custom select in sync
        }
        const payment = document.querySelector("input[name='pos_payment']");
        if (payment) payment.checked = true;
        renumber();
        updateTotals();
      });
    });

    updateTotals();
  });
})();
