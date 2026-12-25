const checks = [
  "现场文件与受控版本是否一致？",
  "操作人员能否说明异常识别、隔离和升级路径？",
  "设备、量具、程序与防错装置状态是否可验证？",
  "过程参数、检验结果与产品批次能否对应？",
  "换型、停机、返工及临时变更是否受控？",
  "反应计划是否有演练或实际执行记录？",
];
const verdicts = { todo: "待核查", pass: "符合", fail: "不符合", na: "不适用" };
function validAudits(d) {
  const ids = new Set(d.audits.map((a) => a.id));
  return (
    ids.size === d.audits.length &&
    d.audits.every(
      (a) =>
        a.id &&
        /^\d{4}-\d{2}-\d{2}$/.test(a.date) &&
        checks.every(
          (_, j) =>
            Object.hasOwn(verdicts, a["v" + j]) &&
            (a["v" + j] !== "fail" || a["e" + j]?.trim()),
        ),
    )
  );
}
function linked(a, j) {
  return data.cases.find((x) => x.auditId === a.id && x.item === String(j));
}
function auditForm(i) {
  const a = data.audits[i] || {};
  modal(
    i < 0 ? "新建过程审核" : "编辑过程审核",
    field("过程 / 区域", "title", a.title, "text", 'required maxlength="80"') +
      '<div class="grid">' +
      field("审核日期", "date", a.date || today(), "date", "required") +
      field("审核员", "auditor", a.auditor) +
      field("产品族 / 班次", "shift", a.shift) +
      field("审核准则 / 版本", "basis", a.basis) +
      "</div>" +
      checks
        .map(
          (q, j) =>
            `<div class="check">${select(`${j + 1}. ${q}`, "v" + j, verdicts, a["v" + j])}${field("客观证据 / 样本编号", "e" + j, a["e" + j], "area", 'rows="2"')}</div>`,
        )
        .join(""),
    (v) => {
      for (const j of checks.keys()) {
        if (v["v" + j] === "fail" && !v["e" + j]) {
          alert(`请补充第 ${j + 1} 项不符合证据。`);
          return dialog.querySelector(`[name=e${j}]`).focus();
        }
        if (
          a.id &&
          linked(a, j) &&
          (v["v" + j] !== a["v" + j] || v["e" + j] !== a["e" + j])
        )
          return alert(
            `第 ${j + 1} 项已转为问题，请在关联问题中填写整改和验证结果。`,
          );
      }
      if (editList("audits", i, { ...v, id: a.id || "A-" + Date.now() }))
        location.hash = "audits";
    },
    a.id
      ? () => {
          if (data.cases.some((x) => x.auditId === a.id))
            return alert("该审核仍有关联问题，需保留原始记录。");
          editList("audits", i);
        }
      : null,
  );
}
function finding(i, j) {
  const a = data.audits[i];
  if (linked(a, j) || a["v" + j] !== "fail") return;
  issue(-1, {
    auditId: a.id,
    item: String(j),
    source: "过程审核",
    process: a.title,
    title: a["e" + j].slice(0, 160),
    auditEvidence: a["e" + j],
    auditCheck: checks[j],
  });
}
function auditSummary(a) {
  const failed = checks.filter((_, j) => a["v" + j] === "fail").length;
  const done = checks.filter((_, j) => a["v" + j] !== "todo").length;
  const closed = checks.filter(
    (_, j) => linked(a, j)?.stage === "closed",
  ).length;
  return `已核查 ${done}/${checks.length} · 不符合 ${failed} · 已关闭 ${closed}`;
}
function audits() {
  return (
    `<div class="bar"><a href="/api/resources/template-audit/download" download>${icon("download")} 下载空白清单</a></div>` +
    (data.audits
      .map(
        (a, i) => `<section class="audit">
 ${titleBar(a.title, btn("audit:" + i, "编辑") + btn("report:" + i, icon("download") + "导出报告"))}
 <small>${esc([a.date, a.auditor, a.shift, a.basis, a.id].filter(Boolean).join(" · "))}</small><p>${auditSummary(a)}</p>
 ${checks
   .map((q, j) => {
     const x = linked(a, j),
       status = a["v" + j];
     return `<div class="finding"><span class="tag ${{ todo: "action", pass: "closed", fail: "root", na: "verify" }[status]}">${verdicts[status]}</span><div>${j + 1}. ${q}<small>${esc(a["e" + j])}</small></div>${status === "fail" ? (x ? btn("case:" + data.cases.indexOf(x), `${stages[x.stage]} ${icon("chevron-right")}`) : btn("finding:" + i + ":" + j, "转为问题", "primary")) : ""}</div>`;
   })
   .join("")}</section>`,
      )
      .join("") ||
      `<section class="empty"><h2>暂无过程审核</h2><p>可分次记录六项现场核查结果，保留客观证据和整改进度。</p>${btn("audit:-1", "开始首次审核")}</section>`)
  );
}
function report(i) {
  const a = data.audits[i];
  const lines = [
    "过程审核报告 · " + a.id,
    "过程 / 区域：" + a.title,
    "日期：" + a.date,
    "审核员：" + (a.auditor || "未填写"),
    "产品族 / 班次：" + (a.shift || "未填写"),
    "审核准则：" + (a.basis || "未填写"),
    auditSummary(a),
    "导出日期：" + today(),
  ];
  checks.forEach((q, j) => {
    const x = linked(a, j);
    lines.push(
      "",
      `${j + 1}. ${q}`,
      `结果：${verdicts[a["v" + j]] || verdicts.todo}`,
      `证据：${a["e" + j] || "未填写"}`,
    );
    if (x)
      lines.push(
        `问题：${x.id} · ${x.title} · ${stages[x.stage]}`,
        `责任：${x.owner || "待分配"} · 期限：${x.due || "未定"} · 风险：${x.risk}`,
        `临时遏制：${x.containment || "待补充"}`,
        `根因与验证依据：${x.cause || "待补充"}`,
        `措施：${x.action || "待补充"}`,
        `验证：${x.evidence || "待补充"}`,
      );
    else if (a["v" + j] === "fail") lines.push("尚未转为问题");
  });
  download("过程审核-" + a.date + ".txt", "\uFEFF" + lines.join("\r\n"));
}
