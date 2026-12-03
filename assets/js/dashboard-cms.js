/*==============================================================
  Shopily dashboard - CMS pages
  1. Select-all checkboxes
  2. Image upload preview / remove
  3. Theme activate
  4. Blog editor toolbar
  5. Tags input
================================================================*/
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

  ready(() => {
    selectAll();
    imageUpload();
    themeActivate();
    editorToolbar();
    tagsInput();
  });

  /* 1. Select-all checkbox in a table head toggles every row checkbox */
  function selectAll() {
    on("change", "[data-check-all]", (e, master) => {
      const checked = master.checked;
      master
        .closest("table")
        ?.querySelectorAll("tbody .cs_dash_cms_check")
        .forEach((box) => {
          box.checked = checked;
        });
    });
    on("change", "tbody .cs_dash_cms_check", (e, box) => {
      const table = box.closest("table");
      if (!table) return;
      const items = [...table.querySelectorAll("tbody .cs_dash_cms_check")];
      const total = items.length;
      const done = items.filter((item) => item.checked).length;
      table.querySelectorAll("[data-check-all]").forEach((master) => {
        master.checked = total > 0 && total === done;
      });
    });
  }

  /* 2. Upload box: show the chosen image, remove button clears it */
  function imageUpload() {
    on("change", ".cs_dash_cms_upload input[type='file']", (e, input) => {
      const box = input.closest(".cs_dash_cms_upload");
      const file = input.files?.[0];
      if (!file || !/^image\//.test(file.type)) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (!box) return;
        let img = box.querySelector(".cs_dash_cms_upload_preview");
        if (!img) {
          img = document.createElement("img");
          img.className = "cs_dash_cms_upload_preview";
          img.alt = "Selected image preview";
          box.prepend(img);
        }
        img.setAttribute("src", ev.target.result);
        box.classList.add("cs_has_image");
      };
      reader.readAsDataURL(file);
    });

    on("click", ".cs_dash_cms_upload_remove", (e, btn) => {
      const box = btn.closest(".cs_dash_cms_upload");
      if (!box) return;
      box.querySelectorAll(".cs_dash_cms_upload_preview").forEach((img) => img.remove());
      box.querySelectorAll("input[type='file']").forEach((input) => {
        input.value = "";
      });
      box.classList.remove("cs_has_image");
    });
  }

  /* 3. Themes: clicking "Activate" makes that theme the activated one */
  function themeActivate() {
    on("click", "[data-theme-activate]", (e, btn) => {
      btn
        .closest(".cs_dash_themes")
        ?.querySelectorAll("[data-theme-activate]")
        .forEach((el) => {
          el.textContent = "Activate";
          el.setAttribute("aria-pressed", "false");
        });
      btn.textContent = "Activated";
      btn.setAttribute("aria-pressed", "true");
    });
  }

  /* 4. Minimal rich-text toolbar for the blog content editor */
  function editorToolbar() {
    on("mousedown", ".cs_dash_cms_editor_toolbar button", (e) => {
      e.preventDefault(); // keep the selection inside the editor
    });
    on("click", ".cs_dash_cms_editor_toolbar button[data-cmd]", (e, btn) => {
      btn.closest(".cs_dash_cms_editor")?.querySelector(".cs_dash_cms_editor_body")?.focus();
      try {
        document.execCommand(btn.dataset.cmd, false, null);
      } catch (err) {
        /* execCommand unsupported: ignore */
      }
    });
  }

  /* 5. Tags: "ADD" (or Enter) splits the input by commas into removable chips */
  function tagsInput() {
    const addTags = (wrap) => {
      if (!wrap) return;
      const input = wrap.querySelector("[data-tags-input]");
      const list = wrap.querySelector("[data-tags-list]");
      if (!input) return;
      input.value
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((tag) => {
          if (!list) return;
          const li = document.createElement("li");
          li.textContent = tag;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.innerHTML = "&times;";
          btn.setAttribute("aria-label", `Remove tag ${tag}`);
          li.append(btn);
          list.append(li);
        });
      wrap.querySelectorAll("[data-tags-input]").forEach((el) => {
        el.value = "";
      });
    };

    on("click", "[data-tags-add]", (e, btn) => {
      addTags(btn.closest("[data-tags]"));
    });
    on("keydown", "[data-tags-input]", (e, input) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addTags(input.closest("[data-tags]"));
      }
    });
    on("click", "[data-tags-list] button", (e, btn) => {
      btn.closest("li")?.remove();
    });
  }
})();
