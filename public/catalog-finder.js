"use strict";
// The same tool assignments drive search and related links for visitors and members.
const catalogFinder = (() => {
  const terms = {
    aql: [
      "来料抽检",
      "来料检验",
      "进料检验",
      "进货检验",
      "抽检",
      "IQC",
      "来料不合格",
      "来料异常",
      "来料不良",
    ],
    scar: [
      "来料不合格",
      "来料异常",
      "来料不良",
      "供应商不良",
      "供应商异常",
      "供应商纠正措施",
    ],
    ppap: ["零件批准", "生产件批准程序", "PPAP提交", "PPAP资料"],
    "8d": [
      "客户抱怨",
      "客诉报告",
      "回复客诉",
      "客诉处理",
      "投诉处理",
      "8D回复",
    ],
    "5why": ["五个为什么", "5个为什么", "根因分析"],
    contain: ["围堵", "紧急遏制", "批次隔离"],
    gauge: ["量具点检", "量具检查"],
    fishbone: ["因果图", "石川图"],
    pareto: ["帕累托", "排列图"],
    audit: ["审核准备", "审核检查表"],
    follow: ["整改闭环", "整改跟进", "关闭验证"],
  };
  function phrase(input) {
    const value = input
      .normalize("NFKC")
      .trim()
      .toLowerCase()
      .replace(/[?。!]+$/, "")
      .trim()
      .replace(
        /^(?:请问|帮我|我想要|我想找|我需要|我要找|我想|我要|想找|想要|要(?=给|向))(?=.)/,
        "",
      )
      .replace(/^(?:怎么|如何)(?:回复|处理|写|做|填|使用|提交)(?=.)/, "")
      .replace(
        /^(?:(?:给|向)客户(?:回|回复|提交)|回复客户|客户要求(?:提供|提交)?|给客户发)\s*(?=[a-z0-9])/i,
        "",
      )
      .replace(
        /(?:怎么回复|如何回复|怎么处理|如何处理|怎么办|怎么填|怎么写|怎么做|怎么分析|怎么用|如何使用|是什么|怎么判定)$/,
        "",
      )
      .trim();
    return value || input;
  }
  function words(value) {
    // A code and document type may occur far apart in a title (PPAP…清单).
    return value
      .replace(
        /([a-z0-9])(?:的)?(清单|表格|模板|检查表|申请表|跟踪表)$/i,
        "$1 $2",
      )
      .replace(/表格$/, "模板")
      .split(/\s+/)
      .filter(Boolean);
  }
  const workflow = {
    "8d": ["5why", "fishbone", "contain", "follow"],
    "5why": ["fishbone", "8d", "proof", "follow"],
    fishbone: ["5why", "stratify", "8d"],
    "5w2h": ["contain", "8d", "5why"],
    contain: ["5w2h", "8d", "scar", "follow"],
    aql: ["check", "contain", "scar"],
    scar: ["aql", "contain", "8d", "follow"],
    audit: ["process", "standards", "follow"],
    pfmea: ["plan", "proof", "apqp", "ppap"],
    apqp: ["pfmea", "plan", "ppap"],
    ppap: ["apqp", "plan", "msa", "spc"],
    spc: ["msa", "histogram", "stratify", "plan"],
    msa: ["gauge", "drawing", "spc"],
    gauge: ["msa", "drawing", "check"],
    follow: ["8d", "pdca", "raci"],
  };
  function companions(current, items) {
    const selected = new Set([current]);
    const tools = current.profile.tools;
    const others = items.filter((x) => x !== current);
    // Pair a guide with its template first. Then choose one item per next task.
    const complement = others.find(
      (x) =>
        (x.kind === "模板") !== (current.kind === "模板") &&
        x.profile.tools.some((id) => tools.includes(id)),
    );
    if (complement) selected.add(complement);
    for (const id of tools.flatMap((key) => workflow[key] || [])) {
      if ([...selected].some((x) => x.profile.tools.includes(id))) continue;
      const candidates = others.filter((x) => x.profile.tools.includes(id));
      const next = candidates.find((x) => x.kind !== "模板") || candidates[0];
      if (next) selected.add(next);
    }
    for (const item of others) {
      if (
        item.profile.tools.some((id) => tools.includes(id)) ||
        item.profile.tasks.some((id) => current.profile.tasks.includes(id))
      )
        selected.add(item);
    }
    if (selected.size === 1 && current.profile.primarySkill) {
      for (const item of others) {
        if (
          item.profile.primarySkill === current.profile.primarySkill &&
          item.profile.roles.some((id) => current.profile.roles.includes(id))
        )
          selected.add(item);
        if (selected.size >= 4) break;
      }
    }
    selected.delete(current);
    return [...selected].slice(0, 5);
  }
  return {
    phrase,
    words,
    companions,
    aliases: (profile) => profile.tools.flatMap((id) => terms[id] || []),
  };
})();
