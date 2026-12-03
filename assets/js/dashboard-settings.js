/*=============================================================
  Shopily Dashboard - Staff, Settings & Profile pages
  ---------------------------------------------------------------
  01. Check all       ([data-check-all="name"] toggles inputs[name])
  02. Image upload    ([data-upload] preview + remove)
  03. Tabs            (.cs_dash_set_tabs / .cs_dash_set_panel)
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

  ready(() => {
    checkAll();
    imageUpload();
    tabs();
  });

  /*-------------------------------------------------------------
    01. Check all
  -------------------------------------------------------------*/
  function checkAll() {
    document.querySelectorAll("[data-check-all]").forEach((master) => {
      const items = [...document.querySelectorAll(`input[name="${master.dataset.checkAll}"]`)];

      master.addEventListener("change", () => {
        items.forEach((item) => {
          item.checked = master.checked;
        });
      });

      items.forEach((item) => {
        item.addEventListener("change", () => {
          const checked = items.filter((el) => el.checked).length;
          master.checked = checked === items.length;
          master.indeterminate = checked > 0 && checked < items.length;
        });
      });
    });
  }

  /*-------------------------------------------------------------
    02. Image upload preview
  -------------------------------------------------------------*/
  function imageUpload() {
    document.querySelectorAll("[data-upload]").forEach((box) => {
      const inputs = box.querySelectorAll('input[type="file"]');
      const imgs = box.querySelectorAll(".cs_dash_set_upload_img");
      let objectUrl = null;

      const setImage = (src, hidden) => {
        imgs.forEach((img) => {
          img.setAttribute("src", src);
          img.hidden = hidden;
        });
      };

      inputs.forEach((input) => {
        input.addEventListener("change", () => {
          const file = input.files?.[0];
          if (!file || !/^image\//.test(file.type)) return;
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          objectUrl = URL.createObjectURL(file);
          setImage(objectUrl, false);
          box.classList.add("cs_has_image");
        });
      });

      box.querySelectorAll(".cs_dash_set_upload_remove").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          objectUrl = null;
          inputs.forEach((input) => {
            input.value = "";
          });
          // 1x1 transparent GIF: keeps the <img> valid (src must not be empty)
          setImage("data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==", true);
          box.classList.remove("cs_has_image");
        });
      });
    });
  }

  /*-------------------------------------------------------------
    03. Tabs
  -------------------------------------------------------------*/
  function tabs() {
    document.querySelectorAll(".cs_dash_set_tabs").forEach((tablist) => {
      const tabEls = [...tablist.querySelectorAll('[role="tab"]')];

      const activate = (target) => {
        tabEls.forEach((tab) => {
          const on = tab === target;
          tab.classList.toggle("active", on);
          tab.setAttribute("aria-selected", String(on));
          if (on) {
            tab.removeAttribute("tabindex");
          } else {
            tab.setAttribute("tabindex", "-1");
          }
          const panel = document.getElementById(tab.getAttribute("aria-controls"));
          if (panel) {
            panel.classList.toggle("active", on);
            panel.hidden = !on;
          }
        });
      };

      tabEls.forEach((tab, i) => {
        tab.addEventListener("click", () => {
          activate(tab);
        });

        tab.addEventListener("keydown", (e) => {
          let next = null;
          if (e.key === "ArrowRight") next = (i + 1) % tabEls.length;
          if (e.key === "ArrowLeft") next = (i - 1 + tabEls.length) % tabEls.length;
          if (e.key === "Home") next = 0;
          if (e.key === "End") next = tabEls.length - 1;
          if (next === null) return;
          e.preventDefault();
          const target = tabEls[next];
          activate(target);
          target.focus();
        });
      });
    });
  }
})();
