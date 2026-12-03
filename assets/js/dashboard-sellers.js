/*--------------------------------------------------------------
  Dashboard - Customers & Sellers pages
  Fills the "Pay To Seller" and "Requested message" modals with the
  data of the clicked row (payout-request.html).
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

  // Delegated listener on document: handler(e, matchedElement)
  const on = (type, selector, handler) => {
    document.addEventListener(type, (e) => {
      const el = e.target instanceof Element ? e.target.closest(selector) : null;
      if (el) handler(e, el);
    });
  };

  const setText = (root, selector, text) => {
    root.querySelectorAll(selector).forEach((el) => {
      el.textContent = text;
    });
  };

  ready(() => {
    // Pay to seller modal
    on("click", '[data-modal-open="#payToSellerModal"]', (e, btn) => {
      const modal = document.getElementById("payToSellerModal");
      if (!modal) return;
      const { seller, due, requested } = btn.dataset;
      if (seller) setText(modal, "[data-pay-seller]", seller);
      if (due) setText(modal, "[data-pay-due]", due);
      if (requested) {
        setText(modal, "[data-pay-requested]", requested);
        const amount = modal.querySelector("#payAmount");
        if (amount) amount.value = requested;
      }
    });

    // Requested message modal
    on("click", '[data-modal-open="#requestMessageModal"]', (e, btn) => {
      const message = btn.dataset.message;
      if (message) setText(document, "#requestMessageModal [data-request-message]", message);
    });

    // Demo forms inside modals: close instead of submitting
    document.querySelectorAll(".cs_dash_pay_form").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        form.closest(".cs_dash_modal")?.querySelector("[data-modal-close]")?.click();
      });
    });
  });
})();
