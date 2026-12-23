"use strict";
(() => {
  const items = window.CATALOG_ITEMS;
  const $ = (s) => document.querySelector(s);
  const esc = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const paths = {
    search: '<circle cx="10.8" cy="10.8" r="7.3"/><path d="m16 16 4.5 4.5"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    moon: '<path d="M20.7 13.2A8.6 8.6 0 0 1 10.8 3.3a8.7 8.7 0 1 0 9.9 9.9Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    "arrow-up-right": '<path d="M6 18 18 6M6 6h12v12"/>',
    "arrow-right": '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    "arrow-up": '<path d="M12 20V4m-6 6 6-6 6 6"/>',
    "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    "chevron-right": '<path d="m9 5 7 7-7 7"/>',
    "chevron-left": '<path d="m15 5-7 7 7 7"/>',
    book: '<path d="M12 6c-3-3-7-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v15"/>',
    chart: '<path d="M4 3v17h17M7 14l4-5 4 3 6-8"/><path d="M17 4h4v4"/>',
    layers:
      '<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
    megaphone: '<path d="m4 9 15-5v15L4 14V9Zm3 6 2 6h4l-2-5M2 10v3M22 8v7"/>',
    sparkles:
      '<path d="m13 3 2.5 6.5L22 12l-6.5 2.5L13 21l-2.5-6.5L4 12l6.5-2.5L13 3ZM4 2v5M1.5 4.5h5"/>',
    library: '<path d="M4 4v16M9 4v16M14 4v16M18 4l4 16"/>',
    reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    list: '<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/>',
    trending: '<path d="m3 17 6-6 4 4 8-10M15 5h6v6"/>',
    layout:
      '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 9v12"/>',
    shield:
      '<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Z"/><path d="m8 12 3 3 5-6"/>',
    clipboard:
      '<rect x="5" y="4" width="15" height="18" rx="2"/><rect x="9" y="2" width="7" height="4" rx="1"/><path d="m8 13 2 2 4-4M14 17h3"/>',
    ruler: '<path d="m3 17 14-14 4 4L7 21l-4-4Zm4-4 3 3m0-6 2 2m1-5 3 3"/>',
    file: '<path d="M14 2H5v20h15V8l-6-6Zm0 0v6h6M8 12h8M8 16h8"/>',
    network:
      '<rect x="8" y="2" width="8" height="5" rx="1"/><rect x="2" y="17" width="8" height="5" rx="1"/><rect x="14" y="17" width="8" height="5" rx="1"/><path d="M12 7v5M6 17v-5h12v5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="m6 6 12 12M6 18 18 6"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    printer: '<path d="M6 9V3h12v6M6 17H3v-7h18v7h-3M6 14h12v7H6zM17 12h1"/>',
  };
  const icon = (name) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    (paths[name] || paths.file) +
    "</svg>";
  const hydrate = (root = document) =>
    root.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = icon(el.dataset.icon);
    });
  const load = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  function persist(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  const stored = load("qw-catalog-saved-v1", []);
  const saved = new Set(
    Array.isArray(stored)
      ? stored.filter((id) => items.some((x) => x.id === id))
      : [],
  );
  const state = {
    q: "",
    kind: "全部",
    topic: "全部",
    savedOnly: false,
    page: 1,
    sort: "recommended",
    view: load("qw-catalog-view", "grid") === "list" ? "list" : "grid",
  };
  const kinds = ["全部", "体系条款", "质量工具", "方法卡", "现场审核", "模板"];
  const topics = [
    "全部",
    "问题闭环",
    "根因分析",
    "风险思维",
    "核心工具",
    "体系实践",
  ];
  const pageSize = 9;
  const dialog = $("#detailDialog");
  let toastTimer,
    searchTimer,
    lastRoute = "#library",
    closeRoute = "#library";
  let returnFocus = null;
  function toast(message) {
    $("#toast").textContent = message;
    $("#toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 2400);
  }
  const tone = (x) => (x.tone === "green" ? "" : "tone-" + x.tone);
  function coverDrawing(id) {
    const drawings = {
      "8d": '<circle cx="94" cy="72" r="49" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="5 7"/><circle cx="94" cy="72" r="32" fill="none" stroke="currentColor" stroke-width="2"/><path d="m77 72 12 12 26-28" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="94" cy="23" r="5" fill="currentColor"/><circle cx="143" cy="72" r="5" fill="currentColor"/><circle cx="94" cy="121" r="5" fill="currentColor"/>',
      spc: '<path d="M8 120h160M18 16v104" stroke="currentColor" opacity=".4"/><path d="M18 43h146M18 91h146" stroke="currentColor" stroke-dasharray="4 4" opacity=".6"/><path d="m18 82 17-12 14 4 16-21 14 14 18-8 16 19 15-10 17 2 20-21" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M18 67h146" stroke="currentColor" opacity=".3"/><circle cx="65" cy="53" r="4" fill="currentColor"/><circle cx="113" cy="78" r="4" fill="currentColor"/>',
      iatf: '<path d="m99 13 47 20v34c0 35-47 58-47 58S52 102 52 67V33l47-20Z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="m99 27 34 15v25c0 23-34 43-34 43S65 90 65 67V42l34-15Z" fill="none" stroke="currentColor" opacity=".5"/><path d="m79 65 14 14 26-29" fill="none" stroke="currentColor" stroke-width="3"/>',
      pfmea:
        '<g fill="none" stroke="currentColor" stroke-width="1"><rect x="36" y="18" width="34" height="29" rx="4"/><rect x="79" y="18" width="34" height="29" rx="4"/><rect x="122" y="18" width="34" height="29" rx="4"/><rect x="36" y="56" width="34" height="29" rx="4"/><rect x="79" y="56" width="34" height="29" rx="4"/><rect x="122" y="56" width="34" height="29" rx="4"/><rect x="36" y="94" width="34" height="29" rx="4"/><rect x="79" y="94" width="34" height="29" rx="4"/><rect x="122" y="94" width="34" height="29" rx="4"/></g><rect x="79" y="56" width="34" height="29" rx="4" fill="currentColor" opacity=".25"/><path d="m89 71 5 5 10-12" fill="none" stroke="currentColor" stroke-width="2"/>',
    };
    return (
      '<svg viewBox="0 0 185 145" aria-hidden="true">' + drawings[id] + "</svg>"
    );
  }
  function feature(x, i) {
    return (
      '<a class="feature-card" href="#resource=' +
      x.id +
      '"><div class="feature-cover cover-' +
      x.id +
      '"><span class="cover-number">ESSENTIAL / 0' +
      (i + 1) +
      '</span><div class="cover-code">' +
      esc(x.code) +
      "<small>" +
      x.english +
      '</small></div><div class="cover-illustration">' +
      coverDrawing(x.id) +
      '</div></div><div class="feature-body"><div class="feature-eyebrow"><span></span>' +
      esc(x.kind) +
      " · 精选指南</div><h3>" +
      esc(x.title) +
      "</h3><p>" +
      esc(x.text) +
      '</p><div class="feature-bottom"><span>' +
      icon("book") +
      " " +
      x.steps.length +
      " 步速览</span><span>开始阅读 " +
      icon("arrow-right") +
      "</span></div></div></a>"
    );
  }
  function card(x) {
    const isSaved = saved.has(x.id);
    return (
      '<article class="resource-card"><span class="card-kind">' +
      esc(x.kind) +
      '</span><button type="button" class="bookmark-btn ' +
      (isSaved ? "saved" : "") +
      '" data-save="' +
      x.id +
      '" aria-label="' +
      (isSaved ? "取消收藏：" : "收藏：") +
      esc(x.title) +
      '" aria-pressed="' +
      isSaved +
      '">' +
      icon("bookmark") +
      '</button><div class="resource-art ' +
      tone(x) +
      '">' +
      icon(x.icon) +
      '<div class="art-code">' +
      esc(x.code) +
      "<small>" +
      x.english +
      '</small></div></div><div class="resource-body"><a href="#resource=' +
      x.id +
      '" class="resource-title">' +
      esc(x.title) +
      '</a><p class="resource-description">' +
      esc(x.text) +
      '</p><div class="resource-tags">' +
      x.tags.map((t) => '<span class="tag">' + esc(t) + "</span>").join("") +
      '</div><div class="resource-meta"><span>' +
      icon(x.kind === "模板" ? "download" : "book") +
      " " +
      (x.kind === "模板" ? x.format + " 模板" : x.steps.length + " 步速览") +
      '</span><span class="read-link">' +
      (x.kind === "模板" ? "查看模板" : "阅读指南") +
      " " +
      icon("arrow-up-right") +
      "</span></div></div></article>"
    );
  }
  function filtered() {
    const words = state.q.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    let list = items.filter(
      (x) =>
        (state.kind === "全部" || x.kind === state.kind) &&
        (state.topic === "全部" || x.tags.includes(state.topic)) &&
        (!state.savedOnly || saved.has(x.id)) &&
        words.every((w) =>
          (
            x.title +
            " " +
            x.kind +
            " " +
            x.code +
            " " +
            x.text +
            " " +
            x.tags.join(" ")
          )
            .toLocaleLowerCase()
            .includes(w),
        ),
    );
    if (state.sort === "name")
      list.sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
    if (state.sort === "type")
      list.sort(
        (a, b) =>
          a.kind.localeCompare(b.kind, "zh-CN") ||
          a.title.localeCompare(b.title, "zh-CN"),
      );
    return list;
  }
  function render() {
    $("#filters").innerHTML = kinds
      .map(
        (k) =>
          '<button type="button" data-kind="' +
          k +
          '" class="' +
          (state.kind === k ? "selected" : "") +
          '" aria-pressed="' +
          (state.kind === k) +
          '">' +
          (k === "全部" ? "全部资料" : k) +
          "<small>" +
          (k === "全部"
            ? items.length
            : items.filter((x) => x.kind === k).length) +
          "</small></button>",
      )
      .join("");
    $("#topicFilters").innerHTML = topics
      .map(
        (t) =>
          '<button type="button" data-topic="' +
          t +
          '" class="' +
          (state.topic === t ? "selected" : "") +
          '" aria-pressed="' +
          (state.topic === t) +
          '">' +
          (t === "全部" ? "全部主题" : t) +
          "</button>",
      )
      .join("");
    const list = filtered(),
      pages = Math.max(1, Math.ceil(list.length / pageSize));
    state.page = Math.min(Math.max(1, state.page), pages);
    const start = (state.page - 1) * pageSize,
      end = Math.min(start + pageSize, list.length);
    const grid = $("#libraryGrid");
    grid.innerHTML = list.slice(start, end).map(card).join("");
    grid.classList.toggle("list-view", state.view === "list");
    $("#totalCount").textContent = items.length + " 份";
    $("#resultCount").innerHTML =
      (state.savedOnly ? "我的收藏" : "全部资料") +
      " · 共 <strong>" +
      list.length +
      "</strong> 份" +
      (state.q ? " · “" + esc(state.q) + "”" : "");
    $("#emptyState").hidden = list.length > 0;
    $("#emptyMessage").textContent =
      state.savedOnly && saved.size === 0
        ? "点击资料卡片右上角的书签，将常用资料收藏到这里。"
        : "试试其他关键词，或清除筛选条件。";
    $("#pageSummary").textContent = list.length
      ? "显示第 " +
        (start + 1) +
        "–" +
        end +
        " 份，共 " +
        list.length +
        " 份资料"
      : "共 0 份资料";
    $("#pagination").innerHTML =
      pages > 1
        ? '<button type="button" data-page="' +
          (state.page - 1) +
          '" aria-label="上一页" ' +
          (state.page === 1 ? "disabled" : "") +
          ">" +
          icon("chevron-left") +
          "</button>" +
          Array.from(
            { length: pages },
            (_, i) =>
              '<button type="button" data-page="' +
              (i + 1) +
              '" class="' +
              (state.page === i + 1 ? "active" : "") +
              '" ' +
              (state.page === i + 1 ? 'aria-current="page"' : "") +
              ' aria-label="第 ' +
              (i + 1) +
              ' 页">' +
              (i + 1) +
              "</button>",
          ).join("") +
          '<button type="button" data-page="' +
          (state.page + 1) +
          '" aria-label="下一页" ' +
          (state.page === pages ? "disabled" : "") +
          ">" +
          icon("chevron-right") +
          "</button>"
        : "";
    $("#savedCount").textContent = saved.size;
    $("#savedFilter").classList.toggle("active", state.savedOnly);
    $("#savedFilter").setAttribute("aria-pressed", state.savedOnly);
    $(".save-dot").hidden = saved.size === 0;
    $("#gridView").classList.toggle("active", state.view === "grid");
    $("#gridView").setAttribute("aria-pressed", state.view === "grid");
    $("#listView").classList.toggle("active", state.view === "list");
    $("#listView").setAttribute("aria-pressed", state.view === "list");
    $("#sortSelect").value = state.sort;
    document.querySelectorAll("[data-save]").forEach((b) => {
      const active = saved.has(b.dataset.save);
      b.classList.toggle("saved", active);
      b.setAttribute("aria-pressed", active);
      const x = items.find((x) => x.id === b.dataset.save);
      b.setAttribute(
        "aria-label",
        (active ? "取消收藏：" : "收藏：") + x.title,
      );
    });
  }
  function libraryHash() {
    const p = new URLSearchParams();
    if (state.q) p.set("q", state.q);
    if (state.kind !== "全部") p.set("kind", state.kind);
    if (state.topic !== "全部") p.set("topic", state.topic);
    if (state.savedOnly) p.set("saved", "1");
    if (state.page > 1) p.set("page", state.page);
    if (state.sort !== "recommended") p.set("sort", state.sort);
    return "#library" + (p.size ? "?" + p : "");
  }
  function navActive(name) {
    document.querySelectorAll("[data-nav]").forEach((a) => {
      const active = a.dataset.nav === name;
      a.classList.toggle("active", active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }
  function writeState() {
    lastRoute = libraryHash();
    history.replaceState(null, "", lastRoute);
    navActive(
      state.kind === "模板"
        ? "templates"
        : state.kind === "方法卡"
          ? "methods"
          : "library",
    );
  }
  function scrollLibrary() {
    requestAnimationFrame(() =>
      $("#library").scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      }),
    );
  }
  function reset() {
    Object.assign(state, {
      q: "",
      kind: "全部",
      topic: "全部",
      savedOnly: false,
      page: 1,
      sort: "recommended",
    });
    $("#searchInput").value = "";
    render();
    writeState();
  }
  function toggleSave(id) {
    saved.has(id) ? saved.delete(id) : saved.add(id);
    const ok = persist("qw-catalog-saved-v1", [...saved]);
    render();
    toast(
      ok
        ? saved.has(id)
          ? "已加入我的收藏"
          : "已取消收藏"
        : "本次收藏已更新；浏览器限制存储，刷新后可能丢失",
    );
  }
  function showDialog(html) {
    returnFocus = document.activeElement;
    $("#dialogContent").innerHTML = html;
    hydrate($("#dialogContent"));
    if (!dialog.open) dialog.showModal();
    document.documentElement.style.overflow = "hidden";
    dialog.scrollTop = 0;
  }
  function openResource(id) {
    const x = items.find((x) => x.id === id);
    if (!x) {
      toast("没有找到这份资料");
      history.replaceState(null, "", lastRoute);
      return;
    }
    closeRoute = lastRoute;
    showDialog(
      '<div class="detail-header"><div class="detail-category">' +
        esc(x.kind) +
        " / " +
        x.english +
        '</div><h2 id="detailTitle">' +
        esc(x.title) +
        "</h2><p>" +
        esc(x.text) +
        '</p><div class="detail-meta">' +
        x.tags.map((t) => '<span class="tag">' + esc(t) + "</span>").join("") +
        '</div></div><div class="detail-main"><h3>' +
        (x.kind === "模板" ? "模板使用说明" : "现场应用步骤") +
        '</h3><ol class="detail-steps">' +
        x.steps
          .map(
            ([title, text], i) =>
              "<li><span>" +
              String(i + 1).padStart(2, "0") +
              "</span><div><h4>" +
              esc(title) +
              "</h4><p>" +
              esc(text) +
              "</p></div></li>",
          )
          .join("") +
        '</ol><div class="detail-tip">' +
        esc(x.tip) +
        '</div><div class="detail-actions">' +
        (x.file
          ? '<a class="primary-btn" href="' +
            x.file +
            '" download>' +
            icon("download") +
            " 下载" +
            (x.kind === "模板" ? "空白" : "配套") +
            "模板 · " +
            x.format +
            "</a>"
          : '<a class="primary-btn" href="' +
            x.workspace +
            '">前往工作台实践 ' +
            icon("arrow-up-right") +
            "</a>") +
        '<button type="button" class="secondary-btn ' +
        (saved.has(x.id) ? "saved" : "") +
        '" data-save="' +
        x.id +
        '" aria-pressed="' +
        saved.has(x.id) +
        '">' +
        icon("bookmark") +
        ' 收藏</button><button type="button" class="secondary-btn" data-copy="' +
        x.id +
        '">' +
        icon("copy") +
        ' 分享链接</button><button type="button" class="secondary-btn" id="printDetail">' +
        icon("printer") +
        ' 打印</button></div><p class="detail-footnote">本站提供自编学习提纲及原创空白模板，内容用于学习与现场讨论；正式执行请以标准原文、适用客户要求和组织受控文件为准。收藏仅保存在当前浏览器。</p></div>',
    );
  }
  function closeDialog() {
    if (dialog.open) dialog.close();
  }
  dialog.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    if (location.hash.startsWith("#resource="))
      history.replaceState(null, "", closeRoute);
    if (returnFocus && returnFocus.isConnected)
      returnFocus.focus({ preventScroll: true });
  });
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      closeDialog();
  });
  function route(initial = false) {
    const raw = location.hash || "#home";
    let h;
    try {
      h = decodeURIComponent(raw);
    } catch {
      h = "#home";
    }
    if (h.startsWith("#resource=")) {
      openResource(h.slice(10));
      return;
    }
    if (dialog.open) dialog.close();
    if (h === "#home" || h === "#about") {
      navActive(h.slice(1));
      lastRoute = raw;
      if (!initial) $(h).scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (h === "#methods" || h === "#templates" || h.startsWith("#category=")) {
      reset();
      state.kind =
        h === "#methods" ? "方法卡" : h === "#templates" ? "模板" : h.slice(10);
      if (!kinds.includes(state.kind)) state.kind = "全部";
      render();
      writeState();
      if (!initial || raw !== "#home") scrollLibrary();
      return;
    }
    if (h.startsWith("#library")) {
      const p = new URLSearchParams(raw.split("?")[1] || "");
      state.q = (p.get("q") || "").slice(0, 100);
      state.kind = kinds.includes(p.get("kind")) ? p.get("kind") : "全部";
      state.topic = topics.includes(p.get("topic")) ? p.get("topic") : "全部";
      state.savedOnly = p.get("saved") === "1";
      state.page = Math.max(1, parseInt(p.get("page"), 10) || 1);
      state.sort = ["name", "type"].includes(p.get("sort"))
        ? p.get("sort")
        : "recommended";
      $("#searchInput").value = state.q;
      render();
      writeState();
      scrollLibrary();
    }
  }
  function showHelp() {
    closeRoute = lastRoute;
    showDialog(
      '<div class="info-content"><div class="detail-category">Q-WORKBENCH / GUIDE</div><h2 id="detailTitle">让好方法，更容易找到。</h2><h3>搜索与浏览</h3><p>输入主题、工具名称或关键词实时筛选，按 Enter 或“搜索”定位到结果。按 / 快捷键可聚焦搜索框。分类与主题可组合使用，点击“重置”查看全部。</p><h3>收藏常用资料</h3><p>点击资料卡片右上角书签，或详情中的“收藏”。在“我的收藏”中集中查看，收藏保存在当前浏览器，清理浏览器数据会一并清除。</p><h3>下载与使用</h3><p>5 份原创模板无需登录。Markdown 文件可用文本或文档编辑器打开；CSV 可用表格软件打开。详情支持链接分享和打印。</p><h3>进入质量工作台</h3><p>点击“进入工作台”，继续使用原有问题闭环、8D、5Why、过程审核、质量工具与数据导出。工作记录仍保存在当前浏览器，建议定期在工作台备份。</p></div>',
    );
  }
  document.addEventListener("click", async (e) => {
    const save = e.target.closest("[data-save]");
    if (save) {
      toggleSave(save.dataset.save);
      return;
    }
    const kind = e.target.closest("[data-kind]");
    if (kind) {
      state.kind = kind.dataset.kind;
      state.page = 1;
      render();
      writeState();
      return;
    }
    const topic = e.target.closest("[data-topic]");
    if (topic) {
      state.topic = topic.dataset.topic;
      state.page = 1;
      render();
      writeState();
      return;
    }
    const query = e.target.closest("[data-query]");
    if (query) {
      reset();
      state.q = query.dataset.query;
      $("#searchInput").value = state.q;
      render();
      writeState();
      scrollLibrary();
      return;
    }
    const page = e.target.closest("[data-page]");
    if (page && !page.disabled) {
      state.page = Number(page.dataset.page);
      render();
      writeState();
      scrollLibrary();
      return;
    }
    const copy = e.target.closest("[data-copy]");
    if (copy) {
      const url = new URL(location.href);
      url.hash = "resource=" + copy.dataset.copy;
      try {
        await navigator.clipboard.writeText(url.href);
        toast("资料链接已复制");
      } catch {
        const area = document.createElement("textarea");
        area.value = url.href;
        dialog.append(area);
        area.select();
        let ok = false;
        try {
          ok = document.execCommand("copy");
        } catch {}
        area.remove();
        toast(ok ? "资料链接已复制" : "请从地址栏复制当前资料链接");
      }
      return;
    }
    const link = e.target.closest('a[href^="#"]');
    if (link) {
      $("#mobileNav").hidden = true;
      $("#menuToggle").setAttribute("aria-expanded", "false");
      $("#topbar").classList.remove("menu-open");
      if (link.getAttribute("href") === location.hash) route();
    }
    if (e.target.closest("#printDetail")) window.print();
  });
  $("#searchInput").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.q = $("#searchInput").value.trim();
      state.page = 1;
      render();
      writeState();
    }, 130);
  });
  $("#searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    clearTimeout(searchTimer);
    state.q = $("#searchInput").value.trim();
    state.page = 1;
    render();
    writeState();
    scrollLibrary();
  });
  $("#sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    state.page = 1;
    render();
    writeState();
  });
  $("#resetFilters").onclick = reset;
  $("#emptyReset").onclick = reset;
  $("#savedFilter").onclick = () => {
    state.savedOnly = !state.savedOnly;
    state.page = 1;
    render();
    writeState();
  };
  $("#savedNav").onclick = () => {
    reset();
    state.savedOnly = true;
    render();
    writeState();
    scrollLibrary();
  };
  $("#gridView").onclick = () => {
    state.view = "grid";
    persist("qw-catalog-view", "grid");
    render();
  };
  $("#listView").onclick = () => {
    state.view = "list";
    persist("qw-catalog-view", "list");
    render();
  };
  function syncTheme() {
    const dark = document.documentElement.dataset.theme === "dark";
    $("#themeToggle").innerHTML = icon(dark ? "sun" : "moon");
    $("#themeToggle").setAttribute(
      "aria-label",
      dark ? "切换为浅色主题" : "切换为深色主题",
    );
  }
  $("#themeToggle").onclick = () => {
    const theme =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("q-theme", theme);
    } catch {}
    syncTheme();
  };
  $("#menuToggle").onclick = () => {
    const open = $("#mobileNav").hidden;
    $("#mobileNav").hidden = !open;
    $("#menuToggle").setAttribute("aria-expanded", open);
    $("#menuToggle").setAttribute(
      "aria-label",
      open ? "关闭导航菜单" : "打开导航菜单",
    );
    $("#topbar").classList.toggle("menu-open", open);
  };
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "/" &&
      !dialog.open &&
      !e.ctrlKey &&
      !e.metaKey &&
      !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) &&
      !document.activeElement.isContentEditable
    ) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      $("#searchInput").focus({ preventScroll: true });
    }
    if (e.key === "Escape" && !$("#mobileNav").hidden) {
      $("#menuToggle").click();
      $("#menuToggle").focus();
    }
  });
  $("#dialogClose").onclick = closeDialog;
  $("#backTop").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
  $("#helpButton").onclick = showHelp;
  $("#updateNotice").onclick = () => {
    closeRoute = lastRoute;
    showDialog(
      '<div class="info-content"><div class="detail-category">WHAT’S NEW / 2026.12.23</div><h2 id="detailTitle">让知识，更好用。</h2><p>资料库全新改版，保留原有质量工程学习内容和工作台。</p><ul><li>整理 ' +
        items.length +
        " 份资料，覆盖体系、工具、方法和现场审核。</li><li>5 份原创空白模板，支持直接下载。</li><li>支持实时搜索、组合筛选、分页和两种浏览视图。</li><li>新增本机收藏、深浅主题、资料分享及打印。</li><li>保留问题闭环、过程审核、质量工具与备份导出入口。</li></ul><p>感谢每一次认真学习，也感谢每一次持续改善。</p></div>",
    );
  };
  function onScroll() {
    $("#topbar").classList.toggle("scrolled", scrollY > 40);
    $("#backTop").hidden = scrollY < 650;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("hashchange", () => route());
  window.addEventListener("storage", (e) => {
    if (e.key === "qw-catalog-saved-v1") {
      const value = load(e.key, []);
      saved.clear();
      if (Array.isArray(value))
        value
          .filter((id) => items.some((x) => x.id === id))
          .forEach((id) => saved.add(id));
      render();
    }
  });
  $("#featuredGrid").innerHTML = ["8d", "spc", "iatf", "pfmea"]
    .map((id, i) =>
      feature(
        items.find((x) => x.id === id),
        i,
      ),
    )
    .join("");
  $("#popularList").innerHTML = ["8d", "5why", "spc", "pfmea", "iatf"]
    .map((id, i) => {
      const x = items.find((x) => x.id === id);
      return (
        '<a class="popular-link" href="#resource=' +
        id +
        '"><i>' +
        String(i + 1).padStart(2, "0") +
        "</i><span><b>" +
        esc(x.title) +
        "</b><small>" +
        esc(x.kind) +
        " · " +
        esc(x.tags[0]) +
        "</small></span></a>"
      );
    })
    .join("");
  hydrate();
  syncTheme();
  render();
  route(true);
  onScroll();
})();
