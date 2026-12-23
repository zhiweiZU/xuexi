const key = "q-workbench-v3",
  legacy = "q-workbench-demo-cases-v2";
const stages = {
  root: "根因分析",
  action: "措施执行",
  verify: "有效性验证",
  closed: "已关闭",
};
const demo = [
  [
    "壳体尺寸超差 · 客户退货",
    "机加工 · Ø24.00 ±0.10 mm",
    "客户投诉",
    "高",
    "root",
    "质量工程",
  ],
  [
    "焊点外观一致性波动",
    "焊装 · 过程能力趋势异常",
    "过程监控",
    "中",
    "action",
    "制造质量",
  ],
  [
    "供应商来料批次混料",
    "供应链 · 追溯与隔离",
    "来料异常",
    "中",
    "verify",
    "供应商质量",
  ],
  [
    "终检漏检风险 · 标签错贴",
    "总装 · 防错验证待完成",
    "内部审核",
    "低",
    "verify",
    "过程质量",
  ],
].map(([title, process, source, risk, stage, owner], i) => ({
  id: "Q-D00" + (i + 1),
  title,
  process,
  source,
  risk,
  stage,
  owner,
  updatedAt: `12/${22 - i} 09:00`,
}));
const $ = (s) => document.querySelector(s),
  esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const icon = (name) => `<i data-lucide="${name}"></i>`;
const btn = (act, label, cls = "") =>
  `<button type="button" class="${cls}" data-act="${esc(act)}">${label}</button>`;
const titleBar = (title, extra = "") =>
  `<div class="bar"><h2>${esc(title)}</h2>${extra}</div>`;
const field = (label, name, value = "", type = "text", props = "") =>
  `<label>${label}${type === "area" ? `<textarea name="${name}" ${props}>${esc(value)}</textarea>` : `<input type="${type}" name="${name}" value="${esc(value)}" ${props}>`}</label>`;
const select = (label, name, map, value) =>
  `<label>${label}<select name="${name}">${Object.entries(map)
    .map(
      ([k, v]) =>
        `<option value="${k}" ${k === value ? "selected" : ""}>${v}</option>`,
    )
    .join("")}</select></label>`;
let timer;
function notify(msg) {
  const s = $("#status");
  s.textContent = msg;
  s.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (s.hidden = true), 3200);
}
const dialog = $("dialog");
function modal(title, html, save, del) {
  dialog.innerHTML =
    titleBar(
      title,
      '<button data-act="close" aria-label="关闭">' + icon("x") + "</button>",
    ) +
    (save
      ? `<form>${html}<div class="bar">${del ? btn("delete", icon("trash-2") + "删除", "danger") : ""}<button class="primary">保存</button></div></form>`
      : html);
  if (save)
    dialog.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      save(
        Object.fromEntries(
          [...new FormData(e.target)].map(([k, v]) => [k, v.trim()]),
        ),
      );
    };
  if (del)
    $('[data-act="delete"]').onclick = () => {
      if (confirm("确定删除这条记录？")) del();
    };
  icons();
  dialog.showModal();
  dialog.scrollTop = 0;
}
function download(name, text) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([text], { type: "application/octet-stream" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function valid(d) {
  if (
    !d ||
    !["cases", "notes", "risks", "audits"].every(
      (k) =>
        Array.isArray(d[k]) &&
        d[k].every(
          (x) =>
            x &&
            typeof x.title === "string" &&
            x.title.trim() &&
            Object.values(x).every((v) => typeof v === "string"),
        ),
    )
  )
    return false;
  return (
    validAudits(d) &&
    d.cases.every(
      (x) =>
        x.id &&
        Object.hasOwn(stages, x.stage) &&
        ["高", "中", "低"].includes(x.risk) &&
        (!x.due || /^\d{4}-\d\d-\d\d$/.test(x.due)),
    ) &&
    new Set(d.cases.map((x) => x.id)).size === d.cases.length &&
    d.notes.every(
      (x) =>
        ["组织要求", "笔记"].includes(x.kind) &&
        x.body &&
        !Object.hasOwn(x, "file"),
    ) &&
    d.risks.every((x) =>
      ["s", "o", "d"].every(
        (k) => Number.isInteger(+x[k]) && +x[k] > 0 && +x[k] <= 10,
      ),
    )
  );
}
let data = { cases: demo, notes: [], risks: [], audits: [] },
  snapshot,
  blocked = false;
try {
  snapshot = localStorage.getItem(key);
  const old = localStorage.getItem(legacy);
  const saved =
    snapshot !== null
      ? JSON.parse(snapshot)
      : { ...data, cases: old === null ? demo : JSON.parse(old) };
  if (!Object.hasOwn(saved, "audits")) saved.audits = [];
  if (!valid(saved)) throw Error();
  data = saved;
} catch {
  blocked = true;
}
function commit(changes) {
  const next = { ...data, ...changes };
  if (!valid(next)) return alert("请核对必填内容和数据格式。");
  try {
    if (blocked || snapshot !== localStorage.getItem(key))
      return alert("本机数据不可读或已在其他窗口改变，请刷新后重试。");
    const raw = JSON.stringify(next);
    localStorage.setItem(key, raw);
    snapshot = raw;
    data = next;
  } catch {
    return alert("保存失败，请检查浏览器存储权限或剩余空间。");
  }
  dialog.close();
  render();
  notify("已保存到本机");
  return true;
}
function editList(k, i, obj) {
  const rows = [...data[k]];
  if (!obj) rows.splice(i, 1);
  else if (i < 0) rows.unshift(obj);
  else rows[i] = obj;
  return commit({ [k]: rows });
}
function backup() {
  modal(
    "备份与恢复",
    `<p>本机记录：${data.audits.length} 份审核、${data.cases.length} 条问题、${data.notes.length} 条笔记与要求、${data.risks.length} 条风险。清除浏览器数据会丢失记录。</p><div class="bar">${btn("export", "导出 JSON", "primary")}${btn("import", "导入 JSON")}${btn("reset", "恢复演示问题", "danger")}</div>`,
  );
}
$("#restore").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    if (f.size > 12000000) throw Error();
    let d = JSON.parse(await f.text());
    const old = !("notes" in d) && !("risks" in d) && Array.isArray(d.cases);
    const hasAudits = Object.hasOwn(d, "audits");
    if (old && hasAudits) throw Error();
    if (old) d = { ...data, cases: d.cases };
    if (!hasAudits) d.audits = data.audits;
    if (!valid(d)) throw Error();
    if (
      confirm(
        `将替换本机${old ? "问题记录" : "问题、笔记、要求和风险表"}，导入 ${d.cases.length} 条问题。${hasAudits ? "审核表将替换为 " + d.audits.length + " 份。" : "保留现有审核表，原整改关联可能丢失。"}确认继续？`,
      )
    ) {
      filter = "all";
      commit({
        cases: d.cases,
        notes: d.notes,
        risks: d.risks,
        audits: d.audits,
      });
    }
  } catch {
    alert("无法导入，请选择有效的工作台 JSON 备份（最多 12 MB）。");
  }
};
const today = () => new Date().toLocaleDateString("sv-SE");
const overdue = (x) => x.stage !== "closed" && x.due && x.due < today();
function issue(i, initial = {}) {
  const x = data.cases[i] || initial;
  modal(
    x.id || "新建问题",
    (x.auditId
      ? `<div class="check"><b>审核 ${esc(x.auditId)}</b><p>${esc(x.auditCheck)}</p>${esc(x.auditEvidence)}</div>`
      : "") +
      field("问题描述", "title", x.title, "text", 'required maxlength="160"') +
      analysisFields() + `<div class="grid" data-panel="0">` +
      field("来源", "source", x.source || "过程异常") +
      field("过程 / 产品", "process", x.process) +
      field("责任人 / 职能", "owner", x.owner) +
      field("截止日期", "due", x.due, "date") +
      select("风险", "risk", { 高: "高", 中: "中", 低: "低" }, x.risk || "中") +
      select("当前阶段", "stage", stages, x.stage) +
      "</div>" +
      reportFields(x),
    (v) => {
      if (v.stage === "closed" && !v.evidence) {
        showPanel(1);
        dialog.querySelector('[name=evidence]').focus();
        return alert("请先填写关闭验证证据。");
      }
      const id = x.id || "Q-" + Date.now();
      filter = "all";
      if (
        editList("cases", i, {
          ...x,
          ...v,
          id,
          updatedAt: new Date().toLocaleString("sv-SE").slice(0, 16),
        })
      )
        location.hash = "closure";
    },
    x.id ? () => editList("cases", i) : null,
  );
  const form=dialog.querySelector('form');
  form.dataset.id=x.id||'';
  form.dataset.audit=x.auditId||'';
  form.dataset.proof=x.auditEvidence||'';
  form.addEventListener('invalid',e=>{const panel=e.target.closest('[data-panel]');if(panel)showPanel(Number(panel.dataset.panel))},true);
  showPanel(0);
}
function note(i, kind) {
  const x = data.notes[i] || {};
  modal(
    (i < 0 ? "新增" : "编辑") + kind,
    field("标题", "title", x.title, "text", "required") +
      field("内容 / 依据 / 版本", "body", x.body, "area", 'required rows="9"'),
    (v) => editList("notes", i, { ...v, kind }),
    i < 0 ? null : () => editList("notes", i),
  );
}
