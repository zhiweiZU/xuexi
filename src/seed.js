export const seeds = [
  {
    id: "8d",
    title: "8D 问题解决",
    kind: "方法卡",
    code: "8D",
    english: "PROBLEM SOLVING",
    tone: "green",
    icon: "layers",
    tags: ["问题闭环", "根因分析"],
    text: "从团队、问题边界和临时遏制开始，验证根因、永久对策与防止再发。",
    steps: [
      [
        "D1 · 组建跨职能团队",
        "明确负责人、成员职责和所需资源。按问题影响范围吸纳现场、工艺、质量等相关职能。",
      ],
      [
        "D2 · 用事实描述问题",
        "记录要求值与实际值、产品、工序、批次和影响数量，区分发生与未发生的边界。",
      ],
      [
        "D3 · 实施临时遏制",
        "识别库存、在制与已交付范围；明确隔离、筛选或临时控制，并验证遏制效果。",
      ],
      [
        "D4 · 验证发生与流出根因",
        "分别分析为什么发生、为什么未被检出。为每条原因链保留数据、试验或现场证据。",
      ],
      [
        "D5–D6 · 选择措施并验证",
        "措施逐项对应已验证根因，明确责任和期限。实施后按预先设定的指标、样本及周期验证有效性。",
      ],
      [
        "D7–D8 · 固化改善并关闭",
        "按适用性更新 PFMEA、控制计划、作业文件与培训，开展横向排查，确认遗留风险后完成关闭。",
      ],
    ],
    tip: "不要把临时遏制当作永久纠正措施。关闭依据应包含有效性证据，而不只是“已培训”或“已完成”。",
    format: "Markdown",
    fileId: "seed-8d-template",
  },
  {
    id: "spc",
    title: "SPC 与过程能力",
    kind: "质量工具",
    code: "SPC",
    english: "PROCESS CONTROL",
    tone: "blue",
    icon: "chart",
    tags: ["数据分析", "过程能力"],
    text: "先确认测量系统与过程稳定性，再使用控制图和 Cp/Cpk 判断能力。",
    steps: [
      [
        "明确特性与数据采集方式",
        "定义被测特性、单位、规格界限和采集频次。合理分组，保留时间顺序与现场条件。",
      ],
      [
        "确认测量系统适用性",
        "测量误差会影响过程判断，应先检查量具、测量方法与适用的测量系统分析结果。",
      ],
      [
        "检查过程稳定性",
        "按数据类型和分组方式选择适用控制图。结合判异规则识别特殊原因，不将规格界限当作控制界限。",
      ],
      [
        "解释过程能力",
        "过程稳定并满足方法假设后，再按适用要求计算和解释能力指标。明确标准差估计方式，区分组内与总体变差。",
      ],
      [
        "建立反应计划",
        "为失控或能力不足规定响应、遏制、调查、恢复生产与再确认要求，避免仅报告一个指数。",
      ],
    ],
    tip: "Cp/Cpk 不能单独证明产品合格，也不能替代过程稳定性判断。接受准则应来自适用的客户和组织要求。",
  },
  {
    id: "iatf",
    title: "IATF 16949 现场重点",
    kind: "体系条款",
    code: "IATF",
    english: "AUTOMOTIVE QUALITY",
    tone: "orange",
    icon: "shield",
    tags: ["IATF 16949", "汽车质量"],
    text: "聚焦汽车行业过程方法、特殊特性、产品安全、供应商质量和客户特殊要求。",
    steps: [
      [
        "从过程及接口开始",
        "梳理产品实现与支持过程，明确输入、输出、责任、资源和绩效指标，关注跨部门接口。",
      ],
      [
        "连接核心工具与现场控制",
        "核对适用的策划、风险分析、控制计划、测量与统计方法是否在现场得到一致执行。",
      ],
      [
        "跟踪特殊特性和产品安全",
        "识别适用要求，核实其在图样、过程文件、标识、培训与记录中的传递和落实。",
      ],
      [
        "关注供应商与客户要求",
        "识别适用的客户特殊要求，传递到组织和供应链相关过程，并保留评审及落实证据。",
      ],
      [
        "用绩效驱动改进",
        "结合客户反馈、过程表现、审核和问题闭环判断改进重点。标准、认可解释和客户要求以官方现行文件为准。",
      ],
    ],
    tip: "本页是自编学习索引，不是条款原文或符合性结论。现场判断应核对组织适用的受控依据。",
  },
  {
    id: "pfmea",
    title: "PFMEA 风险评估",
    kind: "质量工具",
    code: "PFMEA",
    english: "RISK & PREVENTION",
    tone: "violet",
    icon: "shield",
    tags: ["风险思维", "核心工具"],
    text: "从功能、失效模式、原因和控制措施出发，识别高风险环节并连接控制计划。",
    steps: [
      [
        "明确分析范围与结构",
        "界定过程边界、工序、工作要素和相关接口，收集流程图及历史质量信息。",
      ],
      [
        "定义过程功能和要求",
        "把过程功能与产品、过程要求联系起来，使失效判断有明确依据。",
      ],
      [
        "建立失效链",
        "分别识别失效影响、失效模式和失效原因，保持各层级之间的因果关系。",
      ],
      [
        "评估现有预防与探测控制",
        "核查措施是否已实际实施，并依据组织采用的方法和适用评分准则评估风险。",
      ],
      [
        "落实优化并连接控制计划",
        "明确责任、期限与验证方式，将适用的控制要求连接到控制计划和作业文件，定期跟踪措施效果。",
      ],
    ],
    tip: "风险评价应使用组织采用的 FMEA 方法及适用准则。传统 RPN 不能与其他方法的行动优先级直接互换。",
    format: "Markdown",
    fileId: "seed-pfmea-control-plan-link",
  },
  {
    id: "5why",
    title: "5Why 根因分析",
    kind: "方法卡",
    code: "5Why",
    english: "ROOT CAUSE ANALYSIS",
    tone: "orange",
    icon: "layers",
    tags: ["根因分析", "问题闭环"],
    text: "沿发生与流出两条路径追问，每一步都保留事实和验证依据，避免把猜测当根因。",
    steps: [
      [
        "先定义可观察的问题",
        "把异常现象与推测原因分开，补齐时间、地点、产品、过程和影响范围。",
      ],
      [
        "沿具体因果关系追问",
        "每一步回答都应解释上一步为什么发生，避免“人员意识不足”等笼统判断。",
      ],
      [
        "分别分析发生与流出",
        "发生原因解释缺陷如何产生；流出原因解释现有控制为什么未能检出、隔离或阻断。",
      ],
      [
        "验证原因链",
        "用记录、试验、复现或对比支持因果关系。无法证实的原因仍作为待验证假设。",
      ],
      [
        "连接措施与有效性验证",
        "为已验证根因制定措施，明确验证指标、样本、周期和责任人，必要时更新风险分析及控制文件。",
      ],
    ],
    tip: "5Why 不要求固定问五次。复杂或多因素问题应按需要分支分析，不能为了凑次数跳过验证。",
    format: "Markdown",
    fileId: "seed-5why-template",
  },
  {
    id: "audit",
    title: "过程审核准备",
    kind: "现场审核",
    code: "AUDIT",
    english: "PROCESS AUDIT",
    tone: "slate",
    icon: "clipboard",
    tags: ["审核", "现场实践"],
    text: "用人、机、料、法、环、测的现场证据检查过程是否按受控要求运行。",
    steps: [
      [
        "确定审核范围与依据",
        "明确过程、产品、班次和接口，准备适用的程序、控制计划、客户要求及其他受控依据。",
      ],
      [
        "制定有代表性的抽样",
        "覆盖不同班次、设备、人员和异常情况，记录样本来源与范围。",
      ],
      [
        "获取客观证据",
        "结合观察、访谈和记录核查，将发现关联到具体要求，区分事实与判断。",
      ],
      [
        "记录并推动问题闭环",
        "清楚描述不符合的要求、事实和证据，分配责任与期限，并按组织要求推进纠正措施。",
      ],
      [
        "复核整改有效性",
        "不仅检查措施完成，还需确认措施对根因有效，并记录遗留风险和后续跟踪安排。",
      ],
    ],
    tip: "抽样审核存在覆盖范围限制。记录审核条件和样本边界，有助于理解结论的适用范围。",
    format: "Markdown",
    fileId: "seed-process-audit-checklist",
  },
  {
    id: "msa",
    title: "MSA 测量系统",
    kind: "质量工具",
    code: "MSA",
    english: "MEASUREMENT SYSTEM",
    tone: "blue",
    icon: "ruler",
    tags: ["测量", "核心工具"],
    text: "检查偏倚、重复性和再现性，确认测量结果足以支持过程决策。",
    steps: [
      [
        "定义测量任务与用途",
        "明确特性、公差、量具、操作方法、环境与使用者，确认分辨力和校准状态。",
      ],
      [
        "选择适用的研究设计",
        "结合测量任务决定偏倚、线性、稳定性或重复性与再现性等研究，准备覆盖过程变差的样件。",
      ],
      [
        "规范实施测量",
        "按研究设计安排人员、样件、重复次数和测量顺序，避免操作者因知道历史结果而调整读数。",
      ],
      [
        "分析变差和系统偏差",
        "按适用方法评估测量系统，并将结果与用途、客户要求及组织接受准则比较。",
      ],
      [
        "改进并重新确认",
        "对量具、方法、夹具、培训或环境采取措施，必要时重新研究并保留记录。",
      ],
    ],
    tip: "单一参考件的偏倚与重复性研究不能代表完整的 Gage R&R，也不能单独说明全量程的线性与稳定性。",
  },
  {
    id: "iso",
    title: "ISO 9001 学习主题",
    kind: "体系条款",
    code: "ISO",
    english: "QUALITY MANAGEMENT",
    tone: "green",
    icon: "book",
    tags: ["ISO 9001", "体系实践"],
    text: "围绕组织环境、领导作用、策划、支持、运行、绩效评价和改进建立学习索引。",
    steps: [
      [
        "理解组织环境",
        "识别与质量管理体系相关的内外部因素、相关方要求和适用边界。",
      ],
      [
        "关注领导作用",
        "理解顾客关注、质量方针、职责权限与管理层对体系有效性的责任。",
      ],
      [
        "连接策划与支持",
        "将风险、机遇、目标与所需资源、能力、意识、沟通及文件化信息联系起来。",
      ],
      [
        "走进运行过程",
        "跟踪要求确定、设计开发（适用时）、外部供方、生产交付和不合格输出控制。",
      ],
      [
        "用评价推动改进",
        "结合监测测量、内部审核和管理评审识别改进机会，跟踪不符合与纠正措施。",
      ],
    ],
    tip: "此提纲帮助建立知识结构，不包含或替代标准正文。版本与适用要求请核对组织受控文件及官方来源。",
  },
  {
    id: "csr",
    title: "客户特殊要求 CSR",
    kind: "模板",
    code: "CSR",
    english: "CUSTOMER REQUIREMENTS",
    tone: "violet",
    icon: "file",
    tags: ["文件模板", "客户要求"],
    text: "登记客户来源、版本、适用过程、责任人和客观证据，便于评审和变更传递。",
    steps: [
      [
        "登记要求来源与版本",
        "记录客户、文件名称、发布来源及版本，避免使用来源不明或已失效的要求。",
      ],
      [
        "判断适用性",
        "结合产品、过程、供货关系与合同识别适用内容，记录判断依据。",
      ],
      [
        "连接组织过程",
        "将要求传递至程序、作业文件、检验、审核和培训等相关过程。",
      ],
      [
        "明确责任及证据",
        "为每项要求指定责任职能，记录文件或客观证据位置，方便复核。",
      ],
      [
        "保持变更闭环",
        "定期核查更新，评审变化影响，跟踪执行和遗留待办。下载后请删除 CSV 中的示例行。",
      ],
    ],
    tip: "模板提供通用登记字段。应根据客户原始文件和组织实际过程补充内容。",
    format: "CSV",
    fileId: "seed-csr-matrix",
  },
  {
    id: "process",
    title: "过程方法与风险思维",
    kind: "方法卡",
    code: "PDCA",
    english: "PROCESS APPROACH",
    tone: "green",
    icon: "network",
    tags: ["体系实践", "风险思维"],
    text: "把输入、输出、接口、资源和指标画清楚，再将风险连接到监测和异常升级。",
    steps: [
      [
        "识别输入与输出",
        "明确过程的顾客、供方、输入和预期结果，说明要求及交付方式。",
      ],
      ["梳理过程接口", "记录跨职能或跨工序的交接点，明确信息与物料如何传递。"],
      [
        "明确资源与职责",
        "识别所需人员、能力、设备、方法和责任权限，避免接口无人负责。",
      ],
      [
        "识别风险与控制",
        "结合过程目标识别潜在失效和机会，安排预防、探测和应对措施。",
      ],
      [
        "建立监测与改善",
        "为关键结果设置可用指标和异常升级规则，定期评估措施效果并改进。",
      ],
    ],
    tip: "过程图应服务于现场决策。优先画清实际接口和控制，再选择合适的表现形式。",
  },
  {
    id: "template-8d",
    title: "8D 问题解决记录模板",
    kind: "模板",
    code: "8D",
    english: "EDITABLE TEMPLATE",
    tone: "green",
    icon: "file",
    tags: ["文件模板", "问题闭环"],
    text: "覆盖基本信息、D0 准备及 D1–D8 过程，记录责任、计划与验证证据。",
    steps: [
      [
        "下载并复制",
        "下载原创 Markdown 空白模板，可使用文本编辑器、支持 Markdown 的文档工具打开。",
      ],
      [
        "依据事实填写",
        "按问题范围完善产品、批次、数量与证据位置，逐项记录团队、遏制、根因和措施。",
      ],
      [
        "审核并归档",
        "按组织程序和客户格式评审，在关闭前检查有效性验证及防再发记录。",
      ],
    ],
    tip: "模板包含 D0（按需）。组织或客户有专用报告格式时，应优先遵循适用要求。",
    format: "Markdown",
    fileId: "seed-8d-template",
  },
  {
    id: "template-5why",
    title: "5Why 双路径分析模板",
    kind: "模板",
    code: "5Why",
    english: "EDITABLE TEMPLATE",
    tone: "orange",
    icon: "file",
    tags: ["文件模板", "根因分析"],
    text: "把发生原因、未检出原因和验证证据分开记录，让因果分析更加清晰。",
    steps: [
      [
        "明确问题陈述",
        "首先填写可观察的异常、发生条件和支撑记录，不预先限定根因。",
      ],
      [
        "填写两条原因链",
        "根据实际需要追问发生及流出原因，每一步保留证据和验证结论。",
      ],
      [
        "连接后续行动",
        "总结已验证根因，对应制定措施、有效性目标和控制文件更新要求。",
      ],
    ],
    tip: "可按实际因果链增删行数，不需要固定问五次。",
    format: "Markdown",
    fileId: "seed-5why-template",
  },
  {
    id: "template-audit",
    title: "过程审核现场检查表",
    kind: "模板",
    code: "CHECK",
    english: "EDITABLE TEMPLATE",
    tone: "slate",
    icon: "clipboard",
    tags: ["文件模板", "审核"],
    text: "从人员、设备、材料、方法、环境和测量六个方面组织现场核查与证据。",
    steps: [
      ["确定审核范围", "下载后补充过程、日期、审核员和适用依据。"],
      [
        "记录现场证据",
        "按人、机、料、法、环、测检查，结合适用过程和客户要求补充条目。",
      ],
      [
        "跟踪不符合",
        "记录事实、要求、责任、期限与复核结果，也可在工作台创建关联问题。",
      ],
    ],
    tip: "这是通用的原创辅助检查表，不是任何官方审核标准的完整检查清单。",
    format: "Markdown",
    fileId: "seed-process-audit-checklist",
  },
  {
    id: "template-pfmea",
    title: "PFMEA 与控制计划关联表",
    kind: "模板",
    code: "LINK",
    english: "EDITABLE TEMPLATE",
    tone: "violet",
    icon: "network",
    tags: ["文件模板", "风险思维"],
    text: "把过程功能、风险和控制措施连接起来，便于核对文件一致性与现场落实。",
    steps: [
      ["识别工序和要求", "按流程梳理工序、功能、特殊特性及相关要求。"],
      [
        "建立控制关联",
        "逐项连接失效原因、现有控制与控制计划字段，核查现场文件。",
      ],
      [
        "评审和更新",
        "发生设计、工艺、设备或质量问题变化后评审关联，按组织要求更新受控文件。",
      ],
    ],
    tip: "该模板用于检查关联关系，不替代完整 PFMEA 或组织采用的 FMEA 评价方法。",
    format: "Markdown",
    fileId: "seed-pfmea-control-plan-link",
  },
];
export const seedFiles = [
  {
    id: "seed-5why-template",
    name: "5why-template.md",
    mime: "text/plain; charset=utf-8",
    base64:
      "IyA1V2h5IOagueWboOWIhuaekOiusOW9le+8iOepuueZveaooeadv++8iQ0KDQo+IDVXaHkg5piv6L+96Zeu5pa55rOV77yM5LiN6KaB5rGC5Zu65a6a6Zeu5LqU5qyh44CC5q+P5LiA5q2l6YO95bqU5pyJ5LqL5a6e5oiW6K+B5o2u5pSv5pKR77yb5aSN5p2C6Zeu6aKY5Y+v5oyJ5Y+R55Sf5Y6f5Zug44CB5pyq5qOA5Ye65Y6f5Zug5YiG5byA5YiG5p6Q77yM5b+F6KaB5pe255S75Zug5p6c5Zu+5oiW5pWF6Zqc5qCR44CCDQoNCiMjIOmXrumimOmZiOi/sA0KDQotIOWPr+inguWvn+WIsOeahOW8guW4uO+8iOmBv+WFjeWFiOWGmeaOqOa1i+WOn+WboO+8ie+8mg0KLSDml7bpl7QgLyDlnLDngrkgLyDkuqflk4EgLyDov4fnqIsgLyDlvbHlk43ojIPlm7TvvJoNCi0g5L6d5o2u55qE5pWw5o2u44CB5qC35Lu25oiW6K6w5b2V77yaDQoNCiMjIOWOn+WboOmTviBB772c5Li65LuA5LmI5Y+R55SfDQoNCnwg5bGC57qnIHwg5Li65LuA5LmI5Lya5Y+R55Sf77yf77yI5YaZ5YW35L2T5Zug5p6c6ZmI6L+w77yJIHwg6K+B5o2uIC8g6aqM6K+B5pa55rOVIHwg6aqM6K+B57uT6K66IHwNCnwtLS18LS0tfC0tLXwtLS18DQp8IOeOsOixoSB8ICB8ICB8ICB8DQp8IFdoeSAxIHwgIHwgIHwgIHwNCnwgV2h5IDIgfCAgfCAgfCAgfA0KfCBXaHkgMyB8ICB8ICB8ICB8DQp8IFdoeSA0IHwgIHwgIHwgIHwNCnwgV2h5IDXvvIjmjInpnIDvvIkgfCAgfCAgfCAgfA0KDQojIyDljp/lm6Dpk74gQu+9nOS4uuS7gOS5iOacquajgOWHuiAvIOacqumBj+WItu+8iOaMiemcgO+8iQ0KDQp8IOWxgue6pyB8IOS4uuS7gOS5iOacquajgOWHuuaIluacqumYu+aWre+8nyB8IOivgeaNriAvIOmqjOivgeaWueazlSB8IOmqjOivgee7k+iuuiB8DQp8LS0tfC0tLXwtLS18LS0tfA0KfCBXaHkgMSB8ICB8ICB8ICB8DQp8IFdoeSAyIHwgIHwgIHwgIHwNCnwgV2h5IDMgfCAgfCAgfCAgfA0KDQojIyDmoLnlm6DkuI7ooYzliqgNCg0KLSDlt7Lpqozor4HnmoTlj5HnlJ/moLnlm6DvvJoNCi0g5bey6aqM6K+B55qE5rWB5Ye6IC8g5qOA5Ye65Y6f5Zug77yaDQotIOe6oOato+aOquaWve+8iOWvueW6lOavj+S4quagueWboO+8ie+8mg0KLSDmnInmlYjmgKfpqozor4HmjIfmoIfjgIHmnJ/pmZDjgIHmoLfmnKzkuI7otKPku7vkurrvvJoNCi0g6ZyA6KaB5pu05paw55qE6aOO6Zmp5YiG5p6QIC8g5o6n5Yi25paH5Lu277yaDQoNCg==",
  },
  {
    id: "seed-8d-template",
    name: "8d-template.md",
    mime: "text/plain; charset=utf-8",
    base64:
      "IyA4RCDpl67popjop6PlhrPorrDlvZXvvIjnqbrnmb3mqKHmnb/vvIkNCg0KPiDmnKzmqKHmnb/kuLrljp/liJvlt6XkvZzovoXliqnooajvvIzkuI3mm7/ku6PlrqLmiLfmoLzlvI/jgIHnu4Tnu4fnqIvluo/miJblj5fmjqfopoHmsYLjgILorrDlvZXkuovlrp7jgIHmoLfmnKzojIPlm7TjgIHotKPku7vkurrlkozor4Hmja7kvY3nva7vvJvmjInpgILnlKjop4TliJnlhrPlrprmmK/lkKbnurPlhaUgRDDjgIINCg0KIyMg5Z+65pys5L+h5oGvDQoNCi0g6Zeu6aKY57yW5Y+377yaDQotIOS6p+WTgSAvIOmbtuS7tuWPtyAvIOeJiOacrO+8mg0KLSDlrqLmiLcgLyDlt6XljoIgLyDnlJ/kuqfnur/vvJoNCi0g5Y+R546w5pel5pyfIC8g5om55qyhIC8g5pWw6YeP77yaDQotIOaKpeWRiuS6uiAvIOi0n+i0o+S6uu+8mg0KLSDpo47pmankuI7lrqLmiLflvbHlk43vvJoNCg0KIyMgRDDvvZzlh4blpIfkuI7po47pmanor4TkvLDvvIjmjInpnIDvvIkNCg0KLSDmmK/lkKblkK/liqjmraPlvI/pl67popjop6PlhrPvvJoNCi0g6Kem5Y+R5L6d5o2u5LiO5LyY5YWI57qn77yaDQotIOeri+WNs+mcgOimgeeahOi1hOa6kCAvIOWGs+etlu+8mg0KDQojIyBEMe+9nOe7hOW7uuWboumYnw0KDQp8IOWnk+WQjSAvIOiBjOiDvSB8IOi0n+i0o+WGheWuuSB8IOWPguS4juaWueW8jyB8DQp8LS0tfC0tLXwtLS18DQp8ICB8ICB8ICB8DQoNCiMjIEQy772c5o+P6L+w6Zeu6aKYDQoNCi0gNVcySO+8iOS9leeJqeOAgeS9leWkhOOAgeS9leaXtuOAgeS9leS6uuOAgeS4uuS9leWFs+azqOOAgeWmguS9leWPkeeOsOOAgeW9seWTjeaVsOmHjyAvIOeoi+W6pu+8ie+8mg0KLSDopoHmsYLlgLzkuI7lrp7pmYXlgLzvvJoNCi0g5Y+R55Sf6IyD5Zu0IC8g5pyq5Y+R55Sf6IyD5Zu077yaDQotIOe8uumZt+agt+S7tuOAgeaVsOaNruOAgeeFp+eJh+aIlui/vea6r+iusOW9leS9jee9ru+8mg0KDQojIyBEM++9nOS4tOaXtumBj+WItg0KDQp8IOmBj+WItuWKqOS9nCB8IOiMg+WbtCAvIOaVsOmHjyB8IOi0o+S7u+S6uiB8IOWujOaIkOaXtumXtCB8IOmqjOivgeivgeaNriAvIOe7k+aenCB8DQp8LS0tfC0tLTp8LS0tfC0tLXwtLS18DQp8ICB8ICB8ICB8ICB8ICB8DQoNCiMjIEQ0772c6aqM6K+B5qC55Zug5LiO5rWB5Ye65Y6f5ZugDQoNCi0g5r2c5Zyo5Y+R55Sf5Y6f5Zug77yaDQotIOagueWboOmqjOivgeaWueazleOAgeagt+acrOS4juWIpOWumuagh+WHhu+8mg0KLSDpqozor4Hnu5Pmnpzlj4ror4Hmja7vvJoNCi0g5Li65LuA5LmI546w5pyJ5o6n5Yi25pyq6IO96aKE6Ziy5Y+R55Sf77yaDQotIOS4uuS7gOS5iOeOsOacieaOp+WItuacquiDveWPiuaXtuajgOWHuiAvIOmalOemu++8mg0KLSDmtYHlh7rljp/lm6Dlj4rlhbbpqozor4Hor4Hmja7vvJoNCg0KIyMgRDXvvZzpgInmi6nmsLjkuYXnuqDmraPmjqrmlr0NCg0KfCDmoLnlm6AgfCDmjqrmlr0gfCDlj6/ooYzmgKcgLyDpo47pmanor4TkvLAgfCDotKPku7vkurogfCDorqHliJLlrozmiJDml6UgfA0KfC0tLXwtLS18LS0tfC0tLXwtLS18DQp8ICB8ICB8ICB8ICB8ICB8DQoNCiMjIEQ2772c5a6e5pa95bm26aqM6K+B5o6q5pa9DQoNCnwg5o6q5pa9IHwg5a6e5pa96K+B5o2uIHwg6aqM6K+B5ZGo5pyfIC8g5qC35pysIHwg55uu5qCHIHwg57uT5p6cIHwg57uT6K66IHwNCnwtLS18LS0tfC0tLXwtLS18LS0tfC0tLXwNCnwgIHwgIHwgIHwgIHwgIHwgIHwNCg0KIyMgRDfvvZzpmLLmraLlho3lj5ENCg0KLSDpnIDopoHmm7TmlrDnmoTpo47pmanliIbmnpAgLyDmjqfliLborqHliJIgLyDkvZzkuJrmlofku7bvvJoNCi0g5qiq5ZCR5bGV5byA6IyD5Zu05LiO5qOA5p+l57uT5p6c77yaDQotIOWfueiureOAgeezu+e7n+aIluWuoeaguOaOquaWve+8mg0KLSDmm7TmlrDmlofku7bnvJblj7cgLyDnlJ/mlYjml6XmnJ/vvJoNCg0KIyMgRDjvvZzlhbPpl63kuI7nu4/pqozmgLvnu5MNCg0KLSDpgY/liLbmmK/lkKbop6PpmaTlj4rkvp3mja7vvJoNCi0g5pyJ5pWI5oCn6K+B5o2u5piv5ZCm5YWF5YiG77yaDQotIOacquWFs+mXremjjumZqSAvIOWQjue7rei0o+S7u+S6uu+8mg0KLSDlm6LpmJ/noa7orqQgLyDnrqHnkIbmibnlh4YgLyDml6XmnJ/vvJoNCg0K",
  },
  {
    id: "seed-csr-matrix",
    name: "csr-matrix.csv",
    mime: "text/csv; charset=utf-8",
    base64:
      "5a6i5oi3LOaWh+S7tuWQjeensCzniYjmnKwv5Y+R5biD5pel5pyfLOimgeaxguadoeebri/kuLvpopgs6YCC55So5oCn5Yik5patLOmAgueUqOS6p+WTgS/ov4fnqIss6YOo572y5paH5Lu2L+aOp+WItueCuSzotKPku7vogYzog70s6K+B5o2u5L2N572uLOivhOWuoeaXpeacnyznirbmgIEv5b6F5YqeDQrnpLrkvovlrqLmiLcs56S65L6L5paH5Lu2LOeJiOacrOW+heaguOWuniznibnmrornibnmgKfmoIfor4Ys5b6F6K+E5LywLOekuuS+i+S6p+WTgS/lt6Xluo8sUEZNRUHkuI7mjqfliLborqHliJIs6LSo6YeP5bel56iLLOWPl+aOp+ezu+e7n+S4reeahOiusOW9lSwyMDI2LTEyLTIyLOekuuS+i+ihjOivt+WIoOmZpA0K",
  },
  {
    id: "seed-pfmea-control-plan-link",
    name: "pfmea-control-plan-link.md",
    mime: "text/plain; charset=utf-8",
    base64:
      "IyBQRk1FQSDkuI7mjqfliLborqHliJLogZTliqjmo4Dmn6XooajvvIjnqbrnmb3mqKHmnb/vvIkNCg0KPiDmnKzooajnlKjkuo7mo4Dmn6Xpo47pmanliIbmnpDjgIHliLbpgKDmjqfliLblkozlj43lupTorqHliJLkuYvpl7TnmoTlhbPogZTjgILor7fkvb/nlKjnu4Tnu4fph4fnlKjnmoTnjrDooYwgQUlBRy1WREEgLyDlrqLmiLfmoLzlvI/lkozlrqHmibnmtYHnqIvjgIINCg0KfCDlt6Xluo8gLyDlip/og70gfCDlpLHmlYjmqKHlvI8gfCDlpLHmlYjlvbHlk40gfCDlpLHmlYjljp/lm6AgfCDpooTpmLLmjqfliLYgfCDmjqLmtYvmjqfliLYgfCDnibnmrornibnmgKcgLyDpo47pmanmoIfor4YgfCDmjqfliLborqHliJLpobnnm64gLyDpopHmrKEgfCDlj43lupTorqHliJIgfCDotKPku7vkurogLyDor4Hmja4gfA0KfC0tLXwtLS18LS0tfC0tLXwtLS18LS0tfC0tLXwtLS18LS0tfC0tLXwNCnwgIHwgIHwgIHwgIHwgIHwgIHwgIHwgIHwgIHwgIHwNCnwgIHwgIHwgIHwgIHwgIHwgIHwgIHwgIHwgIHwgIHwNCg0KIyMg5Y+Y5pu05qC45a+5DQoNCi0gUEZNRUHjgIHmtYHnqIvlm77lkozmjqfliLborqHliJLnmoTkuqflk4EgLyDov4fnqIvniYjmnKzmmK/lkKbkuIDoh7TvvJ8NCi0g6YeH5Y+W5o6q5pa95ZCO77yM6aOO6Zmp6K+E5Lyw5Y+K5o6n5Yi25pa55byP5piv5ZCm5ZCM5q2l5pu05paw77yfDQotIOaOp+WItuiuoeWIkuS4reeahOmikeasoeOAgeagt+acrOOAgeiuvuWkh+WSjOWPjeW6lOiuoeWIkuaYr+WQpuWcqOeOsOWcuuaJp+ihjO+8nw0KLSDlj5jmm7TmmK/lkKblrozmiJDor4TlrqHjgIHmibnlh4bjgIHln7norq3lkozmlYjmnpzpqozor4HvvJ8NCg0K",
  },
  {
    id: "seed-process-audit-checklist",
    name: "process-audit-checklist.md",
    mime: "text/plain; charset=utf-8",
    base64:
      "IyDov4fnqIvlrqHmoLjlh4blpIfmuIXljZXvvIjnqbrnmb3mqKHmnb/vvIkNCg0KPiDnlKjkuo7ov4fnqIvnjrDlnLrlrqHmoLjlh4blpIfvvJvmjInnu4Tnu4flrqHmoLjmlrnmoYjjgIHlrqLmiLfnibnmroropoHmsYLlkozpgILnlKjlrqHmoLjlh4bliJnosIPmlbTjgILmir3moLfnu5PmnpzkuI3og73ljZXni6zor4HmmI7lhajpg6jov4fnqIvnrKblkIjjgIINCg0KIyMg5a6h5qC45L+h5oGvDQoNCi0g6L+H56iLIC8g5Yy65Z+f77yaDQotIOS6p+WTgeaXjyAvIOePreasoe+8mg0KLSDlrqHmoLjml6XmnJ/vvJoNCi0g5a6h5qC45ZGYIC8g6Zmq5ZCM5Lq677yaDQotIOWuoeaguOWHhuWImSAvIOaWh+S7tueJiOacrO+8mg0KDQojIyDnjrDlnLrmoLjlr7kNCg0KfCDluo/lj7cgfCDov4fnqIvovpPlhaUgLyDlt6Xluo8gfCDlhbPplK7opoHmsYIgLyDnibnmrornibnmgKcgfCDnjrDlnLrmjqfliLbkuI7popHmrKEgfCDorrDlvZUgLyDmoLfmnKwgfCDlvILluLjlj43lupTorqHliJIgfCDnu5PmnpwgLyDlrqLop4Lor4Hmja4gfCDotKPku7vkurogLyDot5/ouKogfA0KfC0tLTp8LS0tfC0tLXwtLS18LS0tfC0tLXwtLS18LS0tfA0KfCAxIHwgIHwgIHwgIHwgIHwgIHwgIHwgIHwNCnwgMiB8ICB8ICB8ICB8ICB8ICB8ICB8ICB8DQp8IDMgfCAgfCAgfCAgfCAgfCAgfCAgfCAgfA0KfCA0IHwgIHwgIHwgIHwgIHwgIHwgIHwgIHwNCg0KIyMg5a6h5qC45oq95qC35o+Q56S6DQoNCi0g546w5Zy65paH5Lu254mI5pys5piv5ZCm5LiO5Y+X5o6n54mI5pys5LiA6Ie077yfDQotIOaTjeS9nOiAheaYr+WQpuiDveivtOaYjuW8guW4uOivhuWIq+OAgemalOemu+WSjOWNh+e6p+i3r+W+hO+8nw0KLSDorr7lpIfjgIHph4/lhbfjgIHnqIvluo/lkozpmLLplJnoo4Xnva7nirbmgIHmmK/lkKblj6/pqozor4HvvJ8NCi0g6L+H56iL5Y+C5pWw44CB5qOA6aqM57uT5p6c5LiO5Lqn5ZOB6L+95rqv5piv5ZCm5a+55bqU77yfDQotIOaNouWei+OAgeWBnOacuuOAgei/lOW3peOAgeS4tOaXtuabv+S7o+aIluWPmOabtOaYr+WQpuaMieinhOWumuaOp+WItu+8nw0KLSDlj43lupTorqHliJLmmK/lkKblrp7pmYXmvJTnu4PmiJbmnInlupTnlKjor4Hmja7vvJ8NCg0KIyMg5Y+R546w5LiO6Lef6LiqDQoNCnwg5Y+R546w57yW5Y+3IHwg5a6i6KeC5LqL5a6eIC8g6KaB5rGC5p2l5rqQIHwg6aOO6Zmp5LiO6IyD5Zu0IHwg6LSj5Lu75Lq6IHwg6K6h5YiS5pel5pyfIHwg6aqM6K+B57uT6K66IHwNCnwtLS18LS0tfC0tLXwtLS18LS0tfC0tLXwNCnwgIHwgIHwgIHwgIHwgIHwgIHwNCg0K",
  },
];
