/*==============================================================
  Shopily dashboard - Products pages
  - Image upload previews (cover, thumbnails, category image)
  - Remove uploaded images
  - Attribute value rows (add / remove)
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

  function readImage(file, done) {
    if (!file || !/^image\//.test(file.type)) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      done(e.target.result);
    };
    reader.readAsDataURL(file);
  }

  ready(() => {
    /* ---------- Single image preview (category image, cover image) ---------- */
    on("change", "[data-upload-preview]", (e, input) => {
      const box = input.closest(".cs_dash_prd_upload");
      const cover = input.closest(".cs_dash_prd_cover");

      readImage(input.files?.[0], (src) => {
        if (cover) {
          cover.querySelectorAll(":scope > img").forEach((img) => img.setAttribute("src", src));
          cover.classList.remove("cs_empty");
          return;
        }
        if (!box) return;
        let preview = box.querySelector(".cs_dash_prd_upload_preview");
        if (!preview) {
          preview = document.createElement("img");
          preview.className = "cs_dash_prd_upload_preview";
          preview.alt = "Selected image preview";
          box.prepend(preview);
        }
        preview.setAttribute("src", src);
        box.classList.add("cs_has_image");
      });
      input.value = "";
    });

    /* ---------- Thumbnail images ---------- */
    on("change", "[data-upload-thumbs]", (e, input) => {
      const add = input.closest(".cs_dash_prd_upload");
      [...(input.files || [])].forEach((file) => {
        readImage(file, (src) => {
          if (!add) return;
          const thumb = document.createElement("div");
          thumb.className = "cs_dash_prd_thumb";
          thumb.innerHTML =
            '<img alt="Product thumbnail">' +
            '<button type="button" class="cs_dash_prd_img_remove" data-remove-image aria-label="Remove thumbnail image">' +
            '<img src="../assets/img/dashboard/products/icon-trash-sm.svg" alt="">' +
            "</button>";
          thumb.querySelector(":scope > img").setAttribute("src", src);
          add.before(thumb);
        });
      });
      input.value = "";
    });

    /* ---------- Remove image ---------- */
    on("click", "[data-remove-image]", (e, btn) => {
      const cover = btn.closest(".cs_dash_prd_cover");
      if (cover) {
        cover.classList.add("cs_empty");
        return;
      }
      btn.closest(".cs_dash_prd_thumb")?.remove();
    });

    /* ---------- Attribute values ---------- */
    let valueCount = 0;

    on("click", "[data-add-value]", (e, btn) => {
      const list = btn.closest("form")?.querySelector(".cs_dash_prd_value_list");
      const rows = list ? list.querySelectorAll(":scope > .cs_dash_prd_value_row") : [];
      const last = rows[rows.length - 1];
      if (!last) return;
      const row = last.cloneNode(true);
      const id = `${list.id}_new_${++valueCount}`;
      row.querySelectorAll("label").forEach((label) => label.setAttribute("for", id));
      row.querySelectorAll("input").forEach((input) => {
        input.id = id;
        input.value = "";
      });
      list.append(row);
      row.querySelector("input")?.focus();
    });

    on("click", "[data-remove-value]", (e, btn) => {
      const row = btn.closest(".cs_dash_prd_value_row");
      if (!row) return;
      const hasSiblings = [...row.parentElement.children].some(
        (sib) => sib !== row && sib.matches(".cs_dash_prd_value_row")
      );
      if (hasSiblings) {
        row.remove();
      } else {
        row.querySelectorAll("input").forEach((input) => {
          input.value = "";
        });
        row.querySelector("input")?.focus();
      }
    });
  });
})();
