const pages = {
  overview: "工作台",
  standards: "体系与条款",
  audits: "过程审核",
  closure: "问题闭环",
  toolbox: "质量工具",
  library: "资料库",
};
const navIcons = [
  "layout-dashboard",
  "book-open",
  "clipboard-list",
  "list-checks",
  "calculator",
  "library",
];
let page,
  filter = "all",
  tool = 0,
  category = "全部";
const empty = '<p class="empty">暂无匹配记录</p>';
const matches = (x, q) =>
  Object.values(x).join(" ").toLowerCase().includes(q.trim().toLowerCase());
const filters = {
  all: "全部",
  open: "未关闭",
  late: "已逾期",
  high: "高风险未关闭",
  ...stages,
};
function subset(k) {
  return data.cases.filter(
    (x) =>
      k === "all" ||
      k === x.stage ||
      (k === "open" && x.stage !== "closed") ||
      (k === "late" && overdue(x)) ||
      (k === "high" && x.stage !== "closed" && x.risk === "高"),
  );
}
function rows(list) {
  return (
    list
      .map((x) =>
        btn(
          "case:" + data.cases.indexOf(x),
          `<span><strong>${esc(x.title)}</strong><small>${esc([x.id, x.source, x.process].filter(Boolean).join(" · "))}</small></span><span class="tag ${x.stage}">${stages[x.stage]}</span><span class="${x.risk === "高" ? "danger" : ""}">${x.risk}风险</span><span>${esc(x.owner || "待分配")}</span><span class="${overdue(x) ? "danger" : ""}">${x.due ? (overdue(x) ? "已逾期 " : "截止 ") + esc(x.due) : "未定期限"}<small>更新 ${esc(x.updatedAt)}</small></span>${icon("chevron-right")}`,
          "row",
        ),
      )
      .join("") || empty
  );
}
const ranked = () =>
  subset("open").sort(
    (a, b) =>
      Number(!!overdue(b)) - Number(!!overdue(a)) ||
      "高中低".indexOf(a.risk) - "高中低".indexOf(b.risk) ||
      (a.due || "9999").localeCompare(b.due || "9999"),
  );
function overview() {
  const total = data.cases.length;
  return `<div class="metrics">${["open", "high", "late", "verify"].map((k, i) => btn("list:" + k, `${icon(["clipboard-list", "triangle-alert", "clock", "circle-check"][i])}<span>${filters[k]}</span><strong>${subset(k).length}</strong>`)).join("")}</div>
<div class="split"><section>${titleBar("优先处理", btn("list:open", "全部未关闭 " + icon("arrow-up-right")))}${ranked().length ? rows(ranked().slice(0, 5)) : '<p class="empty">暂无未关闭问题</p>' || ""}</section><section>${titleBar("闭环进度")}<div class="percent">${total ? Math.round((100 * subset("closed").length) / total) + "%" : "暂无记录"} <small>关闭率</small></div><div class="track">${Object.keys(
    stages,
  )
    .map(
      (k) =>
        `<i class="${k}" style="width:${(subset(k).length / (total || 1)) * 100}%"></i>`,
    )
    .join("")}</div>${Object.keys(stages)
    .map((k) =>
      btn(
        "list:" + k,
        `<i class="dot ${k}"></i>${stages[k]}<b>${subset(k).length}</b>`,
        "link",
      ),
    )
    .join("")}</section></div>
${dashboard()}
${titleBar("常用工具")}<div class="metrics shortcuts">${methods.map((m, i) => btn("tool:" + i, m + icon("arrow-up-right"))).join("")}</div>`;
}
function closure() {
  return `<div class="bar">${btn("backup", "备份与恢复")}${btn("filteredExcel",icon('download')+"导出筛选 Excel")}${btn("csv", "导出筛选 CSV")}<a download href="/api/resources/template-8d/download">下载 8D 模板</a></div><div class="bar tabs">${Object.keys(
    filters,
  )
    .map((k) =>
      btn(
        "filter:" + k,
        filters[k] + " " + subset(k).length,
        filter === k ? "selected" : "",
      ),
    )
    .join(
      "",
    )}</div><input id="local" type="search" placeholder="筛选编号、问题、来源或责任人" aria-label="筛选问题"><div id="list"></div>`;
}
function entries() {
  return [...topics, ...resources, ...data.notes].map((x, i) => ({
    ...x,
    act:
      i < topics.length + resources.length
        ? "read:" + i
        : "note:" + (i - topics.length - resources.length),
  }));
}
function catalog() {
  const std = page === "standards";
  return (
    (std ? official : "<p>原创模板与本机笔记 · 下载后请按组织程序调整</p>") +
    `<div class="bar tabs">${["全部", ...(std ? ["ISO 9001", "IATF 16949", "组织要求"] : ["模板", "方法", "笔记"])].map((k) => btn("category:" + k, k, k === category ? "selected" : "")).join("")}<input id="local" type="search" placeholder="筛选标题或内容" aria-label="筛选条目"></div><div id="list" class="cards"></div>`
  );
}
const fileLink = (x) =>
  x.kind === "模板" && x.file
    ? `<a download href="/api/resources/${{"8d-template.md":"template-8d","5why-template.md":"template-5why","process-audit-checklist.md":"template-audit","pfmea-control-plan-link.md":"template-pfmea","csr-matrix.csv":"csr"}[x.file]}/download">${icon("download")} 下载 ${x.file.split(".").pop().toUpperCase()}</a>`
    : "";
function visibleCases() {
  return subset(filter).filter((x) => matches(x, $("#local").value));
}
function updateList() {
  const q = $("#local").value;
  if (page === "closure") $("#list").innerHTML = rows(visibleCases());
  else
    $("#list").innerHTML =
      entries()
        .filter(
          (x) =>
            ["组织要求", "ISO 9001", "IATF 16949"].includes(x.kind) ===
              (page === "standards") &&
            (category === "全部" || category === x.kind) &&
            matches(x, q),
        )
        .map(
          (x) =>
            `<article><small>${x.kind}</small><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p><div class="bar">${btn(x.act, x.act.startsWith("read") ? "查看详情" : "编辑")}${fileLink(x)}</div></article>`,
        )
        .join("") || empty;
  icons();
}
function render() {
  page = Object.hasOwn(pages, location.hash.slice(1))
    ? location.hash.slice(1)
    : "overview";
  $("#crumb").textContent = "质量工程 / " + pages[page];
  document.title = pages[page] + " · Q-Workbench";
  $("nav").innerHTML = Object.entries(pages)
    .map(
      ([k, name], i) =>
        `<a href="#${k}" class="${k === page ? "selected" : ""}">${icon(navIcons[i])}${name}</a>`,
    )
    .join("");
  const action = {
    overview: ["case:-1", "新建问题"],
    audits: ["audit:-1", "新建审核"],
    closure: ["case:-1", "新建问题"],
    library: ["note:-1", "添加笔记"],
    standards: ["note:-1", "添加组织要求"],
  }[page];
  $("main").innerHTML =
    (blocked
      ? '<p class="danger">本机存储读取失败，当前仅显示示例，已暂停写入。</p>'
      : "") +
    `<div class="bar heading"><div><small>${page === "overview" ? new Date().toLocaleDateString("zh-CN", { dateStyle: "full" }) : "Q-WORKBENCH"}</small><h1>${page === "overview" ? "质量概览" : pages[page]}</h1></div>${action ? btn(action[0], icon("plus") + action[1], "primary") : ""}</div>` +
    {
      overview,
      audits,
      closure,
      library: catalog,
      standards: catalog,
      toolbox: toolbox,
    }[page]();
  if ($("#local")) {
    $("#local").oninput = updateList;
    updateList();
  }
  if (page === "toolbox") setupTool();
  icons();
}
const search = $("#query"),
  results = $("#results");
function find() {
  const q = search.value.trim();
  results.hidden = !q;
  if (!q) return;
  results.innerHTML =
    [
      ...data.cases.map((x, i) => ({ ...x, kind: "问题", act: "case:" + i })),
      ...data.audits.map((x, i) => ({ ...x, kind: "审核", act: "audit:" + i })),
      ...entries(),
      ...methods.map((title, i) => ({ title, kind: "工具", act: "tool:" + i })),
    ]
      .filter((x) => matches(x, q))
      .map((x) => btn(x.act, `<small>${x.kind}</small>${esc(x.title)}`))
      .join("") || empty;
}
search.oninput = search.onfocus = find;
document.onkeydown = (e) => {
  if (dialog.open) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    search.focus();
  }
  if (e.key === "Escape") results.hidden = true;
  if (
    e.key === "Enter" &&
    !e.isComposing &&
    e.target === search &&
    !results.hidden
  )
    results.querySelector("button")?.click();
};
function csv() {
  const fields = [
    "id",
    "title",
    "source",
    "process",
    "owner",
    "stage",
    "risk",
    "due",
    "containment",
    "cause",
    "action",
    "evidence",
    "updatedAt",
  ];
  const quote = (s) =>
    '"' +
    String(s ?? "")
      .replace(/^(?=\s*[=+@-])/, "'")
      .replaceAll('"', '""') +
    '"';
  download(
    "问题清单.csv",
    "\uFEFF编号,问题,来源,过程,责任人,阶段,风险,期限,临时遏制,根因,措施,证据,更新\r\n" +
      visibleCases()
        .map((x) =>
          fields
            .map((k) => quote(k === "stage" ? stages[x.stage] : x[k]))
            .join(","),
        )
        .join("\r\n"),
  );
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (e.target !== search) results.hidden = true;
  if (!el) return;
  if (results.contains(el)) search.value = "";
  const [act, v] = el.dataset.act.split(":"),
    i = Number(v);
  switch (act) {
    case 'panel':showPanel(i);break;
    case 'singleExcel':case 'filteredExcel':case 'boardExcel':workbook(act.replace('Excel',''),el);break;
    case "audit":
      auditForm(i);
      break;
    case "report":
      report(i);
      break;
    case "finding":
      finding(i, Number(el.dataset.act.split(":")[2]));
      break;
    case "close":
      dialog.close();
      break;
    case "case":
      issue(i);
      break;
    case "note":
      note(
        i,
        data.notes[i]?.kind || (page === "library" ? "笔记" : "组织要求"),
      );
      break;
    case "read": {
      const x = entries()[i];
      modal(x.title, `<p>${esc(x.body)}</p>${fileLink(x)}`);
      break;
    }
    case "list":
      filter = v;
      location.hash = "closure";
      break;
    case "filter":
    case "category": {
      const q = $("#local").value;
      if (act === "filter") filter = v;
      else category = v;
      render();
      $("#local").value = q;
      updateList();
      break;
    }
    case "tool":
      tool = i;
      if (page === "toolbox") render();
      else location.hash = "toolbox";
      break;
    case "risk":
      risk(i);
      break;
    case "backup":
      backup();
      break;
    case "import":
      $("#restore").click();
      break;
    case "export":
      download(
        "Q-Workbench-" + today() + ".json",
        JSON.stringify({ ...data, exportedAt: new Date() }, null, 2),
      );
      break;
    case "csv":
      csv();
      break;
    case "reset":
      if (
        confirm(
          "恢复四条演示问题并替换本机问题记录？审核表、笔记和风险表将保留，原整改关联将移除。",
        )
      ) {
        filter = "all";
        commit({ cases: demo });
      }
      break;
  }
});
window.onhashchange = () => {
  category = "全部";
  dialog.close();
  render();
  window.scrollTo(0, 0);
};
render();
