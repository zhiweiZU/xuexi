"use strict";

// No history endpoints. Only keep references to resources, resolved against the signed-in catalog.
window.createPersonalDesk = ({ root, reader, icon, esc, context }) => {
  const limit = 30;
  const tabs = {
    recent: "最近阅读",
    downloads: "下载记录",
    favorites: "我的收藏",
  };
  const $ = (sel) => root.querySelector(sel);
  const current = () => root.closest("dialog").open && !root.hidden && key;
  const empty = () => ({
    recent: [],
    downloads: [],
    seen: {},
    paused: false,
    role: "",
  });
  let key,
    data = empty(),
    savedAt = {},
    memoryOnly = false,
    active,
    timer,
    requestId = 0;
  let tab = "recent",
    rows = 5;

  function restore() {
    if (!key || memoryOnly) return;
    let raw;
    try {
      raw = localStorage.getItem(key);
    } catch {
      memoryOnly = true;
      return;
    }
    data = empty();
    if (!raw) return;
    try {
      const value = JSON.parse(raw);
      data.paused = value.paused === true;
      data.role = typeof value.role === "string" ? value.role : "";
      if (value.seen && typeof value.seen === "object") data.seen = value.seen;
      for (const name of ["recent", "downloads"]) {
        if (Array.isArray(value[name]))
          data[name] = value[name]
            .filter(
              (r) =>
                typeof r?.id === "string" &&
                Number.isFinite(new Date(r.at).getTime()),
            )
            .slice(0, limit);
      }
    } catch {
      /* Malformed local data has no effect on the signed-in catalog. */
    }
  }
  function persist() {
    if (!key || memoryOnly) return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      memoryOnly = true;
    }
  }
  function reset() {
    requestId++;
    clearTimeout(timer);
    active = key = null;
    savedAt = {};
    data = empty();
    memoryOnly = false;
    tab = "recent";
    rows = 5;
    root.replaceChildren();
    badge(0);
  }
  function start(userId, dates = {}) {
    if (!userId) return;
    key = "qw-desk-v1:" + userId;
    savedAt = dates;
    restore();
    badge();
  }
  function updated(x) {
    return (
      !!savedAt[x.id] &&
      x.updatedAt > savedAt[x.id] &&
      x.updatedAt > (data.seen[x.id] || "")
    );
  }
  function favorites() {
    const { items, saved } = context();
    return items
      .filter((x) => saved.has(x.id))
      .sort(
        (a, b) =>
          Number(updated(b)) - Number(updated(a)) ||
          String(b.updatedAt).localeCompare(String(a.updatedAt)),
      );
  }
  function badge(count = favorites().filter(updated).length) {
    const btn = document.querySelector("#accountButton");
    if (count) {
      btn.dataset.updates = count;
      btn.setAttribute("title", count + " 份收藏有更新，打开个人工作台查看");
    } else {
      delete btn.dataset.updates;
      btn.removeAttribute("title");
    }
  }
  function favorite(id) {
    if (!key) return;
    // This resource was just saved or removed. The next catalog fetch brings its server timestamp.
    delete savedAt[id];
    restore();
    delete data.seen[id];
    persist();
    badge();
  }
  function add(list, record) {
    data[list] = [
      record,
      ...data[list].filter((r) => r.id !== record.id),
    ].slice(0, limit);
    persist();
  }
  const fraction = () =>
    Math.min(
      1,
      Math.max(
        0,
        reader.scrollTop /
          Math.max(1, reader.scrollHeight - reader.clientHeight),
      ),
    );
  function flush() {
    clearTimeout(timer);
    if (!active || !key) return;
    restore();
    // Never recreate a cleared record or overwrite a later visit in another tab.
    const row = data.recent.find(
      (r) => r.id === active.id && r.at === active.at,
    );
    if (row && !data.paused && row.position !== active.position) {
      row.position = active.position;
      persist();
    }
  }
  reader.addEventListener(
    "scroll",
    () => {
      if (!active || !reader.open) return;
      active.position = fraction();
      clearTimeout(timer);
      timer = setTimeout(flush, 180);
    },
    { passive: true },
  );
  window.addEventListener("pagehide", flush);
  function finishReading() {
    flush();
    active = null;
  }
  function read(x, resume) {
    finishReading();
    if (!key) return;
    restore();
    const last = data.recent.find((r) => r.id === x.id);
    if (
      resume &&
      last?.updatedAt === x.updatedAt &&
      last?.position > 0 &&
      last.position < 1
    )
      reader.scrollTop =
        last.position * (reader.scrollHeight - reader.clientHeight);
    if (data.paused) return;
    if (context().saved.has(x.id) && updated(x)) {
      data.seen[x.id] = x.updatedAt;
      badge();
    }
    active = {
      id: x.id,
      at: Date.now(),
      updatedAt: x.updatedAt,
      position: fraction(),
    };
    add("recent", { ...active });
  }
  function readerClosed() {
    finishReading();
    if (current()) renderList();
  }
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[download][data-download]");
    if (!link || !key || event.defaultPrevented) return;
    const x = context().items.find((x) => x.id === link.dataset.download);
    restore();
    if (!x || !x.file || data.paused) return;
    add("downloads", { id: x.id, at: Date.now(), version: x.version });
    if (current() && !reader.open)
      setTimeout(() => {
        if (current()) renderList();
      }, 0);
  });
  window.addEventListener("storage", (e) => {
    if (!key || (e.key !== key && e.key !== null)) return;
    restore();
    if (
      data.paused ||
      !data.recent.some((r) => r.id === active?.id && r.at === active.at)
    )
      active = null;
    badge();
    if (current()) {
      renderSettings();
      if (!reader.open) renderList();
      renderRoute();
    }
  });

  const date = (value, time = false) => {
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return (
      (d.getFullYear() === new Date().getFullYear()
        ? ""
        : d.getFullYear() + "/") +
      (d.getMonth() + 1) +
      "/" +
      d.getDate() +
      (time ? " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) : "")
    );
  };
  function renderSettings() {
    $("#deskSettings summary").innerHTML =
      icon("clock") + (data.paused ? "记录已暂停" : "记录设置");
    $("#deskSettingsBody").innerHTML =
      `<div><strong>${data.paused ? "已暂停阅读与下载记录" : "阅读与下载仅记录在此浏览器"}</strong><p>每个账号的阅读和下载记录各保留最近 30 份资料。退出登录后仍保留，共用设备建议先清空。收藏和自评随账号保存。</p></div>
      <div><button type="button" id="deskPause">${data.paused ? "恢复记录" : "暂停记录"}</button>
      <button type="button" id="deskClear" ${data.recent.length || data.downloads.length ? "" : "disabled"}>清空记录</button></div>`;
    $("#deskStorage").hidden = !memoryOnly;
  }
  function entry({ item: x, record: r }) {
    const id = esc(x.id),
      title = esc(x.title),
      href = "#resource=" + encodeURIComponent(x.id);
    const recent = tab === "recent",
      fav = tab === "favorites";
    const same = recent && r.updatedAt === x.updatedAt;
    const pos = same
      ? Math.min(100, Math.round((Number(r.position) || 0) * 100))
      : 0;
    const resume = pos > 0 && pos < 100;
    const label = resume ? "继续阅读" : pos === 100 ? "重新阅读" : "查看资料";
    const info = fav
      ? [x.kind, x.version, date(x.updatedAt) + " 更新"]
      : recent
        ? [
            x.kind,
            date(r.at, true),
            !same
              ? "已有新版"
              : pos === 100
                ? "已到末尾"
                : pos
                  ? "进度 " + pos + "%"
                  : "",
          ]
        : [
            x.format,
            r.version,
            date(r.at, true),
            r.version !== x.version ? "已有新版" : "",
          ];
    const download = !fav && !recent && x.file;
    return `<div class="desk-row">
      <a href="${href}" class="desk-doc" ${resume ? "data-resume" : ""}>
        <span class="desk-symbol" data-kind="${esc(x.kind)}">${icon(fav ? "bookmark" : recent ? "book" : "download")}</span>
        <span><strong>${fav && updated(x) ? "<em>有更新</em>" : ""}${title}</strong><small>${info
          .filter(Boolean)
          .map((value) => "<span>" + esc(value) + "</span>")
          .join(" · ")}</small></span>
      </a>
      ${download ? `<a class="desk-action" data-download="${id}" download href="${esc(x.file)}">下载最新版</a>` : `<a class="desk-action" href="${href}" ${resume ? "data-resume" : ""}>${label}</a>`}
      ${fav ? "" : `<button type="button" data-remove="${id}" title="移除此条记录" aria-label="移除${title}的记录">${icon("x")}</button>`}
    </div>`;
  }
  function renderList() {
    const panel = $("#deskList");
    const scroller = root.parentElement,
      top = scroller.scrollTop;
    const focused = panel.contains(document.activeElement)
      ? document.activeElement
      : null;
    const anchor = root.querySelector(".desk-side");
    const sideTop = anchor.getBoundingClientRect().top;
    const byId = new Map(context().items.map((x) => [x.id, x]));
    const resolve = (list) =>
      list
        .map((record) => ({ item: byId.get(record.id), record }))
        .filter((x) => x.item);
    const lists = {
      recent: resolve(data.recent),
      downloads: resolve(data.downloads),
      favorites: favorites().map((item) => ({ item })),
    };
    const count = lists.favorites.filter((x) => updated(x.item)).length;
    const list = lists[tab];
    const note =
      tab === "downloads"
        ? "仅记录发起时间，保存结果以浏览器为准。"
        : tab === "favorites"
          ? count
            ? "有 " + count + " 份收藏已更新"
            : "收藏随账号同步，更新提醒仅在当前浏览器标为已读。"
          : data.paused
            ? "已暂停记录，恢复后才会新增阅读与下载记录。"
            : "";
    const blank =
      tab === "favorites"
        ? "收藏常用资料后，可以在这里查看更新。"
        : data.paused
          ? "记录已暂停，可在记录设置中恢复。"
          : tab === "recent"
            ? "打开一份资料，下次从这里接着读。"
            : "发起下载后，可在这里找到同一份资料的最新版。";
    panel.innerHTML = `<div class="desk-tabs" role="group" aria-label="我的资料">${Object.entries(
      tabs,
    )
      .map(
        ([id, name]) =>
          `<button type="button" aria-pressed="${id === tab}" data-desk-tab="${id}">${name}<span>${lists[id].length}</span>${id === "favorites" && count ? `<i aria-label="${count} 份有更新"></i>` : ""}</button>`,
      )
      .join("")}</div>
      ${note ? `<div class="desk-note">${note}${tab === "favorites" && count ? '<button type="button" id="deskSeen">全部标为已读</button>' : ""}</div>` : ""}
      ${list.length ? list.slice(0, rows).map(entry).join("") : `<div class="desk-empty">${icon(tab === "favorites" ? "bookmark" : tab === "recent" ? "book" : "download")}<strong>暂无${tab === "favorites" ? "收藏" : tabs[tab]}</strong><p>${blank}</p><a href="${tab === "downloads" ? "#templates" : "#library"}">${tab === "downloads" ? "浏览模板" : "浏览资料库"} ${icon("arrow-right")}</a></div>`}
      ${list.length > rows ? `<button type="button" id="deskMore">查看更多（还有 ${list.length - rows} 份）</button>` : ""}`;
    $("#deskClear").disabled = !(data.recent.length || data.downloads.length);
    $("#deskStorage").hidden = !memoryOnly;
    if (focused) {
      const target =
        focused.href &&
        [...panel.querySelectorAll("a")].find(
          (a) => a.href === focused.href && a.className === focused.className,
        );
      (target || panel.querySelector("[aria-pressed=true]")).focus({
        preventScroll: true,
      });
    }
    // On narrow screens the learning route sits below a list of variable height.
    const offset =
      !focused && sideTop < scroller.getBoundingClientRect().top + 80
        ? anchor.getBoundingClientRect().top - sideTop
        : 0;
    scroller.scrollTop = top + offset;
  }
  function renderRoute() {
    const {
      discovery: { skills, roles, tools },
      items,
      completed,
    } = context();
    const role = roles.find((r) => r.id === data.role);
    $("#deskRole").value = role?.id || "";
    const priorities = (role?.priority || [])
      .map((id) => tools.find((t) => t.id === id))
      .filter(Boolean);
    const order = [
      ...new Set([
        ...priorities.map((t) => t.skill),
        ...skills.map((s) => s.id),
      ]),
    ];
    const next = order.filter((id) => !completed.has(id)).slice(0, 3);
    $("#deskSteps").innerHTML = next.length
      ? next
          .map((id, i) => {
            const skill = skills.find((s) => s.id === id);
            const toolsForSkill = priorities.filter((t) => t.skill === id);
            const matches = items.filter((x) => x.profile.skills.includes(id));
            const forRole = role
              ? matches.filter((x) => x.profile.roles.includes(role.id))
              : matches;
            const recommended =
              toolsForSkill
                .map((t) => forRole.find((x) => x.profile.tools.includes(t.id)))
                .find(Boolean) ||
              forRole.find((x) => x.profile.primarySkill === id) ||
              forRole[0];
            return `<li><span>0${i + 1}</span><div><a class="desk-practice" href="#growth?skill=${esc(id)}">${esc(skill.label)} ${icon("chevron-right")}</a>
        ${recommended ? `<a class="desk-material" href="#resource=${encodeURIComponent(recommended.id)}">${icon("book")} ${esc(recommended.title)}</a>` : `<small>${esc(toolsForSkill[0]?.use || skill.goal)}</small>`}</div></li>`;
          })
          .join("")
      : `<li>${icon("check-circle")} 已掌握全部 ${skills.length} 项能力，可对照岗位矩阵复习。</li>`;
    $("#deskMatrix").href = "#matrix" + (role ? "?role=" + role.id : "");
    $("#deskDone").textContent = completed.size + " / " + skills.length;
    $("#deskProgress").max = skills.length;
    $("#deskProgress").value = completed.size;
  }
  function trend(reviews) {
    const entries = reviews.slice(0, 6).reverse();
    if (!entries.length)
      return "<p>还没有保存自评。完成首次自评后，这里会显示每次能独立完成的能力项数。</p>";
    const { skills } = context().discovery;
    return `<div class="desk-chart">${entries
      .map(({ levels, date: at }) => {
        const n = skills.filter((s) => levels[s.id] >= 3).length;
        return `<div title="${date(at, true)} · 可独立完成 ${n} 项"><b>${n}</b><svg viewBox="0 0 24 48" aria-hidden="true"><rect x="0" y="${47 - (46 * n) / skills.length}" width="24" height="${1 + (46 * n) / skills.length}" rx="3"/></svg><small>${date(at)}</small></div>`;
      })
      .join(
        "",
      )}</div><p>最近 ${entries.length} 次自评可独立完成的项数，由早到晚。</p>`;
  }
  async function open() {
    if (!key) return;
    const request = ++requestId;
    restore();
    const {
      discovery: { roles },
    } = context();
    root.innerHTML = `<header class="desk-title"><h2>个人工作台</h2></header>
      <details id="deskSettings"><summary></summary><div id="deskSettingsBody"></div></details>
      <p hidden id="deskStorage" role="status">本地存储不可用，新记录和设置仅在当前页面有效。清除旧记录请使用浏览器站点设置。</p>
      <div class="desk-layout">
        <section id="deskList" class="desk-box" aria-label="我的资料"></section>
        <div class="desk-side">
          <section class="desk-box desk-route"><div class="desk-heading"><h3>学习路线</h3>
          <select id="deskRole" aria-label="选择学习岗位"><option value="">通用路线</option>${roles.map((r) => `<option value="${esc(r.id)}">${esc(r.label)}</option>`).join("")}</select></div>
          <div class="desk-meter"><label for="deskProgress">已掌握</label><progress id="deskProgress"></progress><strong id="deskDone"></strong></div>
          <ol id="deskSteps"></ol><a id="deskMatrix">查看岗位能力矩阵 ${icon("arrow-right")}</a></section>
          <section class="desk-box desk-trend"><div class="desk-heading"><h3>${icon("chart")} 自评趋势</h3><a href="#center">我的成长 ${icon("arrow-right")}</a></div>
            <div id="deskTrend" aria-live="polite">正在读取自评…</div>
          </section>
        </div>
      </div>`;
    renderSettings();
    renderList();
    renderRoute();
    try {
      const result = await window.LibraryAccount.request("/api/assessments");
      if (request !== requestId || root.hidden) return;
      $("#deskTrend").innerHTML = trend(result.reviews);
    } catch {
      if (request === requestId && !root.hidden)
        $("#deskTrend").textContent = "暂时无法读取自评，请稍后重试。";
    }
  }
  root.addEventListener("change", (e) => {
    if (!key || e.target.id !== "deskRole") return;
    restore();
    data.role = e.target.value;
    persist();
    renderRoute();
    $("#deskStorage").hidden = !memoryOnly;
  });
  root.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button || !key) return;
    restore();
    const { deskTab, remove } = button.dataset;
    if (deskTab) {
      tab = deskTab;
      rows = 5;
    } else if (button.id === "deskMore") rows += 5;
    else if (button.id === "deskSeen") {
      for (const x of favorites())
        if (updated(x)) data.seen[x.id] = x.updatedAt;
      persist();
      badge();
    } else if (button.id === "deskPause") {
      data.paused = !data.paused;
      persist();
      renderSettings();
      $("#deskPause").focus({ preventScroll: true });
    } else if (button.id === "deskClear") {
      if (
        !confirm(
          "清空此账号在当前浏览器中的全部阅读进度与下载记录？收藏和自评会保留。此操作无法撤销。",
        )
      )
        return;
      restore();
      data.recent = [];
      data.downloads = [];
      persist();
      renderSettings();
      $("#deskSettings summary").focus({ preventScroll: true });
    } else if (remove && tab !== "favorites") {
      data[tab] = data[tab].filter((r) => r.id !== remove);
      persist();
    } else return;
    renderList();
  });
  return { start, reset, open, favorite, read, finishReading, readerClosed };
};
