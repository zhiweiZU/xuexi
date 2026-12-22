# 质量工程工作台

面向汽车制造业的中文质量工程工作台，涵盖质量体系导航、问题闭环、质量工具和资料库。

## 当前功能

- ISO 9001 与 IATF 16949 体系主题导航
- 8D / CAPA 问题登记与阶段筛选
- Cp、Cpk、Cpu、Cpl 计算器
- 资料分类和搜索界面
- 响应式布局，支持桌面和手机浏览

## Cloudflare Workers 部署

仓库根目录的 wrangler.jsonc 已明确指定静态资源目录为 public/，src/index.js 将请求转交给 Cloudflare 静态资源绑定。因此 Cloudflare Workers Builds 可继续使用 npx wrangler deploy。

部署时会将 Worker 路由配置到 zwqework.kz.ci/*。该域名已委派到 Cloudflare nameserver；部署身份需要有该 zone 的 Workers Routes 权限。

## 本地预览

直接打开 public/index.html 即可查看界面。问题新建只在当前页面临时显示；该版本没有账号、数据库或云端文件上传。

## 私有资料

在放入真实企业资料前，请先配置 Cloudflare Access 保护站点，再接入 D1 和私有 R2 存储及对应的身份校验。当前页面里的问题、数字和资料都是演示内容。

## 标准说明

标准导航内容为自编工作主题，不包含 ISO 或 IATF 标准全文，也不替代组织程序、顾客特殊要求和正式受控文件。标准版本或换版计划请以官方文件为准。
