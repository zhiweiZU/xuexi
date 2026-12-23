# Q-Workbench 质量工程工作台

面向汽车制造的中文本机工作台。直接打开 public/index.html 即可使用。线上入口为 https://zwqework.kz.ci 。

- 工作台：实时统计、逾期和高风险优先队列、阶段分布、质量看板、全局搜索。
- 体系与条款：ISO 9001 和 IATF 16949 的自编学习主题、官方来源与组织要求笔记，不替代标准原文或组织受控文件。
- 过程审核：六项现场核查、证据、关联整改和文本报告。旧备份不含审核表时保留本机审核，关联进度以导入的问题为准。
- 问题闭环：责任、期限、根因、措施、验证证据和阶段；问题编辑器包含完整 8D 与两条五层 Why 分析。
- 导出：当前报告、筛选问题和完整工作台均可导出 Excel；完整工作簿还包括过程审核与 PFMEA。问题筛选仍支持 CSV。
- 工具：组内能力、单值控制图、传统 RPN 和单参考值偏倚及重复性。仅供辅助分析。
- 资料库：工作笔记、方法卡和 5 份原创空白模板。

## 数据

当前浏览器 localStorage 保存审核、问题、笔记、组织要求和风险表。首次读取兼容旧版 q-workbench-demo-cases-v2；新版使用 q-workbench-v3。旧版 JSON 只替换问题，新版备份恢复会替换全部工作数据。计算器输入不保存。清除浏览器数据前请先导出 JSON。公开站点无账号、云端同步或上传，请勿填写敏感资料。

## 部署

Cloudflare Workers Builds 运行 npx wrangler deploy，配置见 wrangler.jsonc。路由 zwqework.kz.ci/*，静态目录 public/，图标使用本地 Lucide 0.468.0 子集，许可见 public/lucide-LICENSE.txt。
