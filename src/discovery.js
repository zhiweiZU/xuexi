import { roles, tools } from "./matrix.js";
export { roles, tools };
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
    tool: "控制计划",
    primary: "template-pfmea",
  },
];
export const skills = [
  {
    id: "inspection",
    label: "检验与测量",
    goal: "判定是否超差",
    question: "两个人测出不同的孔径，该如何判定？",
    practice:
      "核对图纸版本、公差、测量位置与量具状态。让两人对同一批零件复测，保留原始读数，找出差异来源。",
    outcome: "一份可复核的检验记录，写清判定依据、复测结果和仍需确认的疑点。",
  },
  {
    id: "analysis",
    label: "数据统计与分析",
    goal: "定位异常规律",
    question: "哪台设备的孔径超差率更高？",
    practice:
      "同一班次，A 机检查 200 件、超差 6 件，B 机检查 50 件、超差 4 件。分别计算超差率，再决定先查哪台设备。",
    outcome:
      "一张分层对比表。A 机超差率为 3%，B 机为 8%。按超差率优先核查 B 机，再比对其他班次和批次。",
  },
  {
    id: "control",
    label: "风险与过程控制",
    goal: "预防重复失效",
    question: "哪道加工工序需要加强控制？",
    practice:
      "沿工艺流程定位加工孔径的工序，对照失效风险、现有控制方法、检查频次和异常处理要求。",
    outcome:
      "一张风险与控制措施对照表，每项风险都能对应到现场检查和异常处置方法。",
  },
  {
    id: "solving",
    label: "问题解决与改善",
    goal: "验证改善效果",
    question: "客户收到超差件，怎么查明原因并回复？",
    practice:
      "列出受影响批次与临时遏制措施，分开追查孔径为什么超差、为什么没有检出。为每个原因设计验证办法。",
    outcome:
      "一份有证据的 8D 报告，写清发生原因、流出原因、长期对策和验证结果。",
  },
  {
    id: "system",
    label: "体系与审核",
    goal: "核查执行证据",
    question: "措施改了，文件和现场同步了吗？",
    practice:
      "核对变更后的控制计划、作业指导书和检验记录，到现场确认使用的版本及执行情况。",
    outcome: "一张现场核查表，列出文件版本、现场证据、差异和需要跟进的事项。",
  },
  {
    id: "team",
    label: "协同与管理",
    goal: "跟进整改关闭",
    question: "生产、工程和质量部门如何一起结案？",
    practice:
      "把每项对策分配给具体负责人，明确完成时间、验收证据和复查人。模拟一次到期复查，说明未完成项如何升级。",
    outcome:
      "一份整改跟踪清单。例如，工艺工程师周三前完成刀补调整，质量工程师周五复核三批孔径记录，未达到约定目标时提交主管评审。",
  },
];
export const discovery = { roles, tasks, skills, tools };

// Keep the combined skills field for old readers. Its first entry is primary.
function profile(roles, tasks, primarySkill, tools, aliases) {
  const words = (s) => s.split(" ").filter(Boolean);
  return {
    roles: words(roles),
    tasks: words(tasks),
    primarySkill,
    skills: words(primarySkill),
    tools: words(tools),
    aliases: words(aliases),
  };
}
const defaults = {
  "8d": profile(
    "cqe pqe sqe",
    "complaint",
    "solving",
    "8d",
    "客诉 客怨 客户投诉 客诉回复 8D报告 供应商异常 整改 问题闭环",
  ),
  "5why": profile(
    "pqe sqe cqe",
    "cause",
    "solving",
    "5why",
    "漏检 五问 不良原因 5why分析 5问 根本原因 异常分析",
  ),
  audit: profile(
    "system sqe pqe",
    "audit",
    "system",
    "audit",
    "供应商审核 内审 审厂 现场审核",
  ),
  pfmea: profile(
    "pqe sqe",
    "control",
    "control",
    "pfmea",
    "过程风险 失效分析 FMEA 工序",
  ),
  msa: profile(
    "pqe sqe qc",
    "",
    "inspection",
    "msa",
    "量具不准 读数不一致 尺寸超差 量具分析 GRR",
  ),
  spc: profile(
    "pqe sqe",
    "",
    "control",
    "spc",
    "波动 过程异常 超差 趋势 过程能力分析 Cpk",
  ),
  iatf: profile("system sqe", "", "system", "standards", "汽车 体系 特殊特性"),
  iso: profile(
    "system lead",
    "",
    "system",
    "standards",
    "内审 体系 文件控制 质量管理",
  ),
  csr: profile(
    "cqe system",
    "",
    "system",
    "csr",
    "客户要求 变更 文件控制 客户清单",
  ),
  process: profile(
    "system lead",
    "",
    "system",
    "process",
    "流程 体系策划 接口",
  ),
};
for (const id of ["8d", "5why", "audit", "pfmea"]) {
  const x = defaults[id];
  defaults["template-" + id] = { ...x, aliases: [...x.aliases, id + "模板"] };
}
defaults["template-pfmea"].tools = ["pfmea", "plan"];

// 2.3 persisted every checkbox even for a title-only edit. Compare as sets,
// because the editor saved values in display order. Never rewrite the DB on read.
const previous = {
  "8d": ["cqe sqe pqe lead", "complaint", "solving team"],
  "5why": ["qc pqe sqe cqe", "cause complaint", "analysis solving"],
  audit: ["qc pqe sqe system", "audit", "system"],
  pfmea: ["pqe sqe", "control", "control"],
  msa: ["qc pqe", "cause", "inspection"],
  spc: ["qc pqe lead", "cause control", "analysis control"],
  iatf: ["system sqe cqe", "audit", "system"],
  iso: ["system lead", "audit", "system"],
  csr: ["cqe system", "complaint", "system team"],
  process: ["pqe system lead", "", "team"],
};
export function profileFor(id, saved) {
  const known = Object.hasOwn(defaults, id);
  if (!saved) return known ? defaults[id] : profile("", "", "", "", "");
  const result = sanitizeProfile(saved);
  if (!known || Object.hasOwn(saved, "primarySkill")) return result;
  const original = previous[id.replace(/^template-/, "")];
  const fallback = defaults[id];
  for (const [i, key] of ["roles", "tasks", "skills"].entries()) {
    const prior = original[i].split(" ").filter(Boolean);
    if (
      prior.length === result[key].length &&
      prior.every((v) => result[key].includes(v))
    ) {
      result[key] = fallback[key];
    }
  }
  result.primarySkill = result.skills[0] || "";
  if (!Object.hasOwn(saved, "tools")) result.tools = fallback.tools;
  return result;
}
export function sanitizeProfile(data) {
  const result = {};
  for (const [key, choices] of Object.entries(discovery)) {
    const allowed = new Set(choices.map((x) => x.id));
    result[key] = [
      ...new Set(Array.isArray(data[key]) ? data[key] : []),
    ].filter((id) => allowed.has(id));
  }
  result.primarySkill = skills.some((s) => s.id === data.primarySkill)
    ? data.primarySkill
    : result.skills[0] || "";
  if (result.primarySkill)
    result.skills = [...new Set([result.primarySkill, ...result.skills])];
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
