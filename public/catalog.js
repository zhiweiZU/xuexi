const topics = [
  [
    "组织环境与方向",
    "核对工厂范围、外包边界和相关方。抽一项外部变化，追踪它如何进入风险清单与行动计划。",
  ],
  [
    "领导作用与职责",
    "抽查一次管理评审的资源决定，确认责任、授权、完成日期和效果反馈。",
  ],
  [
    "策划与支持",
    "从质量目标反查指标口径、培训需求和岗位资格，核实现场使用的文件版本。",
  ],
  [
    "运行与交付",
    "沿一张订单核对评审、采购、生产和放行。发生变更时，核实风险评估、试产验证及批准。",
  ],
  [
    "绩效评价",
    "从月度报表抽一个异常点，追溯原始测量数据、审核结论和管理评审行动。",
  ],
  [
    "不合格与改进",
    "核对隔离数量、处置权限、根因证据与复发监测，检查相似过程是否同步改进。",
  ],
  [
    "顾客特殊要求 CSR",
    "按客户建立来源、版本、适用过程和责任矩阵。抽样验证更新是否传达到作业岗位。",
  ],
  [
    "核心工具 APQP / PPAP",
    "抽一个特殊特性，核对图纸、PFMEA、控制计划、MSA、SPC 记录和提交样件的一致性。",
  ],
  [
    "制造过程控制",
    "对照控制计划核实检验频次、抽样方法和反应计划，追踪最后一次失控后的隔离边界。",
  ],
  [
    "供应商质量",
    "从来料不良批次追溯供应商、放行记录和库存去向，复核纠正措施与后续批次表现。",
  ],
  [
    "产品安全与风险",
    "选一个安全特性，检查审批、追溯、防错挑战测试及异常升级路径。对照应急演练结果核实改进。",
  ],
  [
    "体系、过程与产品审核",
    "核实审核范围和班次覆盖。将一项发现关联到要求、客观证据、措施和复审结论。",
  ],
].map(([title, body], i) => ({
  title,
  body,
  kind: i < 6 ? "ISO 9001" : "IATF 16949",
}));
const resources = [
  [
    "8D 问题解决记录",
    "从团队与问题边界开始，逐项记录遏制、根因验证、永久对策和防止再发。",
    "8d-template.md",
  ],
  [
    "5Why 根因分析",
    "按发生和流出两条路径追问，每一步标注证据。证据不足的推断先列为待验证。",
    "5why-template.md",
  ],
  [
    "过程审核清单",
    "走访现场，对照人、机、料、法、环境、测量，记录样本与偏差。",
    "process-audit-checklist.md",
  ],
  [
    "PFMEA / 控制计划联动",
    "按工序编号核查失效原因、预防控制、探测方法与反应计划。",
    "pfmea-control-plan-link.md",
  ],
  [
    "客户特殊要求矩阵 CSR",
    "登记文件版本和条目，评估适用性，分配责任人并跟踪证据。",
    "csr-matrix.csv",
  ],
  [
    "过程方法与风险思维",
    "先画出输入和输出，标明上下游接口、资源和职责。选择一个影响输出的风险，核对控制措施、监测指标与异常升级记录。",
  ],
  [
    "8D 关闭证据清单",
    "确认可复现失效，验证对策能消除原因，核对临时措施撤销条件。记录观察周期、样本量和复发结果，更新同类工序文件。",
  ],
  [
    "过程能力分析顺序",
    "确认测量系统和数据分组合理，再检查过程稳定性与分布。使用组内变差估算能力，并按适用的顾客规则判定。",
  ],
].map(([title, body, file]) => ({
  title,
  body,
  file,
  kind: file ? "模板" : "方法",
}));
const methods = [
  "过程能力 Cp / Cpk",
  "SPC 单值控制图",
  "PFMEA 风险表",
  "MSA 偏倚与重复性",
];
const official = `<p>学习主题仅供参考。版本、换版计划与证书期限请核对受控文件及官方公告。</p><div class="bar"><a href="https://www.iso.org/standard/9001" target="_blank" rel="noopener">ISO 9001 ↗</a><a href="https://www.iatfglobaloversight.org/" target="_blank" rel="noopener">IATF 公告 ↗</a><a href="https://www.iatfglobaloversight.org/news/30-july-2026-iatf-stakeholder-communique-iatf-16949-2nd-edition-update-information/" target="_blank" rel="noopener">第二版进度 ↗</a><a href="https://www.iatfglobaloversight.org/wp/wp-content/uploads/2026/12/IATF-CB-Communique-2026-006-IATF-16949-2016-Certificate-Validity.pdf" target="_blank" rel="noopener">证书有效期 ↗</a></div>`;
