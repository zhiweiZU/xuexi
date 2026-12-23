function risk(i) {
  const x = data.risks[i] || {};
  modal(
    "PFMEA 风险记录",
    field("工序与失效模式", "title", x.title, "text", "required") +
      field("影响、原因与现行控制", "cause", x.cause, "area") +
      `<div class="grid">${["严重度 S", "发生度 O", "探测度 D"].map((label, j) => field(label, "sod"[j], x["sod"[j]], "number", 'min="1" max="10" required')).join("")}</div>` +
      field("措施、责任人与验证", "plan", x.plan, "area"),
    (v) => editList("risks", i, v),
    i < 0 ? null : () => editList("risks", i),
  );
}
function toolbox() {
  const tabs = `<div class="bar tabs">${methods.map((m, i) => btn("tool:" + i, m, i === tool ? "selected" : "")).join("")}</div>`;
  if (tool === 2)
    return (
      tabs +
      titleBar("失效模式与影响", btn("risk:-1", "新增风险", "primary")) +
      "<p>传统 RPN = S × O × D，仅用于初筛，不能代替行动优先级或顾客判定。</p>" +
      (data.risks
        .map((x, i) =>
          btn(
            "risk:" + i,
            `<span>${esc(x.title)}<small>${esc(x.plan)}</small></span><b>RPN ${x.s * x.o * x.d}</b>`,
            "link",
          ),
        )
        .join("") || empty)
    );
  const number = (label, name, value) =>
    field(label, name, value, "number", 'step="any" required');
  const inputs =
    tool === 0
      ? `<div class="grid">${number("规格下限 LSL", "lo", 9.9) + number("规格上限 USL", "hi", 10.1) + number("样本均值", "mean", 10.01) + number("组内标准差 σ", "sigma", 0.025)}</div>`
      : (tool === 3 ? number("参考值", "ref", 10) : "") +
        field(
          tool === 1
            ? "按时间顺序输入单值，逗号或空格分隔"
            : "同一条件下重复测量值，逗号或空格分隔",
          "series",
          "10.01, 10.02, 9.98, 9.99, 10.02, 10.01, 10.00, 10.03, 10.15",
          "area",
          "required",
        );
  return (
    tabs +
    `<div class="grid analysis"><section><h2>${methods[tool]}</h2><form id="calc">${inputs}<button class="primary">计算</button></form><p>${["使用组内标准差，按 3σ 计算。请先确认测量系统、稳定性和分布假设。", "相邻移动极差均值 / 1.128 估计 σ；仅标记超出 3σ 界限的点，示例数据不用于放行。", "", "偏倚 = 均值 − 参考值。重复性用样本标准差表示，不等同于完整量具 R&R。"][tool]}</p></section><section><h2>分析结果</h2><output></output></section></div>`
  );
}
const avg = (a) => a.reduce((s, n) => s + n, 0) / a.length;
function calculate(v) {
  if (tool === 0) {
    const { hi, lo, mean, sigma } = v;
    if (!(hi > lo && sigma > 0))
      throw Error("上限须大于下限，标准差须大于零。");
    const Cpu = (hi - mean) / (3 * sigma),
      Cpl = (mean - lo) / (3 * sigma);
    return [{ Cp: (hi - lo) / (6 * sigma), Cpk: Math.min(Cpu, Cpl), Cpu, Cpl }];
  }
  const a = v.series
    .trim()
    .split(/[\s,，;；]+/)
    .map((x) => (x ? Number(x) : NaN));
  if (a.length < 2 || a.length > 5000 || !a.every(Number.isFinite))
    throw Error("请输入 2 至 5000 个有效测量值。");
  const m = avg(a);
  if (tool === 3)
    return [
      {
        均值: m,
        偏倚: m - v.ref,
        重复性: Math.sqrt(
          a.reduce((s, n) => s + (n - m) ** 2, 0) / (a.length - 1),
        ),
      },
    ];
  const r = avg(a.slice(1).map((n, i) => Math.abs(n - a[i])));
  if (!r) throw Error("移动极差为零，无法估计控制界限。");
  const u = m + (3 * r) / 1.128,
    l = 2 * m - u,
    lo = Math.min(l, ...a),
    span = Math.max(u, ...a) - lo,
    y = (n) => 175 - (150 * (n - lo)) / span,
    x = (i) => 12 + (i * 476) / (a.length - 1),
    bad = a.flatMap((n, i) => (n > u || n < l ? [i] : []));
  return [
    { UCL: u, CL: m, LCL: l, "MR 均值": r },
    `<svg class="chart" viewBox="0 0 500 200" role="img" aria-label="单值控制图">${[u, m, l].map((n) => `<path d="M0 ${y(n)}h500" stroke="${n === m ? "#168465" : "#bf4550"}" stroke-dasharray="5 4"/>`).join("")}<polyline fill="none" stroke="#2257c0" stroke-width="2" points="${a.map((n, i) => `${x(i)},${y(n)}`).join(" ")}"/>${bad.map((i) => `<circle fill="#c32c45" cx="${x(i)}" cy="${y(a[i])}" r="4"/>`).join("")}</svg><p>越界点序号：${bad.map((i) => i + 1).join("、") || "无"}</p>`,
  ];
}
function setupTool() {
  if (tool === 2) return;
  const form = $("#calc"),
    out = $("output");
  form.oninput = () => (out.textContent = "数据已修改，请重新计算");
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      const [values, chart = ""] = calculate(
        Object.fromEntries(
          [...new FormData(form)].map(([k, v]) => [
            k,
            k === "series" ? v : Number(v),
          ]),
        ),
      );
      if (!Object.values(values).every(Number.isFinite))
        throw Error("数值超出范围");
      out.innerHTML =
        `<div class="grid">${Object.entries(values)
          .map(
            ([k, v]) =>
              `<div>${k}<strong>${tool === 0 ? v.toFixed(2) : +v.toPrecision(7)}</strong></div>`,
          )
          .join("")}</div>` + chart;
    } catch (err) {
      out.textContent = err.message;
    }
  };
  form.requestSubmit();
}
