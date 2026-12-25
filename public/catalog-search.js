"use strict";
// Both search fields use the same published list, ranking, filters and URL state.
window.createCatalogSearch = ({ esc, icon, apply, submit, openItem }) => {
  const $ = (selector) => document.querySelector(selector);
  const hero = $("#searchForm"),
    home = $("#searchInput");
  const inline = $("#libraryQuery"),
    clear = $("#librarySearch [data-clear]");
  const panel = $("#searchPreview"),
    options = $("#searchOptions");
  let matches = [],
    query = "",
    scopeCount = 0,
    selected = -1;
  const composing = new Set();
  let pendingInput = false;

  function close() {
    panel.hidden = true;
    home.setAttribute("aria-expanded", "false");
    home.removeAttribute("aria-activedescendant");
    selected = -1;
    options.replaceChildren();
  }
  function fit() {
    if (panel.hidden) return;
    const viewport = window.visualViewport;
    const bottom = viewport
      ? viewport.height + viewport.offsetTop
      : innerHeight;
    const space = bottom - hero.getBoundingClientRect().bottom - 18;
    panel.style.maxHeight = Math.max(132, Math.floor(space)) + "px";
  }
  function preview() {
    close();
    if (!query || home.value.trim() !== query || composing.has(home)) return;
    const count = matches.length;
    const limited = scopeCount > count;
    $("#previewCount").textContent = count
      ? (limited ? "当前筛选内 " : "找到 ") +
        count +
        " 份资料" +
        (count > 4 ? "，显示前 4 份" : "")
      : limited
        ? "当前筛选内没有匹配项"
        : "没有找到匹配的资料";
    options.innerHTML = matches
      .slice(0, 4)
      .map(
        (item, i) =>
          `<div role="option" aria-selected="false" id="searchOption${i}" data-result="${esc(item.id)}">
        <span class="preview-symbol" data-kind="${esc(item.kind)}">${icon(item.kind === "模板" ? "file" : "book")}</span>
        <span class="preview-name">${esc(item.title)}</span>
        <small>${esc(item.kind)}${item.format ? " · " + esc(item.format) : ""}</small>${icon("chevron-right")}
      </div>`,
      )
      .join("");
    $("#previewHint").hidden = count > 0 || limited;
    $("#previewExpand").hidden = !limited;
    $("#previewAll").hidden = !count;
    $("#previewAll span").textContent = "在资料库查看 " + count + " 份结果";
    panel.hidden = false;
    panel.scrollTop = 0;
    home.setAttribute("aria-expanded", "true");
    fit();
  }
  function sync(value, list, allCount) {
    query = value;
    matches = list;
    scopeCount = allCount;
    for (const field of [home, inline]) {
      if (composing.has(field) || (field === home && pendingInput)) continue;
      if (
        field.value.trim() !== value ||
        (!value && field !== document.activeElement)
      )
        field.value = value;
    }
    clear.hidden = !value;
    for (const btn of [$("#previewExpand"), $("#emptyExpand")]) {
      btn.textContent = "保留关键词，查看全部 " + allCount + " 份匹配资料";
    }
    $("#emptyExpand").hidden = !!list.length || !allCount || !value;
    $("#emptyReset").hidden = !$("#emptyExpand").hidden;
    if (!panel.hidden) preview();
  }
  function reset() {
    close();
    pendingInput = false;
    composing.clear();
    sync("", [], 0);
    home.value = inline.value = "";
  }
  function change(field) {
    if (composing.has(field)) return;
    if (field === home && $("#library").hidden) {
      pendingInput = true;
      return;
    }
    const term = field.value.trim();
    close();
    if (term !== query) apply(term);
    if (field === home && document.activeElement === home) preview();
  }
  // Input may arrive before the session and catalog requests finish.
  function resume() {
    if (!pendingInput) return;
    pendingInput = false;
    change(home);
  }
  function choose(option) {
    const id = option.dataset.result;
    close();
    home.focus({ preventScroll: true });
    openItem(id);
  }
  function move(direction) {
    if (panel.hidden) preview();
    const list = options.children;
    if (!list.length) return;
    if (selected >= 0) list[selected].setAttribute("aria-selected", "false");
    selected =
      selected === -1 && direction < 0
        ? list.length - 1
        : (selected + direction + list.length) % list.length;
    const row = list[selected];
    row.setAttribute("aria-selected", "true");
    home.setAttribute("aria-activedescendant", row.id);
    // Move only the preview's own scroll area, never the page beneath it.
    const box = row.getBoundingClientRect(),
      bounds = panel.getBoundingClientRect();
    if (box.bottom > bounds.bottom)
      panel.scrollTop += box.bottom - bounds.bottom;
    else if (box.top < bounds.top) panel.scrollTop -= bounds.top - box.top;
  }
  for (const field of [home, inline]) {
    field.addEventListener("compositionstart", () => {
      composing.add(field);
      close();
    });
    field.addEventListener("compositionend", () => {
      composing.delete(field);
      change(field);
    });
    field.addEventListener("input", (event) => {
      if (!event.isComposing) change(field);
    });
  }
  home.addEventListener("click", preview);
  home.addEventListener("keydown", (event) => {
    if (event.isComposing || composing.has(home) || event.keyCode === 229)
      return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter" && selected >= 0) {
      event.preventDefault();
      choose(options.children[selected]);
    }
  });
  hero.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden && !event.isComposing) {
      event.preventDefault();
      close();
      home.focus({ preventScroll: true });
    }
  });
  options.addEventListener("mousedown", (event) => event.preventDefault());
  options.addEventListener("click", (event) => {
    const row = event.target.closest("[data-result]");
    if (row) choose(row);
  });
  $("#previewClose").onclick = () => {
    close();
    home.focus({ preventScroll: true });
  };
  for (const name of ["pointerdown", "focusin"])
    document.addEventListener(name, (event) => {
      if (!panel.hidden && !hero.contains(event.target)) close();
    });
  hero.addEventListener("submit", (event) => {
    event.preventDefault();
    if (composing.has(home)) return;
    pendingInput = false;
    close();
    submit(home.value.trim());
  });
  $("#librarySearch").addEventListener("submit", (event) => {
    event.preventDefault();
    if (composing.has(inline)) return;
    change(inline);
    inline.blur();
  });
  clear.onclick = () => {
    inline.value = "";
    change(inline);
    inline.focus({ preventScroll: true });
  };
  $("#previewExpand").onclick = () => {
    home.focus({ preventScroll: true });
    apply(query, true);
  };
  $("#emptyExpand").onclick = () => {
    apply(query, true);
    $("#resultCount").focus({ preventScroll: true });
  };
  function quick(term) {
    home.focus({ preventScroll: true });
    home.value = term;
    change(home);
  }
  function focus() {
    const heroBox = hero.getBoundingClientRect();
    const field =
      heroBox.top >= $("#topbar").offsetHeight || $("#library").hidden
        ? home
        : inline;
    field.focus({ preventScroll: true });
    const box = field.getBoundingClientRect();
    if (box.top < $("#topbar").offsetHeight || box.bottom > innerHeight)
      field.scrollIntoView({ block: "nearest", behavior: "instant" });
    if (field === home) preview();
  }
  window.addEventListener("resize", fit);
  window.visualViewport?.addEventListener("resize", fit);
  window.visualViewport?.addEventListener("scroll", fit);
  window.addEventListener(
    "scroll",
    () => {
      if (panel.hidden) return;
      if (hero.getBoundingClientRect().bottom < $("#topbar").offsetHeight)
        close();
      else fit();
    },
    { passive: true },
  );
  return { sync, close, reset, quick, focus, resume };
};
