"use strict";
window.createGrowthCenter = function ({ root, esc, icon, context, onLevels }) {
  const labels = ["待评", "待学习", "需指导", "能独立", "能指导"];
  const short = {
    inspection: "检验测量",
    analysis: "数据分析",
    control: "过程控制",
    solving: "问题解决",
    system: "体系审核",
    team: "协同管理",
  };
  // Prefer the tools used in each practice case, within the published catalog.
  const caseTools = {
    inspection: ["msa", "gauge", "drawing"],
    analysis: ["stratify", "histogram"],
    control: ["pfmea", "plan"],
    solving: ["8d", "5why"],
    system: ["audit", "standards"],
    team: ["raci", "follow"],
  };
  const api = "/api/assessments";
  const confirmation = document.querySelector("#reviewConfirm");
  const $ = (s) => root.querySelector(s);
  const count = (levels) => Object.values(levels).filter((v) => v >= 3).length;
  const format = (t) =>
    new Date(t).toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  let pending,
    data,
    draft,
    steps,
    items,
    session = 0,
    busy = false,
    historyMode = false;
  const same = (a, b) => steps.every((s) => a[s.id] === b[s.id]);
  const req = (path = api, opts) => window.LibraryAccount.request(path, opts);
  const msg = (text) => {
    if ($("#centerNote")) $("#centerNote").textContent = text;
  };
  function radar() {
    const point = (i, r) =>
      [
        210 + Math.sin((i * Math.PI) / 3) * r,
        146 - Math.cos((i * Math.PI) / 3) * r,
      ].map(Math.round);
    const shape = (f) =>
      steps.map((s, i) => point(i, (108 * f(s)) / 4).join(",")).join(" ");
    const latest = data.reviews[0];
    const previous =
      latest && same(latest.levels, draft) ? data.reviews[1] : latest;
    const names = steps
      .map((s) => s.label + " " + labels[draft[s.id] || 0])
      .join("，");
    const any = steps.some((s) => draft[s.id]);
    const filled = steps.every((s) => draft[s.id]);
    const axes = steps
      .map(({ id }, i) => {
        const [x, y] = point(i, 108),
          [tx, ty] = point(i, 132);
        const anchor = i % 3 === 0 ? "middle" : i < 3 ? "start" : "end";
        return `<path d="M210 146L${x} ${y}"/><text stroke="none" x="${tx}" y="${ty + 5}" text-anchor="${anchor}">${esc(short[id])}</text>`;
      })
      .join("");
    const marks = steps
      .map(({ id }, i) => {
        if (!draft[id]) return "";
        const [x, y] = point(i, 27 * draft[id]);
        return `<path d="M210 146L${x} ${y}" stroke="currentColor" opacity=".44" stroke-width="2"/><circle cx="${x}" cy="${y}" r="5.5" fill="currentColor" stroke="var(--surface)" stroke-width="2"/>`;
      })
      .join("");
    return `<svg class="growth-radar" viewBox="0 0 420 298" role="img" aria-label="${esc(names)}"><g stroke="var(--radar-grid)" fill="none">${[4, 3, 2, 1].map((n) => `<polygon fill="var(--accent)" fill-opacity=".035" points="${shape(() => n)}"/>`).join("")}${axes}</g>
    ${previous ? `<polygon points="${shape((s) => previous.levels[s.id])}" fill="none" stroke="var(--compare)" stroke-width="2.4" stroke-dasharray="6 4"/>` : ""}
    ${filled ? `<polygon points="${shape((s) => draft[s.id])}" stroke="currentColor" stroke-linejoin="round" stroke-width="3" fill="currentColor" fill-opacity=".2"/>` : ""}
    ${marks}${any ? "" : '<circle cx="210" cy="146" r="5" fill="currentColor"/>'}</svg>
    <div class="chart-key">${any ? "<span>本次自评</span>" : "选择等级，逐项点亮雷达图"}${previous ? `<span class="chart-previous" title="${format(previous.date)}">上次自评</span>` : ""}</div>`;
  }
  function suggestions() {
    const rated = steps
      .filter((s) => draft[s.id])
      .sort((a, b) => draft[a.id] - draft[b.id]);
    const weak = rated.filter((s) => draft[s.id] < 3);
    const list = weak.length
      ? weak
      : rated.length === steps.length
        ? rated
        : [];
    if (!list.length)
      return `<div class="practice-intro">${icon("clipboard")}<span>不确定自己的水平？先做一次现场案例练习。</span><a href="#growth">开始练习 ${icon("arrow-right")}</a></div>`;
    return `<h3>${weak.length ? "优先练习" : "巩固练习"}</h3><div class="practice-grid">${list
      .slice(0, 2)
      .map((s) => {
        const docs = items.filter((x) => x.profile.primarySkill === s.id);
        const related = caseTools[s.id].flatMap((tool) =>
          docs.filter((x) => x.profile.tools.includes(tool)),
        );
        const ranked = [...new Set([...related, ...docs])];
        const guide = ranked.find((x) => x.kind !== "模板");
        const links = [...new Set([guide, ...ranked].filter(Boolean))].slice(
          0,
          2,
        );
        return `<article><div><b>${esc(s.label)}</b><small>${labels[draft[s.id]]}</small><a href="#growth?skill=${s.id}">练习 ${icon("arrow-right")}</a></div><p>${esc(s.question)}</p>${links.map((x) => `<a class="practice-doc" href="#resource=${esc(x.id)}">${icon(x.kind === "模板" ? "file" : "book")}${esc(x.title)}</a>`).join("")}</article>`;
      })
      .join("")}</div>`;
  }
  function refresh() {
    const n = steps.filter((s) => draft[s.id]).length;
    $("#chart").innerHTML = radar();
    $("#masteryTotal").textContent = count(draft);
    $("#ratingTotal").textContent = `已评 ${n} / ${steps.length}`;
    $("#saveReview").disabled = busy || n !== steps.length;
    $("#suggestions").innerHTML = suggestions();
    msg(
      n < steps.length
        ? `还有 ${steps.length - n} 项待评`
        : same(draft, data.levels)
          ? "每次保存会新增一份记录"
          : "尚未保存，刷新后会丢失",
    );
  }
  function assessment() {
    return `<div class="assessment-wrap"><aside class="radar-box"><div class="radar-title"><h3>能力雷达图</h3><span>独立完成 <strong id="masteryTotal"></strong> / ${steps.length}</span></div><div id="chart"></div></aside>
      <div class="rating-box"><div class="rating-title"><h3>六项能力自评</h3><span id="ratingTotal"></span></div>
      <fieldset class="rating-fields"><legend class="sr-only">选择每项能力的当前水平</legend>${steps
        .map(
          ({ id, label }) =>
            `<div class="rating-row" role="group" aria-label="${esc(label)}"><strong>${esc(label)}</strong><div>${labels
              .slice(1)
              .map(
                (word, i) =>
                  `<label><input type="radio" name="${id}" value="${i + 1}" aria-label="${esc(label)} ${word}" ${draft[id] === i + 1 ? "checked" : ""}><span>${word}</span></label>`,
              )
              .join("")}</div></div>`,
        )
        .join("")}</fieldset>
        <div class="rating-end"><span id="centerNote" role="status"></span><button type="button" class="primary-btn" id="saveReview">保存本次自评</button></div>
      </div></div><div id="suggestions"></div>`;
  }
  function historyRows(reviews) {
    return reviews
      .map(
        (
          x,
        ) => `<details class="review-row"><summary><span>${format(x.date)}</span><b>独立完成 ${count(x.levels)} / ${steps.length}</b>${icon("chevron-right")}</summary>
      <div class="review-values">${steps.map((s) => `<div>${esc(s.label)} <strong>${labels[x.levels[s.id]]}</strong></div>`).join("")}</div><button type="button" data-delete-review="${x.id}" class="review-danger">删除这条记录</button></details>`,
      )
      .join("");
  }
  function historyView() {
    const has = !!(data.total || Object.keys(data.levels).length);
    return `<div class="history-actions"><button type="button" id="exportReviews" ${has ? "" : "disabled"}>${icon("download")} 导出 CSV</button><button type="button" class="review-danger" id="clearReviews" ${has ? "" : "disabled"}>清空自查数据</button></div>
      <p id="centerNote" role="status">${window.LibraryAccount.preview ? "本地演示，刷新后清空。" : "记录随账号保存在服务器。"}导出包含当前等级、标记时间和全部历史自评。</p>
      <div id="reviewRows">${data.total ? historyRows(data.reviews) : '<p class="empty-reviews">还没有保存过完整自评。案例练习的标记只更新当前等级。</p>'}</div>
      <button type="button" id="moreReviews" ${data.next ? "" : "hidden"}>查看更多记录</button>`;
  }
  function render() {
    root.innerHTML = `<header class="growth-title"><div><h2>${historyMode ? "自评记录" : "我的能力画像"}</h2>
      <p>${historyMode ? "按保存时间排列，展开一条记录查看六项等级。" : (window.LibraryAccount.preview ? "刷新后清空。" : "随账号保存。") + "能独立即算掌握。"}</p></div>
      <button type="button" id="viewHistory">${historyMode ? icon("chevron-left") + " 返回自评" : icon("clock") + " 自评记录 · " + data.total}</button></header>
      ${historyMode ? historyView() : assessment()}`;
    if (!historyMode) refresh();
  }
  function accept(result) {
    data = result;
    draft = { ...result.levels };
    onLevels(data.levels);
  }
  async function open() {
    if (data) {
      if (busy) return;
      render();
      return;
    }
    const token = ++session;
    ({ steps, items } = context());
    root.innerHTML = '<p role="status">正在读取自评记录…</p>';
    try {
      const result = await req();
      if (session !== token) return;
      accept(result);
      if (pending && same(pending.base, data.levels)) draft = pending.values;
      pending = null;
      render();
    } catch (e) {
      if (session === token)
        root.innerHTML = `<p role="alert">${esc(e.message)} <button type="button" id="retryReviews">重试</button></p>`;
    }
  }
  function close() {
    const local =
      !busy && data && !same(draft, data.levels)
        ? { base: data.levels, values: draft }
        : null;
    reset();
    pending = local;
  }
  function reset() {
    pending = null;
    session++;
    busy = false;
    historyMode = false;
    data = draft = steps = items = null;
    if (confirmation.open) confirmation.close("cancel");
    root.replaceChildren();
  }
  function mark(id, done) {
    if (!data) {
      if (!root.hidden && root.closest("dialog").open) open();
      return;
    }
    if (done) {
      data.levels[id] = draft[id] = 3;
      data.dates[id] = new Date().toISOString();
    } else {
      delete data.levels[id];
      delete data.dates[id];
      delete draft[id];
    }
    if (!root.hidden && !busy) render();
  }
  function confirmRemoval(all) {
    confirmation.querySelector("h2").textContent = all
      ? "清空全部自查数据？"
      : "删除这条自评记录？";
    confirmation.querySelector("p").textContent = all
      ? "当前等级、案例掌握标记和全部历史自评将被永久删除。收藏和账号会保留。"
      : "只删除这条历史记录。当前等级和其他自评会保留。删除后无法恢复。";
    confirmation.returnValue = "cancel";
    confirmation.showModal();
    return new Promise((resolve) =>
      confirmation.addEventListener(
        "close",
        () => resolve(confirmation.returnValue === "delete"),
        { once: true },
      ),
    );
  }
  async function download(token) {
    let page = await req();
    if (token !== session) return;
    const rows = [["类型", "时间（UTC）", "能力", "等级", "自评"]];
    function append(type, levels, date) {
      for (const s of steps)
        rows.push([
          type,
          date(s.id) || "",
          s.label,
          levels[s.id] || "",
          labels[levels[s.id] || 0],
        ]);
    }
    append("当前", page.levels, (id) => page.dates[id]);
    for (;;) {
      for (const item of page.reviews)
        append("历史自评 " + item.id, item.levels, () => item.date);
      if (!page.next) break;
      page = await req(api + "?before=" + page.next);
      if (token !== session) return;
    }
    const csv = rows
      .map((row) =>
        row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download =
      "我的能力自评-" + new Date().toISOString().slice(0, 10) + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    msg("已生成 CSV，包含当前等级和所有已保存的自评。");
  }
  root.addEventListener("change", (e) => {
    if (!e.target.matches("input[type=radio]")) return;
    draft[e.target.name] = Number(e.target.value);
    refresh();
  });
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || busy) return;
    const token = session;
    if (b.id === "retryReviews") return open();
    if (b.id === "viewHistory") {
      historyMode = !historyMode;
      render();
      $("#viewHistory").focus({ preventScroll: true });
      return;
    }
    const remove = b.dataset.deleteReview;
    const clear = b.id === "clearReviews";
    if (
      (remove || clear) &&
      (!(await confirmRemoval(clear)) || session !== token)
    )
      return;
    busy = true;
    b.disabled = true;
    $("#viewHistory").disabled = true;
    if ($(".rating-fields")) $(".rating-fields").disabled = true;
    try {
      if (b.id === "saveReview") {
        const result = await req(api, {
          method: "POST",
          body: JSON.stringify({ levels: draft }),
        });
        if (token !== session) return;
        accept(result);
        refresh();
        $("#viewHistory").innerHTML =
          icon("clock") + " 自评记录 · " + data.total;
        msg("已保存本次自评");
      } else if (b.id === "exportReviews") await download(token);
      else if (b.id === "moreReviews") {
        const page = await req(api + "?before=" + data.next);
        if (token !== session) return;
        data.reviews.push(...page.reviews);
        data.next = page.next;
        $("#reviewRows").insertAdjacentHTML(
          "beforeend",
          historyRows(page.reviews),
        );
        b.hidden = !data.next;
      } else if (clear) {
        const result = await req(api, {
          method: "DELETE",
          body: JSON.stringify({ clearAll: true }),
        });
        if (token !== session) return;
        accept(result);
        render();
        msg("已清空自查数据");
      } else if (remove) {
        await req(api + "/" + remove, { method: "DELETE" });
        if (token !== session) return;
        data.reviews = data.reviews.filter((x) => String(x.id) !== remove);
        data.total--;
        b.closest("details").remove();
        if (!data.total) render();
        msg("已删除这条记录，当前等级保留。");
      }
    } catch (error) {
      if (token === session) msg(error.message);
    } finally {
      if (token === session) {
        busy = false;
        b.disabled = false;
        $("#viewHistory").disabled = false;
        if ($(".rating-fields")) $(".rating-fields").disabled = false;
      }
    }
  });
  return { open, mark, reset, close };
};
