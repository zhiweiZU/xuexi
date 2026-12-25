// The catalogue and the editor use the same stable keys. Only signed-in users receive the exercises.
export const roles = [
  { id: "qc", label: "质检员", code: "QC" },
  { id: "pqe", label: "过程质量", code: "PQE" },
  { id: "sqe", label: "供应商质量", code: "SQE" },
  { id: "cqe", label: "客户质量", code: "CQE" },
  { id: "system", label: "体系质量" },
  { id: "lead", label: "质量管理" },
];
export const tasks = [
  {
    id: "complaint",
    label: "回复客户投诉",
    tool: "8D",
    primary: "template-8d",
  },
  {
    id: "cause",
    label: "排查不良原因",
    tool: "5Why",
    primary: "template-5why",
  },
  {
    id: "audit",
    label: "准备现场审核",
    tool: "检查表",
    primary: "template-audit",
  },
  {
    id: "control",
    label: "更新控制计划",
    tool: "PFMEA",
    primary: "template-pfmea",
  },
];
export const skills = [
  {
    id: "inspection",
    label: "检验与标准",
    goal: "判定是否超差",
    question: "两个人测出不同的孔径，该如何判定？",
    practice:
      "核对图纸版本、公差、测量位置与量具状态。让两人对同一批零件复测，保留原始读数，找出差异来源。",
    outcome: "一份可复核的检验记录，写清判定依据、复测结果和仍需确认的疑点。",
  },
  {
    id: "analysis",
    label: "质量分析",
    goal: "定位异常规律",
    question: "超差集中在哪个班次、哪台设备？",
    practice:
      "按设备和班次整理检验数与超差数，比较超差比例。再按时间顺序查看孔径读数，找出变化的起点。",
    outcome:
      "一张分层对比表，标出优先排查的设备和时段，并说明还需要采集哪些数据。",
  },
  {
    id: "control",
    label: "过程控制",
    goal: "预防重复失效",
    question: "哪道加工工序需要加强控制？",
    practice:
      "沿工艺流程定位加工孔径的工序，对照失效风险、现有控制方法、检查频次和异常处理要求。",
    outcome:
      "一张风险与控制措施对照表，每项风险都能对应到现场检查和异常处置方法。",
  },
  {
    id: "solving",
    label: "问题解决",
    goal: "验证改善效果",
    question: "客户收到超差件，怎么查明原因并回复？",
    practice:
      "列出受影响批次与临时遏制措施，分开追查孔径为什么超差、为什么没有检出。为每个原因设计验证办法。",
    outcome:
      "一份有证据的 8D 报告，写清发生原因、流出原因、长期对策和验证结果。",
  },
  {
    id: "system",
    label: "体系与文件",
    goal: "核查执行证据",
    question: "措施改了，文件和现场同步了吗？",
    practice:
      "核对变更后的控制计划、作业指导书和检验记录，到现场确认使用的版本及执行情况。",
    outcome: "一张现场核查表，列出文件版本、现场证据、差异和需要跟进的事项。",
  },
  {
    id: "team",
    label: "跨部门推动",
    goal: "跟进整改关闭",
    question: "生产、工程和质量部门如何一起结案？",
    practice:
      "把每项对策分配给具体负责人，明确完成时间、验收证据和复查人。模拟一次到期复查，说明未完成项如何升级。",
    outcome: "一份整改跟踪清单，每项措施都有责任人、期限、验证结果和关闭依据。",
  },
];
export const discovery = { roles, tasks, skills };

// Map the original documents without rewriting any member files or published records.
function profile(roles, tasks, skills, aliases) {
  const words = (s) => s.split(" ").filter(Boolean);
  return {
    roles: words(roles),
    tasks: words(tasks),
    skills: words(skills),
    aliases: words(aliases),
  };
}
const base = {
  "8d": profile(
    "cqe sqe pqe lead",
    "complaint",
    "solving team",
    "客诉 客怨 客户投诉 客诉回复 8D报告 供应商异常 整改 问题闭环",
  ),
  "5why": profile(
    "qc pqe sqe cqe",
    "cause complaint",
    "analysis solving",
    "漏检 五问 不良原因 5why分析 5问 根本原因 异常分析",
  ),
  audit: profile(
    "qc pqe sqe system",
    "audit",
    "system",
    "供应商审核 内审 审厂 现场审核",
  ),
  pfmea: profile(
    "pqe sqe",
    "control",
    "control",
    "过程风险 失效分析 FMEA 控制计划 工序 CP",
  ),
  msa: profile(
    "qc pqe",
    "cause",
    "inspection",
    "量具不准 读数不一致 尺寸超差 卡尺 测量系统分析 来料检验 量具分析 GRR",
  ),
  spc: profile(
    "qc pqe lead",
    "cause control",
    "analysis control",
    "波动 过程异常 超差 不良率 趋势 过程能力分析 Cpk",
  ),
  iatf: profile(
    "system sqe cqe",
    "audit",
    "system",
    "汽车 供应商审核 来料 体系 特殊特性",
  ),
  iso: profile("system lead", "audit", "system", "内审 体系 文件控制 质量管理"),
  csr: profile(
    "cqe system",
    "complaint",
    "system team",
    "客户要求 变更 文件控制 客户清单",
  ),
  process: profile(
    "pqe system lead",
    "",
    "team",
    "流程 责任人 跨部门 改进 跟踪 接口",
  ),
};
const defaults = { ...base };
for (const id of ["8d", "5why", "audit", "pfmea"]) {
  const x = base[id];
  defaults["template-" + id] = { ...x, aliases: [...x.aliases, id + "模板"] };
}
export function profileFor(id) {
  return Object.hasOwn(defaults, id) ? defaults[id] : profile("", "", "", "");
}
export function sanitizeProfile(data) {
  const result = {};
  for (const [key, choices] of Object.entries(discovery)) {
    const allowed = new Set(choices.map((x) => x.id));
    result[key] = [
      ...new Set(Array.isArray(data[key]) ? data[key] : []),
    ].filter((id) => allowed.has(id));
  }
  const words = Array.isArray(data.aliases)
    ? data.aliases
    : String(data.aliases ?? "").split(/[,，、]/);
  result.aliases = [
    ...new Set(
      words
        .filter((x) => typeof x === "string")
        .map((x) => x.trim().slice(0, 32))
        .filter(Boolean),
    ),
  ].slice(0, 16);
  return result;
}
