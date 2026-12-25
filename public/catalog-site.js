"use strict";
(() => {
  let items = [],
    discovery = null;
  const completed = new Set();
  const $ = (s) => document.querySelector(s);
  const esc = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const paths = {
    sort: '<path d="M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4"/>',
    search: '<circle cx="10.8" cy="10.8" r="7.3"/><path d="m16 16 4.5 4.5"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    moon: '<path d="M20.7 13.2A8.6 8.6 0 0 1 10.8 3.3a8.7 8.7 0 1 0 9.9 9.9Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    "arrow-up-right": '<path d="M6 18 18 6M6 6h12v12"/>',
    "arrow-right": '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    "arrow-up": '<path d="M12 20V4m-6 6 6-6 6 6"/>',
    "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    "chevron-right": '<path d="m9 5 7 7-7 7"/>',
    "chevron-left": '<path d="m15 5-7 7 7 7"/>',
    book: '<path d="M12 6c-3-3-7-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v15"/>',
    chart: '<path d="M4 3v17h17M7 14l4-5 4 3 6-8"/><path d="M17 4h4v4"/>',
    layers:
      '<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
    megaphone: '<path d="m4 9 15-5v15L4 14V9Zm3 6 2 6h4l-2-5M2 10v3M22 8v7"/>',
    sparkles:
      '<path d="m13 3 2.5 6.5L22 12l-6.5 2.5L13 21l-2.5-6.5L4 12l6.5-2.5L13 3ZM4 2v5M1.5 4.5h5"/>',
    library: '<path d="M4 4v16M9 4v16M14 4v16M18 4l4 16"/>',
    reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    list: '<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/>',
    trending: '<path d="m3 17 6-6 4 4 8-10M15 5h6v6"/>',
    layout:
      '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 9v12"/>',
    shield:
      '<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Z"/><path d="m8 12 3 3 5-6"/>',
    clipboard:
      '<rect x="5" y="4" width="15" height="18" rx="2"/><rect x="9" y="2" width="7" height="4" rx="1"/><path d="m8 13 2 2 4-4M14 17h3"/>',
    ruler: '<path d="m3 17 14-14 4 4L7 21l-4-4Zm4-4 3 3m0-6 2 2m1-5 3 3"/>',
    file: '<path d="M14 2H5v20h15V8l-6-6Zm0 0v6h6M8 12h8M8 16h8"/>',
    network:
      '<rect x="8" y="2" width="8" height="5" rx="1"/><rect x="2" y="17" width="8" height="5" rx="1"/><rect x="14" y="17" width="8" height="5" rx="1"/><path d="M12 7v5M6 17v-5h12v5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="m6 6 12 12M6 18 18 6"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    printer: '<path d="M6 9V3h12v6M6 17H3v-7h18v7h-3M6 14h12v7H6zM17 12h1"/>',
  };
  const icon = (name) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    (paths[name] || paths.file) +
    "</svg>";
  const hydrate = (root = document) =>
    root.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = icon(el.dataset.icon);
    });
  const load = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  function persist(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  const saved = new Set();
  const state = {
    q: "",
    kind: "全部",
    topic: "全部",
    role: "",
    task: "",
    skill: "",
    tool: "",
    savedOnly: false,
    page: 1,
    sort: "recommended",
    view: load("qw-catalog-view", "list") === "grid" ? "grid" : "list",
  };
  const kinds = [
    "全部",
    "体系条款",
    "质量工具",
    "方法卡",
    "现场审核",
    "模板",
    "案例分析",
    "其他资料",
  ];
  const topics = [
    "全部",
    "问题闭环",
    "根因分析",
    "风险思维",
    "核心工具",
    "体系实践",
  ];
  const pageSize = 8;
  const dialog = $("#detailDialog");
  const study = $("#studyDialog");
  let toastTimer, searchTimer;
  const signedIn = () => Boolean(window.LibraryAccount?.user);
  // Only explicit navigation may move the page. A dialog owns its own scroll.
  history.scrollRestoration = "manual";
  function toast(message) {
    const container = dialog.open ? dialog : study.open ? study : document.body;
    container.append($("#toast"));
    $("#toast").textContent = message;
    $("#toast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 2400);
  }
  function coverDrawing(id) {
    const drawings = {
      "8d": '<circle cx="94" cy="72" r="49" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="5 7"/><circle cx="94" cy="72" r="32" fill="none" stroke="currentColor" stroke-width="2"/><path d="m77 72 12 12 26-28" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="94" cy="23" r="5" fill="currentColor"/><circle cx="143" cy="72" r="5" fill="currentColor"/><circle cx="94" cy="121" r="5" fill="currentColor"/>',
      spc: '<path d="M8 120h160M18 16v104" stroke="currentColor" opacity=".4"/><path d="M18 43h146M18 91h146" stroke="currentColor" stroke-dasharray="4 4" opacity=".6"/><path d="m18 82 17-12 14 4 16-21 14 14 18-8 16 19 15-10 17 2 20-21" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M18 67h146" stroke="currentColor" opacity=".3"/><circle cx="65" cy="53" r="4" fill="currentColor"/><circle cx="113" cy="78" r="4" fill="currentColor"/>',
      iatf: '<path d="m99 13 47 20v34c0 35-47 58-47 58S52 102 52 67V33l47-20Z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="m99 27 34 15v25c0 23-34 43-34 43S65 90 65 67V42l34-15Z" fill="none" stroke="currentColor" opacity=".5"/><path d="m79 65 14 14 26-29" fill="none" stroke="currentColor" stroke-width="3"/>',
      pfmea:
        '<g fill="none" stroke="currentColor" stroke-width="1"><rect x="36" y="18" width="34" height="29" rx="4"/><rect x="79" y="18" width="34" height="29" rx="4"/><rect x="122" y="18" width="34" height="29" rx="4"/><rect x="36" y="56" width="34" height="29" rx="4"/><rect x="79" y="56" width="34" height="29" rx="4"/><rect x="122" y="56" width="34" height="29" rx="4"/><rect x="36" y="94" width="34" height="29" rx="4"/><rect x="79" y="94" width="34" height="29" rx="4"/><rect x="122" y="94" width="34" height="29" rx="4"/></g><rect x="79" y="56" width="34" height="29" rx="4" fill="currentColor" opacity=".25"/><path d="m89 71 5 5 10-12" fill="none" stroke="currentColor" stroke-width="2"/>',
    };
    return (
      '<svg viewBox="0 0 185 145" aria-hidden="true">' +
      (drawings[id] || drawings["8d"]) +
      "</svg>"
    );
  }
  function feature(x, i) {
    return (
      '<a class="feature-card" href="#resource=' +
      x.id +
      '"><div class="feature-cover cover-' +
      (["8d", "spc", "iatf", "pfmea"].includes(x.id)
        ? x.id
        : ["8d", "spc", "iatf", "pfmea"][i % 4]) +
      '"><span class="cover-number">ESSENTIAL / 0' +
      (i + 1) +
      '</span><div class="cover-code">' +
      esc(x.code) +
      "<small>" +
      esc(x.english) +
      '</small></div><div class="cover-illustration">' +
      coverDrawing(x.id) +
      '</div></div><div class="feature-body"><div class="feature-eyebrow"><span></span>' +
      esc(x.kind) +
      " · 精选指南</div><h3>" +
      esc(x.title) +
      "</h3><p>" +
      esc(x.text) +
      '</p><div class="feature-bottom"><span>' +
      icon("book") +
      " " +
      (x.format
        ? esc(x.format) + " 附件"
        : x.steps?.length
          ? x.steps.length + " 步速览"
          : "文字资料") +
      "</span><span>" +
      (signedIn() ? "开始阅读 " : "查看摘要 ") +
      icon("arrow-right") +
      "</span></div></div></a>"
    );
  }
  // The primary skill determines the palette. A tool can have both a guide and a template.
  const coverFigures = {
    scar: '<path class="paper" d="M11 75V33l24 14V32l23 15 18 1 2-33h12l3 61z"/><path d="M22 60h7m9 0h7m9 0h7M75 29h17"/><circle cx="80" cy="69" r="20" class="glass"/><path d="m71 68 6 7 12-13" class="mark"/>',
    report:
      '<path d="M25 10h46l16 16v64H25z" class="paper"/><path d="M70 11v17h16M36 59h39M36 69h39M36 79h21"/><path d="M37 45V32m11 13V21m11 24V28" stroke="#ffe594" stroke-width="6"/>',
    aql: '<g class="paper"><path d="M13 34 51 16 89 34v39L51 90 13 73z"/><path d="m13 34 38 18 38-18M51 52v38M32 25l37 18M23 66l15 7"/></g><circle cx="80" cy="32" r="19" class="glass"/><path d="m72 32 5 6 11-13" class="mark"/>',
    histogram:
      '<path class="paper" d="M16 84V72h13V47h13V24h13V17h13v18h13v28h13v21z"/><path d="M10 84h92M29 72v12m13-37v37m13-60v60m13-49v49m13-21v21"/><path d="M12 76C30 76 36 18 57 18s24 58 42 58" class="mark"/>',
    scatter:
      '<path d="M14 13v71h85M25 75 92 21"/><path d="M26 62h.1M36 67h.1M35 50h.1M47 63h.1M49 39h.1M57 54h.1M66 34h.1M72 47h.1M80 22h.1M91 36h.1" stroke="#ffe594" stroke-width="8"/>',
    stratify:
      '<path class="paper" d="m11 67 45-21 45 21-45 21z"/><path class="glass" d="m11 50 45-21 45 21-45 21z"/><path class="solid" d="m11 33 45-21 45 21-45 21z"/><path d="M32 34h45" stroke="var(--ink-start)" stroke-width="3"/>',
    "5w2h":
      '<path d="M13 15h84v58H55L32 89V73H13z" class="paper"/><path d="M30 34h18M30 45h15M30 56h24"/><path d="M61 34c0-12 21-11 21 0 0 10-11 9-11 17m0 9v1" class="mark"/>',
    "5why":
      '<circle cx="25" cy="22" r="9" class="solid"/><circle cx="55" cy="49" r="9" class="paper"/><circle cx="86" cy="76" r="10" class="gold"/><path d="M25 32v17h20m10 10v17h20m4-49c0-13 21-13 21 0 0 9-12 9-12 18m0 9v1"/>',
    contain:
      '<path d="M23 29V17m67 12V17M23 53v31m67-31v31M13 84h20m47 0h20"/><rect x="9" y="29" width="94" height="25" rx="3" class="paper"/><path d="m19 50 12-17m8 17 12-17m8 17 12-17m8 17 12-17" stroke="#ffe594" stroke-width="6"/>',
    pdca: '<path d="M20 47a36 36 0 0 1 62-22l7 9M73 31l16 3-1-17M92 54a36 36 0 0 1-62 22l-7-9m16 3-16-3 1 17" stroke-width="4"/><path d="m40 49 11 11 21-22" class="mark"/>',
    raci: '<rect x="14" y="15" width="84" height="70" rx="4" class="paper"/><path d="M14 32h84M14 50h84M14 68h84M35 15v70M56 15v70M77 15v70"/><path d="m40 41 4 4 7-8m11 22 4 4 7-8m9 22 4 4 7-8" class="mark"/>',
    cost: '<g class="paper"><ellipse cx="41" cy="25" rx="24" ry="10"/><path d="M17 25v45a24 10 0 0 0 48 0V25M17 40a24 10 0 0 0 48 0M17 55a24 10 0 0 0 48 0"/></g><circle cx="76" cy="64" r="23" class="glass"/><path class="mark" d="m66 51 10 11 10-11M67 63h18M67 70h18M76 62v16"/>',
    kpi: '<path d="M12 83h88M20 81V65h14v16m10 0V51h14v30m10 0V41h14v40" class="paper"/><path d="m13 49 25-18 18 6 33-23M73 13l16 1-3 15" class="mark"/>',
    msa: '<circle cx="56" cy="50" r="33" class="paper"/><circle cx="56" cy="50" r="20"/><path d="M12 50h88M56 8v84"/><path d="M47 41h.1M58 53h.1M64 43h.1M54 36h.1M48 57h.1" stroke="#ffe594" stroke-width="7"/>',
    plan: '<g class="paper"><rect x="10" y="17" width="34" height="28" rx="4"/><rect x="68" y="55" width="34" height="28" rx="4"/></g><path d="M44 31h42v14m-6-6 6 6 6-6M68 69H26V55m-6 6 6-6 6 6"/><path d="m18 31 6 6 10-12m43 44 6 6 10-12" class="mark"/>',
    csr: '<rect x="20" y="12" width="70" height="76" rx="5" class="paper"/><path d="M32 29h40M32 42h24M32 55h16M32 68h14"/><path class="gold" d="m78 43 7 14 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z"/>',
    audit:
      '<g transform="rotate(-8 52 50)"><rect x="22" y="15" width="56" height="72" rx="5" class="paper"/><rect x="36" y="10" width="28" height="12" rx="4" class="solid"/><path d="M32 34h34M32 45h19M32 56h12M32 67h9"/></g><circle cx="70" cy="59" r="23" class="glass"/><circle cx="70" cy="59" r="18" class="glow"/><path d="m87 76 14 14" stroke-width="8"/><path d="m60 59 7 7 13-14" class="mark"/>',
    checklist:
      '<g transform="rotate(7 59 55)"><rect x="35" y="11" width="58" height="74" rx="5" class="glass"/></g><g transform="rotate(-5 52 52)"><rect x="20" y="16" width="62" height="75" rx="5" class="paper"/><path d="M20 31h62M29 24h19M49 43h22M49 60h22M49 77h17"/><path d="m29 42 4 4 7-8m-11 21 4 4 7-8m-11 21 4 4 7-8" class="mark"/></g>',
    apqp: '<g transform="translate(0 3)"><rect x="12" y="14" width="88" height="65" rx="6" class="paper"/><path d="M12 30h88M31 9v10M81 9v10"/><path d="M33 30v49M56 30v49M79 30v49" stroke-dasharray="3 5" opacity=".52"/><path d="M23 41h23m-4 12h26M62 65h26" stroke-width="6"/><path d="M23 41h23M62 65h26" stroke="#ffe594" stroke-width="6"/><path d="m85 69 12 12-12 12-12-12z" class="gold"/></g>',
    ppap: '<g transform="rotate(-7 51 50)"><rect x="19" y="20" width="54" height="66" rx="4" class="glass"/><path d="M33 11h40l13 13v53H33z" class="paper"/><path d="M73 11v14h13M44 32h27M44 42h23M44 52h15M44 62h10"/></g><path d="m69 73-4 21 12-7 11 7-3-21" class="solid"/><circle cx="77" cy="63" r="19" class="glass"/><circle cx="77" cy="63" r="15" class="glow"/><path d="m69 63 6 6 11-13" class="mark"/>',
    analysis:
      '<path d="M13 15v69h88"/><path d="M23 83V46h13v37m8 0V23h13v60m8 0V40h13v43m8 0V60h10v23" class="paper"/><path d="M13 65 30 58 51 42 71 35 93 17" class="mark"/><circle cx="51" cy="42" r="4" class="gold"/><circle cx="93" cy="17" r="4" class="gold"/>',
    pareto:
      '<path d="M12 14v71h89"/><path d="M21 85V38h13v47m8 0V51h13v34m8 0V62h13v23m8 0V73h13v12" class="paper"/><path d="m26 49 22-19 21-8 21-4" class="mark"/><circle cx="26" cy="49" r="4" class="gold"/><circle cx="48" cy="30" r="4" class="gold"/><circle cx="69" cy="22" r="4" class="gold"/><circle cx="90" cy="18" r="4" class="gold"/>',
    spc: '<path d="M12 12v74h88M12 52h88"/><path d="M12 25h88M12 75h88" opacity=".7" stroke-dasharray="4 5"/><path d="m18 60 13-19 16 17 14-21 18 20 16-38" class="mark"/><circle cx="95" cy="19" r="5" class="gold"/><circle cx="47" cy="58" r="4" class="solid"/><circle cx="79" cy="57" r="4" class="solid"/>',
    inspection:
      '<g transform="rotate(-28 55 50)"><rect x="9" y="34" width="95" height="32" rx="4" class="paper"/><path d="M19 34v13m9-13v7m9-7v13m9-13v7m9-7v13m9-13v7m9-7v13m9-13v7m9-7v13M10 74v9m94-9v9"/><path d="M17 78h80m-74-4-6 4 6 4m68-8 6 4-6 4" class="mark"/></g>',
    gauge:
      '<circle cx="56" cy="49" r="38" class="paper"/><path d="M29 49a27 27 0 1 1 54 0M56 21v7m-21 3 5 5m37-5-5 5M43 70h26"/><path d="m56 51 18-19" class="mark"/><circle cx="56" cy="51" r="5" class="gold"/>',
    control:
      '<path d="m56 7 35 14v27c0 20-18 35-35 44-17-9-35-24-35-44V21z" class="paper"/><path d="m56 16 27 11v20c0 16-13 28-27 36-14-8-27-20-27-36V27z" opacity=".65"/><path d="m41 48 11 11 20-23" class="mark"/>',
    pfmea:
      '<rect x="18" y="11" width="77" height="77" rx="5" class="paper"/><path d="M44 11v77M69 11v77M18 37h77M18 62h77"/><path d="M44 11h25v26H44zM69 37h26v25H69z" class="glow"/><rect x="73" y="15" width="18" height="18" rx="3" class="gold"/><path d="M12 93 97 8" stroke-dasharray="3 5"/>',
    solving:
      '<circle cx="50" cy="54" r="36" class="paper"/><circle cx="50" cy="54" r="24"/><circle cx="50" cy="54" r="11"/><path d="M50 54 88 16" class="mark"/><path d="m78 26 1-11 12-9-1 11 11-1-10 11z" class="gold"/>',
    fishbone:
      '<path d="M9 51h77M17 18l23 33-23 33m31-66 23 33-23 33M20 32h7m23 0h8M20 70h7m23 0h8"/><path d="m83 37 21 14-21 14z" class="gold"/><circle cx="40" cy="51" r="4" class="solid"/><circle cx="71" cy="51" r="4" class="solid"/>',
    system:
      '<path d="M56 25Q35 12 12 20v59q23-8 44 5 21-13 44-5V20Q77 12 56 25v59" class="paper"/><path d="M22 34q12-3 24 2m-24 9q12-3 24 2m-24 9q12-3 24 2"/><path d="m67 47 8 8 15-18" class="mark"/>',
    team: '<circle cx="56" cy="22" r="13" class="paper"/><path d="M35 54q1-17 21-17t21 17z" class="paper"/><path d="M56 54v10M20 74v-9h72v9M56 64v10"/><rect x="9" y="74" width="22" height="15" rx="3" class="solid"/><rect x="45" y="74" width="22" height="15" rx="3" class="gold"/><rect x="81" y="74" width="22" height="15" rx="3" class="solid"/>',
  };
  function resourceCover(x, skill) {
    if (state.view === "list") return icon(x.icon);
    const tool = x.profile.tools[0];
    let figure = tool;
    if (
      ["check", "follow"].includes(tool) ||
      (tool === "audit" && x.kind === "模板")
    )
      figure = "checklist";
    if (tool === "pfmea" && x.profile.tools.includes("plan")) figure = "plan";
    if (tool === "8d" && x.kind === "模板") figure = "report";
    if (tool === "process") figure = "pdca";
    const drawing = Object.hasOwn(coverFigures, figure)
      ? coverFigures[figure]
      : Object.hasOwn(coverFigures, skill)
        ? coverFigures[skill]
        : coverFigures.system;
    return `<div class="art-code"><b>${esc(x.code)}</b><small>${esc(choice("skills", skill)?.label || x.kind)}</small></div>
      <svg class="tool-figure" viewBox="0 0 112 100" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
      <circle cx="56" cy="50" r="45" stroke-dasharray="2 5" stroke-width="1.2" opacity=".38"/>${drawing}</svg>`;
  }
  function card(x) {
    const isSaved = saved.has(x.id);
    const skill = x.profile.primarySkill;
    return (
      `<article class="resource-card" data-skill="${esc(skill)}" data-tool="${esc(x.profile.tools[0] || "")}" ${x.kind === "模板" ? "data-template" : ""}><span class="card-kind">` +
      esc(x.kind) +
      '</span><button type="button" class="bookmark-btn ' +
      (isSaved ? "saved" : "") +
      '" data-save="' +
      x.id +
      '" aria-label="' +
      (isSaved ? "取消收藏：" : "收藏：") +
      esc(x.title) +
      '" aria-pressed="' +
      isSaved +
      '">' +
      icon("bookmark") +
      '</button><div class="resource-art">' +
      resourceCover(x, skill) +
      '</div><div class="resource-body"><a href="#resource=' +
      x.id +
      '" class="resource-title">' +
      esc(x.title) +
      '</a><p class="resource-description">' +
      esc(x.text) +
      '</p><div class="resource-tags">' +
      x.tags.map((t) => '<span class="tag">' + esc(t) + "</span>").join("") +
      '</div><div class="resource-meta"><span>' +
      icon(x.kind === "模板" ? "download" : "book") +
      " " +
      (x.format
        ? esc(x.format) + " · v" + esc(x.version)
        : x.steps?.length
          ? x.steps.length + " 步速览"
          : "文字资料") +
      '</span><span class="read-link">' +
      (!signedIn() ? "查看摘要" : x.kind === "模板" ? "查看模板" : "阅读指南") +
      " " +
      icon("arrow-up-right") +
      "</span></div></div></article>"
    );
  }

  function choices(key) {
    return discovery?.[key] || [];
  }
  function choice(key, id) {
    return choices(key).find((x) => x.id === id);
  }
  function assigned(x, key) {
    return choices(key).filter((option) => x.profile[key].includes(option.id));
  }
  function normal(text) {
    return text
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\s-]+/g, "");
  }
  function makeIndex(x) {
    const names = ["roles", "tasks", "skills", "tools"].flatMap((k) =>
      assigned(x, k).flatMap((o) => [
        o.code,
        k === "tools" && o.id === "standards" ? null : o.label,
        o.title,
        ...(o.aliases || []),
      ]),
    );
    return [
      x.title,
      x.text,
      x.kind,
      x.code,
      x.fileName,
      ...x.tags,
      ...x.profile.aliases,
      ...catalogFinder.aliases(x.profile),
      ...names,
    ]
      .filter(Boolean)
      .map(normal);
  }
  function match(x, words) {
    return words.every((w) => x.search.some((term) => term.includes(w)));
  }
  function recommended(a, b) {
    const isComplaint = /^(客诉|客怨|客户投诉|客诉回复|回复客户投诉)$/.test(
      normal(searchPhrase()),
    );
    const task = choice(
      "tasks",
      state.task || (isComplaint ? "complaint" : ""),
    );
    if (task) {
      const priority = (x) =>
        x.id === task.primary ? 0 : x.kind === "模板" ? 1 : 2;
      return priority(a) - priority(b);
    }
    if (state.q) {
      const score = (x) =>
        (normal(x.title).includes(normal(searchPhrase())) ? 0 : 2) +
        (x.profile.tools.includes("aql") && /^(来料|进料)/.test(searchPhrase())
          ? -2
          : 0) +
        (x.kind === "模板" ? 0 : 1);
      return score(a) - score(b);
    }
    if (state.skill) {
      const delta =
        Number(b.profile.primarySkill === state.skill) -
        Number(a.profile.primarySkill === state.skill);
      if (delta) return delta;
    }
    if (state.role) {
      const ranking = choice("roles", state.role)?.priority || [];
      const priority = (x) => {
        const idx = ranking.findIndex((t) => related(x, "tools", t));
        return idx < 0 ? ranking.length : idx;
      };
      return priority(a) - priority(b);
    }
    return 0;
  }
  const levels = [
    null,
    ["○", "了解与配合"],
    ["◐", "工作中应用"],
    ["●", "核心掌握"],
  ];
  const related = (item, key, id) => item.profile[key]?.includes(id);
  const countFor = (key, id, pool = items) =>
    pool.filter((x) => related(x, key, id)).length;
  function showMatrix(params) {
    const roles = choices("roles"),
      skills = choices("skills");
    const active =
      params.get("skill") === "all"
        ? null
        : choice("skills", params.get("skill")) || skills[0];
    const role = choice("roles", params.get("role"));
    const panel = $("#matrix");
    const legend = [3, 2, 1]
      .map(
        (n) =>
          `<span><b class="level-${n}">${levels[n][0]}</b> ${levels[n][1]}</span>`,
      )
      .join("");
    const nav = [...skills, { id: "all", label: "全部工具" }]
      .map(
        (s) =>
          `<a href="#matrix?skill=${s.id}${role ? "&role=" + role.id : ""}" ${(active?.id || "all") === s.id ? 'aria-current="page"' : ""}>${esc(s.label)}</a>`,
      )
      .join("");
    function row(t) {
      const count = countFor("tools", t.id);
      return `<tr><th scope="row"><b>${esc(t.label)}</b>${count ? `<a href="#library?tool=${t.id}" aria-label="查看${esc(t.label)}的 ${count} 份资料">${count} 份资料 ${icon("chevron-right")}</a>` : ""}</th>
        <td class="use-cell">${esc(t.use)}</td>
        ${roles
          .map((r) => {
            const n = t.levels[r.id];
            return `<td class="rating level-${n} ${role === r ? "emphasis" : ""}" title="${esc(r.title)} · ${levels[n][1]}"><small>${esc(r.code)}</small><span aria-hidden="true">${levels[n][0]}</span><span class="sr-only">${levels[n][1]}</span></td>`;
          })
          .join("")}</tr>`;
    }
    panel.innerHTML = `<div class="section-heading"><div class="heading-title"><span class="section-symbol">${icon("grid")}</span><h2 id="matrixTitle">岗位能力矩阵</h2></div>
      <select id="studyRole" aria-label="选择要了解的岗位"><option value="">全部岗位</option>${roles.map((r) => `<option value="${r.id}" ${role === r ? "selected" : ""}>${esc(r.label)}</option>`).join("")}</select></div>
      ${role ? roleGuide(role) : ""}
      <div class="matrix-box"><nav class="matrix-tabs" aria-label="按能力查看工具">${nav}</nav>
      <div class="matrix-key"><div>${legend}</div><span>学习优先级供参考，请结合实际岗位职责调整。</span></div>
      <table aria-label="各岗位工具学习优先级"><thead><tr><th scope="col">工具方法</th><th scope="col">什么时候用</th>
      ${roles.map((r) => `<th scope="col" class="${role === r ? "emphasis" : ""}">${countFor("roles", r.id) ? `<a href="#library?role=${r.id}" title="${esc(r.title)}">${esc(r.code)}</a>` : esc(r.code)}</th>`).join("")}</tr></thead>
      ${(active ? [active] : skills)
        .map(
          (
            s,
          ) => `<tbody><tr class="skill-band"><th colspan="8" scope="rowgroup"><div>${esc(s.label)} · ${esc(s.goal)}<a href="#growth?skill=${s.id}">练习这项能力 ${icon("arrow-right")}</a></div></th></tr>
      ${choices("tools")
        .filter((t) => t.skill === s.id)
        .map(row)
        .join("")}</tbody>`,
        )
        .join("")}</table></div>`;
    $("#studyRole").onchange = (e) => {
      const params = new URLSearchParams({ skill: active?.id || "all" });
      if (e.target.value) params.set("role", e.target.value);
      navigate("#matrix?" + params);
    };
  }

  function roleGuide(role) {
    const pool = items.filter((x) => related(x, "roles", role.id));
    const suggested = role.priority
      .map((id) => choice("tools", id))
      .filter(Boolean);
    const groups = [3, 2]
      .map((n) => {
        const tools = suggested.filter((t) => t.levels[role.id] === n);
        if (!tools.length) return "";
        return `<div class="role-tools"><b>${levels[n][1]}</b><div>${tools
          .map((t) => {
            const count = countFor("tools", t.id, pool);
            return count
              ? `<a href="#library?role=${role.id}&tool=${t.id}">${esc(t.label)} <small>${count}</small></a>`
              : `<button type="button" class="explain-tool" data-explain="${t.id}" aria-expanded="false" aria-controls="roleTip">${esc(t.label)}</button>`;
          })
          .join("")}</div></div>`;
      })
      .join("");
    return `<div id="roleGuide"><div class="role-head"><h3><span>${esc(role.code)}</span>${esc(role.title)}</h3></div>
    <p>${esc(role.focus)}</p><div class="role-tools"><b>核心能力</b><p>${esc(role.abilities)}</p></div>${groups}<div id="roleTip" hidden></div></div>`;
  }

  function showFilters(matches) {
    const pool = matchingItems({ ignoreSkill: true, ignoreTool: true }).filter(
      (x) => state.kind === "全部" || x.kind === state.kind,
    );
    function options(key, current, all, source) {
      return (
        `<option value="">${all}</option>` +
        choices(key)
          .map((opt) => {
            const n = countFor(key, opt.id, source);
            return n || current === opt.id
              ? `<option value="${opt.id}" ${current === opt.id ? "selected" : ""}>${esc(opt.label)} (${n})</option>`
              : "";
          })
          .join("")
      );
    }
    for (const key of ["role", "task"]) {
      $("#" + key + "Select").value = state[key];
    }
    for (const button of $("#roleFilters").children) {
      const selected = state.role === button.dataset.role;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", selected);
    }
    $(".matrix-link").href = state.role
      ? "#matrix?role=" + state.role
      : "#matrix";
    const topicPool = matchingItems({ ignoreTopic: true }).filter(
      (x) => state.kind === "全部" || x.kind === state.kind,
    );
    function optionsWithCounts(key, labels, all, source, test) {
      const select = $("#" + key + "Select");
      select.replaceChildren();
      for (const label of labels) {
        const n =
          label === "全部"
            ? source.length
            : source.filter((x) => test(x, label)).length;
        if (label === "全部" || n || state[key] === label)
          select.add(
            new Option(label === "全部" ? all : label + " (" + n + ")", label),
          );
      }
      select.value = state[key];
    }
    optionsWithCounts(
      "kind",
      kinds,
      "全部类型",
      matches,
      (x, k) => x.kind === k,
    );
    optionsWithCounts("topic", topics, "全部主题", topicPool, (x, t) =>
      x.tags.includes(t),
    );
    $("#skillSelect").innerHTML = options(
      "skills",
      state.skill,
      "全部能力",
      pool,
    );
    $("#toolSelect").innerHTML = options(
      "tools",
      state.tool,
      "全部工具",
      pool.filter((x) => !state.skill || related(x, "skills", state.skill)),
    );
    for (const select of document.querySelectorAll(".refine-row select"))
      select.classList.toggle(
        "selected",
        !!select.value && select.value !== "全部",
      );
    const extraCount = [state.skill, state.tool, state.topic !== "全部"].filter(
      Boolean,
    ).length;
    $("#extraCount").textContent = extraCount ? "· " + extraCount : "";
    $("#extraFilters").classList.toggle("active", !!extraCount);
    const tool = choice("tools", state.tool) || searchedTool();
    const skill = choice("skills", state.skill || tool?.skill);
    const use = $("#toolUse");
    use.hidden = !skill;
    use.innerHTML = skill
      ? `<span><b>${esc(tool?.label || skill.label)}</b>　${esc(tool?.use || skill.goal)}</span><a href="#growth?skill=${skill.id}">能力自查 ${icon("arrow-right")}</a>`
      : "";
  }
  function showResources(title, resources) {
    if (!resources.length) return "";
    return `<h4>${title}</h4><div class="path-resources">${resources.map((x) => `<a href="#resource=${esc(x.id)}">${icon(x.kind === "模板" ? "file" : "book")}<span>${esc(x.title)}</span><small>${esc(x.kind)}</small>${icon("chevron-right")}</a>`).join("")}</div>`;
  }

  function initFilters() {
    for (const [key, group, label] of [
      ["role", "roles", "全部岗位"],
      ["task", "tasks", "全部场景"],
    ]) {
      const select = $("#" + key + "Select");
      const options = [
        { id: "", label },
        ...choices(group).filter((o) => countFor(group, o.id)),
      ];
      select.replaceChildren(...options.map((o) => new Option(o.label, o.id)));
      if (key === "role")
        $("#roleFilters").innerHTML = options
          .map(
            (o) =>
              `<button type="button" data-role="${esc(o.id)}">${esc(o.label)}</button>`,
          )
          .join("");
    }
  }

  function updateStudyCount() {
    $("#growthLink").innerHTML =
      "案例练习<span> " +
      completed.size +
      "/" +
      choices("skills").length +
      "</span>";
  }
  function showGrowth(id) {
    const steps = choices("skills");
    if (!steps.length) return;
    const current =
      choice("skills", id) ||
      steps.find((x) => !completed.has(x.id)) ||
      steps[0];
    const i = steps.indexOf(current),
      next = steps[i + 1];
    const material = items
      .filter((x) => x.profile.skills.includes(current.id))
      .sort((a, b) => Number(b.kind === "模板") - Number(a.kind === "模板"));
    const primary = material.filter(
      (x) => x.profile.primarySkill === current.id,
    );
    const extra = material.filter((x) => x.profile.primarySkill !== current.id);
    const tools = choices("tools").filter((t) => t.skill === current.id);
    const growth = $("#growth");
    const number = (n) => String(n + 1).padStart(2, "0");
    const stepLinks = steps
      .map(
        (x, n) =>
          `<a href="#growth?skill=${x.id}" ${x === current ? 'aria-current="step"' : ""}><i class="${completed.has(x.id) ? "done" : ""}">${completed.has(x.id) ? '<span class="sr-only">已掌握</span>' + icon("check-circle") : number(n)}</i><span>${esc(x.label)}<small>${esc(x.goal)}</small></span></a>`,
      )
      .join("");
    growth.innerHTML = `<div class="section-heading"><div class="heading-title"><span class="section-symbol">${icon("trending")}</span><h2 id="growthTitle">质检员 → 质量工程师</h2></div></div>
   <div class="path-box">
    <div class="path-steps"><div class="path-progress" role="status">已掌握 ${completed.size} / ${steps.length} 项<progress aria-label="能力自查进度" value="${completed.size}" max="${steps.length}"></progress></div>
    <nav aria-label="选择练习能力">${stepLinks}</nav></div>
    <article class="path-lesson"><div class="path-case">现场案例 · 零件孔径超差 <span>${number(i)} / ${number(steps.length - 1)}　${esc(current.label)}</span></div>
     <h3>${esc(current.question)}</h3><p>${esc(current.practice)}</p>
     <div class="path-outcome"><h4>${icon("clipboard")} 能独立交付什么？</h4><p>${esc(current.outcome)}</p></div>
     <div class="lesson-tools"><h4>工具怎么选</h4><dl>${tools.map((t) => `<div><dt>${esc(t.label)}</dt><dd>${esc(t.use)}</dd></div>`).join("")}</dl>
      <a href="#matrix?skill=${current.id}">对照各岗位学习重点 ${icon("arrow-right")}</a></div>
     ${showResources("配套资料", primary)}${showResources("辅助参考", extra)}
     ${material.length ? "" : "<p>此项暂无配套资料，可先按案例练习。</p>"}
     <div class="path-actions"><button class="primary-btn" type="button" data-complete="${current.id}" aria-pressed="${completed.has(current.id)}">${icon("check-circle")} ${completed.has(current.id) ? "已掌握 · 撤销" : "我能独立完成"}</button>${next ? `<a class="text-link" href="#growth?skill=${next.id}">下一项 · ${esc(next.label)} ${icon("arrow-right")}</a>` : `<a class="text-link" href="#library">回到资料库 ${icon("arrow-right")}</a>`}</div>
     <small>掌握标记随账号保存在服务器。撤销会清除这项的当前等级，已保存的历史自评仍保留。 <a href="#center" class="text-link">查看我的成长</a></small>
    </article></div>`;
    const hash = "#growth?skill=" + current.id;
    if (location.hash !== hash) history.replaceState(history.state, "", hash);
  }
  async function markSkill(btn) {
    const id = btn.dataset.complete,
      wasCompleted = completed.has(id),
      session = generation;
    btn.disabled = true;
    try {
      await window.LibraryAccount.request("/api/progress/" + id, {
        method: wasCompleted ? "DELETE" : "PUT",
      });
      if (session !== generation) return;
      center.mark(id, !wasCompleted);
      if (wasCompleted) completed.delete(id);
      else completed.add(id);
      if (study.open) updateStudyCount();
      if (study.open && !$("#growth").hidden) {
        const active = $("[data-complete]").dataset.complete;
        showGrowth(active);
        if (active === id) $("[data-complete]").focus({ preventScroll: true });
      }
      toast(wasCompleted ? "已撤销掌握标记" : "已保存到当前账号");
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false;
    }
  }

  function searchPhrase() {
    return catalogFinder.phrase(state.q);
  }
  function searchedTool() {
    if (!state.q || state.savedOnly || state.skill || state.tool) return;
    const term = normal(searchPhrase());
    if (term.length < 2) return;
    const tools = choices("tools");
    return (
      tools.find((t) =>
        [t.label, ...t.aliases].some((v) => normal(v) === term),
      ) || tools.find((t) => normal(t.label).startsWith(term))
    );
  }
  function matchingItems({
    ignoreSkill = false,
    ignoreTool = false,
    ignoreTopic = false,
  } = {}) {
    const words = catalogFinder
      .words(searchPhrase())
      .map(normal)
      .filter(Boolean);
    return items.filter(
      (x) =>
        (ignoreTopic ||
          state.topic === "全部" ||
          x.tags.includes(state.topic)) &&
        (!state.savedOnly || saved.has(x.id)) &&
        (!state.role || x.profile.roles.includes(state.role)) &&
        (!state.task || x.profile.tasks.includes(state.task)) &&
        (ignoreSkill || !state.skill || related(x, "skills", state.skill)) &&
        (ignoreTool || !state.tool || related(x, "tools", state.tool)) &&
        match(x, words),
    );
  }
  function filtered(matches) {
    const list = matches.filter(
      (x) => state.kind === "全部" || x.kind === state.kind,
    );
    if (state.sort === "recommended") list.sort(recommended);
    if (state.sort === "name")
      list.sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
    if (state.sort === "type")
      list.sort(
        (a, b) =>
          a.kind.localeCompare(b.kind, "zh-CN") ||
          a.title.localeCompare(b.title, "zh-CN"),
      );
    if (state.sort === "latest")
      list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (state.sort === "downloads")
      list.sort((a, b) => b.downloads - a.downloads);
    return list;
  }
  const conditionToggle = $("#conditionToggle");
  function toggleConditions(open) {
    conditionToggle.setAttribute("aria-expanded", String(open));
  }
  conditionToggle.onclick = () =>
    toggleConditions(conditionToggle.getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", (event) => {
    const path = event.composedPath();
    if (!path.includes(conditionToggle) && !path.includes($("#activeFilters")))
      toggleConditions(false);
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      conditionToggle.getAttribute("aria-expanded") === "true"
    ) {
      toggleConditions(false);
      conditionToggle.focus({ preventScroll: true });
    }
  });
  function showConditions(count) {
    const conditions = [
      ["q", state.q],
      ["role", choice("roles", state.role)?.label],
      ["task", choice("tasks", state.task)?.label],
      ["kind", state.kind !== "全部" && state.kind],
      ["skill", choice("skills", state.skill)?.label],
      ["tool", choice("tools", state.tool)?.label],
      ["topic", state.topic !== "全部" && state.topic],
      ["savedOnly", state.savedOnly && "我的收藏"],
    ].filter(([, label]) => label);
    $("#resultCount").innerHTML =
      (conditions.length ? "" : "全部资料 · ") +
      "共 <strong>" +
      count +
      "</strong> 份";
    const filters = $("#activeFilters");
    filters.hidden = !conditions.length;
    conditionToggle.classList.toggle("multiple", conditions.length > 1);
    conditionToggle.querySelector("span").textContent =
      "已选 " + conditions.length + " 项";
    if (conditions.length <= 1) toggleConditions(false);
    filters.innerHTML = conditions
      .map(
        ([key, label]) =>
          '<button type="button" data-clear="' +
          key +
          '" aria-label="移除' +
          esc(label) +
          '" title="移除' +
          esc(label) +
          '"><span>' +
          esc(label) +
          "</span>" +
          icon("x") +
          "</button>",
      )
      .join("");
  }
  $("#activeFilters").addEventListener("click", (event) => {
    const button = event.target.closest("[data-clear]");
    if (!button) return;
    clearTimeout(searchTimer);
    const key = button.dataset.clear;
    state[key] =
      key === "savedOnly"
        ? false
        : ["topic", "kind"].includes(key)
          ? "全部"
          : "";
    if (key === "q") $("#searchInput").value = "";
    state.page = 1;
    render();
    writeState();
    ($("#activeFilters button") || $("#resultCount")).focus({
      preventScroll: true,
    });
  });
  function render(append = false) {
    const matches = matchingItems();
    showFilters(matches);
    const list = filtered(matches),
      pages = Math.max(1, Math.ceil(list.length / pageSize));
    state.page = Math.min(Math.max(1, state.page), pages);
    const end = Math.min(state.page * pageSize, list.length);
    const grid = $("#libraryGrid");
    if (!append) grid.replaceChildren();
    grid.insertAdjacentHTML(
      "beforeend",
      list.slice(grid.childElementCount, end).map(card).join(""),
    );
    grid.classList.toggle("list-view", state.view === "list");
    $("#totalCount").textContent = items.length + " 份";
    showConditions(list.length);
    const hint =
      !list.length &&
      searchedTool() &&
      !state.role &&
      !state.task &&
      state.kind === "全部" &&
      state.topic === "全部";
    $("#emptyState").hidden = list.length > 0 || !!hint;
    if (hint)
      $("#toolUse").insertAdjacentHTML(
        "beforeend",
        '<span class="no-material">当前条件下暂无配套文件，可先查看这项能力的现场练习。</span>',
      );
    $("#emptyMessage").textContent =
      state.savedOnly && saved.size === 0
        ? "点击资料旁的书签，将常用资料收藏到这里。"
        : state.q &&
            items.some((x) =>
              match(x, catalogFinder.words(searchPhrase()).map(normal)),
            )
          ? "其他分类里有匹配资料，试试移除上方的一项筛选条件。"
          : state.q
            ? "试试更短的关键词，例如来料抽检、客诉或 PPAP。"
            : "试试移除上方的一项筛选条件。";
    $("#pageSummary").textContent = `已显示 ${end} / ${list.length} 份资料`;
    $("#loadMore").hidden = end >= list.length;
    $("#savedFilter").classList.toggle("active", state.savedOnly);
    $("#savedFilter").setAttribute("aria-pressed", state.savedOnly);
    $("#gridView").classList.toggle("active", state.view === "grid");
    $("#gridView").setAttribute("aria-pressed", state.view === "grid");
    $("#listView").classList.toggle("active", state.view === "list");
    $("#listView").setAttribute("aria-pressed", state.view === "list");
    $("#sortSelect").value = state.sort;
    updateSaved();
  }
  function updateSaved() {
    $("#savedCount").textContent = saved.size;
    $(".save-dot").hidden = saved.size === 0;
    document.querySelectorAll("[data-save]").forEach((b) => {
      const active = saved.has(b.dataset.save);
      b.classList.toggle("saved", active);
      b.setAttribute("aria-pressed", active);
      const x = items.find((x) => x.id === b.dataset.save);
      if (!x) return;
      if (b.closest("#detailDialog"))
        b.lastChild.textContent = active ? " 已收藏" : " 收藏";
      b.setAttribute(
        "aria-label",
        (active ? "取消收藏：" : "收藏：") + x.title,
      );
    });
  }
  function libraryHash() {
    const p = new URLSearchParams();
    if (state.q) p.set("q", state.q);
    if (state.kind !== "全部") p.set("kind", state.kind);
    if (state.topic !== "全部") p.set("topic", state.topic);
    if (state.role) p.set("role", state.role);
    if (state.task) p.set("task", state.task);
    if (state.skill) p.set("skill", state.skill);
    if (state.tool) p.set("tool", state.tool);
    if (state.savedOnly) p.set("saved", "1");
    if (state.page > 1) p.set("page", state.page);
    if (state.sort !== "recommended") p.set("sort", state.sort);
    return "#library" + (p.size ? "?" + p : "");
  }
  function navActive(name) {
    document.querySelectorAll("[data-nav]").forEach((a) => {
      const active = a.dataset.nav === name;
      a.classList.toggle("active", active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }
  function writeState() {
    history.replaceState(null, "", libraryHash());
    navActive(state.kind === "模板" ? "templates" : "library");
  }
  function revealLibrary() {
    const target = discovery ? $("#library") : $("#libraryGate");
    const top = target.getBoundingClientRect().top;
    // Leave room for two list rows below the filters on explicit navigation.
    const visibleUntil = discovery
      ? $("#libraryGrid").getBoundingClientRect().top + 190
      : top + 155;
    if (top < $("#topbar").offsetHeight || visibleUntil > innerHeight)
      target.scrollIntoView({ behavior: "instant", block: "start" });
  }
  function resetState() {
    clearTimeout(searchTimer);
    Object.assign(state, {
      q: "",
      kind: "全部",
      topic: "全部",
      role: "",
      task: "",
      skill: "",
      tool: "",
      savedOnly: false,
      page: 1,
      sort: "recommended",
    });
    $("#searchInput").value = "";
  }
  function reset() {
    resetState();
    render();
    writeState();
  }
  async function toggleSave(id) {
    if (!signedIn()) return window.LibraryAccount.open();
    const active = saved.has(id),
      session = generation;
    try {
      await window.LibraryAccount.request(
        "/api/favorites/" + encodeURIComponent(id),
        { method: active ? "DELETE" : "PUT" },
      );
      if (session !== generation) return;
      active ? saved.delete(id) : saved.add(id);
      desk.favorite(id);
      if (state.savedOnly) render();
      else updateSaved();
      toast(active ? "已取消收藏" : "已加入我的收藏，已同步到账号");
    } catch (e) {
      toast(e.message);
    }
  }
  function showDialog(html, reader = false) {
    dialog.classList.toggle("reader", reader);
    $("#readerBack").hidden = !reader || !(history.state?.depth > 1);
    $("#readerLabel").textContent = reader
      ? signedIn()
        ? "资料详情"
        : "资料摘要"
      : "站点信息";
    $("#dialogContent").innerHTML = html;
    hydrate($("#dialogContent"));
    if (!dialog.open) dialog.showModal();
    else $("#dialogClose").focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }
  function openResource(id, resume) {
    if (!discovery) return;
    const x = items.find((x) => x.id === id);
    if (!x) {
      toast("资料不存在或暂未发布");
      dismiss(dialog);
      return;
    }
    const steps = (x.steps || [])
      .map(
        ([title, text], i) =>
          "<li><span>" +
          String(i + 1).padStart(2, "0") +
          "</span><div><h4>" +
          esc(title) +
          "</h4><p>" +
          esc(text) +
          "</p></div></li>",
      )
      .join("");
    const size = x.fileSize
      ? x.fileSize > 1048576
        ? (x.fileSize / 1048576).toFixed(1) + " MB"
        : Math.ceil(x.fileSize / 1024) + " KB"
      : "";
    const attachment = x.file
      ? '<div class="attachment-info">' +
        icon("file") +
        "<div><b>" +
        esc(x.fileName || "资料附件") +
        "</b><small>" +
        esc(x.format || "") +
        " · " +
        size +
        " · 版本 " +
        esc(x.version || "1.0") +
        "</small></div></div>"
      : "";
    const relatedItems = catalogFinder.companions(x, items);
    const companions = relatedItems.length
      ? '<section class="companions">' +
        showResources("配套资料", relatedItems) +
        "</section>"
      : "";
    const guest = !signedIn();
    const summary = guest
      ? '<div class="summary-note">' +
        icon("book") +
        "<div><b>" +
        (x.format ? esc(x.format) + " 附件 · v" + esc(x.version) : "阅读全文") +
        "</b><p>" +
        (x.format
          ? "登录后可查看完整说明和下载附件。"
          : "登录后可继续阅读完整内容。") +
        "</p></div></div>"
      : "";
    showDialog(
      '<div class="detail-header"><div class="detail-category">' +
        esc(x.kind) +
        " / " +
        esc(x.english) +
        '</div><h2 id="detailTitle">' +
        esc(x.title) +
        "</h2><p>" +
        esc(x.text) +
        '</p><div class="detail-meta">' +
        [
          ...new Set(
            [
              choice("skills", x.profile.primarySkill)?.label,
              ...assigned(x, "tools").map((t) => t.label),
              ...x.tags,
            ].filter(Boolean),
          ),
        ]
          .map((t) => '<span class="tag">' + esc(t) + "</span>")
          .join("") +
        '</div></div><div class="detail-main">' +
        (x.content
          ? '<div class="resource-content">' +
            esc(x.content).replace(/\n/g, "<br>") +
            "</div>"
          : "") +
        (steps
          ? '<h3>阅读与使用指南</h3><ol class="detail-steps">' + steps + "</ol>"
          : "") +
        (x.tip ? '<div class="detail-tip">' + esc(x.tip) + "</div>" : "") +
        attachment +
        summary +
        (x.preview
          ? '<details class="file-preview"><summary>在线预览附件</summary><a class="preview-tab" target="_blank" rel="noopener" href="' +
            x.preview +
            '">新窗口打开 ↗</a><iframe title="资料附件预览"></iframe></details>'
          : "") +
        companions +
        '<p class="detail-footnote">资料用于学习与工作参考，正式执行请以标准原文及组织受控文件为准。</p></div>' +
        '<div class="detail-actions">' +
        (guest
          ? '<button type="button" class="primary-btn" data-account>' +
            icon(x.format ? "download" : "book") +
            (x.format ? " 登录查看与下载" : " 登录阅读全文") +
            "</button>"
          : x.file
            ? '<a class="primary-btn" href="' +
              esc(x.file) +
              '" data-download="' +
              esc(x.id) +
              '" download>' +
              icon("download") +
              " 下载资料 · " +
              esc(x.format || "附件") +
              "</a>"
            : "") +
        (guest
          ? ""
          : '<button type="button" class="secondary-btn" data-save="' +
            x.id +
            '" aria-pressed="' +
            saved.has(x.id) +
            '">' +
            icon("bookmark") +
            (saved.has(x.id) ? " 已收藏" : " 收藏") +
            "</button>") +
        '<button type="button" class="secondary-btn" aria-label="复制分享链接" title="复制分享链接" data-copy="' +
        x.id +
        '">' +
        icon("copy") +
        " 分享链接</button>" +
        (guest
          ? ""
          : '<button type="button" class="secondary-btn" id="printDetail">' +
            icon("printer") +
            " 打印</button>") +
        "</div>",
      true,
    );
    if (!guest) desk.read(x, resume);
    const preview = $(".file-preview");
    if (preview)
      preview.addEventListener(
        "toggle",
        () => {
          if (preview.open) preview.querySelector("iframe").src = x.preview;
        },
        { once: true },
      );
  }
  // Intercept local links before a browser fragment jump. Replace tab changes
  // in a study window, so a single Back always returns to its opener.
  function needsAccount(hash) {
    return (
      /^#(growth|matrix|center|desk)(?:[?]|$)/.test(hash) ||
      (hash.startsWith("#library?") &&
        new URLSearchParams(hash.slice(9)).get("saved") === "1")
    );
  }
  function navigate(hash, resume = false) {
    clearTimeout(searchTimer);
    const layer = hash.startsWith("#resource=")
      ? "detail"
      : /^#(matrix|growth|center|desk)(?:[?]|$)/.test(hash)
        ? "study"
        : null;
    if (!signedIn() && needsAccount(hash)) {
      const previous = location.hash;
      history.replaceState(null, "", hash);
      window.LibraryAccount?.open();
      $("#accountDialog")?.addEventListener(
        "close",
        () => {
          if (!window.LibraryAccount?.user)
            history.replaceState(
              null,
              "",
              previous || location.pathname + location.search,
            );
        },
        { once: true },
      );
      return;
    }
    const parent = location.hash || "#home";
    if (layer === "detail" && dialog.open && parent.startsWith("#resource=")) {
      if (hash === parent) return;
      // A shared URL may be the first entry in the tab. Keep Close inside the site.
      if (history.state?.layer !== "detail") {
        const base = libraryHash();
        history.replaceState({ y: scrollY }, "", base);
        history.pushState({ layer, parent: base }, "", parent);
      }
      const entry = history.state;
      history.replaceState(
        { ...entry, readerY: dialog.scrollTop, next: hash },
        "",
      );
      history.pushState(
        { layer, parent: entry.parent, depth: (entry.depth || 1) + 1 },
        "",
        hash,
      );
    } else if (study.open && layer !== "detail") {
      history.replaceState(layer ? history.state : null, "", hash);
    } else if (hash !== parent) {
      history.replaceState({ ...history.state, y: scrollY }, "");
      history.pushState(
        layer && discovery ? { layer, parent } : null,
        "",
        hash,
      );
    }
    route(false, false, resume);
  }
  function dismiss(panel) {
    if (panel === dialog) desk.finishReading();
    const layer = panel === study ? "study" : "detail";
    if (history.state?.layer === layer) {
      history.go(-(history.state.depth || 1));
      return;
    }
    // A shared, directly opened URL has no in-site history entry to go back to.
    if (
      panel === study ||
      (location.hash.startsWith("#resource=") && layer === "detail")
    )
      history.replaceState(null, "", libraryHash());
    panel.close();
  }
  for (const panel of [dialog, study]) {
    panel.addEventListener("cancel", (e) => {
      e.preventDefault();
      dismiss(panel);
    });
    panel.addEventListener("click", (e) => {
      if (e.target !== panel) return;
      const r = panel.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dismiss(panel);
    });
  }
  dialog.addEventListener("close", () => {
    if (!dialog.open) {
      desk.readerClosed();
      $("#dialogContent").replaceChildren();
    }
  });
  $("#dialogClose").onclick = () => dismiss(dialog);
  $("#readerBack").onclick = () => history.back();
  $("#closeStudy").onclick = () => dismiss(study);

  const desk = window.createPersonalDesk({
    root: $("#desk"),
    reader: dialog,
    esc,
    icon,
    context: () => ({ items, saved, completed, discovery }),
  });
  const center = window.createGrowthCenter({
    root: $("#center"),
    esc,
    icon,
    context: () => ({ steps: choices("skills"), items }),
    onLevels: (levels) => {
      completed.clear();
      for (const { id } of choices("skills"))
        if (levels[id] >= 3) completed.add(id);
      updateStudyCount();
    },
  });
  study.addEventListener("close", () => {
    if (!study.open) center.close();
  });
  function displayStudy(raw) {
    const params = new URLSearchParams(raw.split("?")[1]);
    const section = raw.startsWith("#desk")
      ? $("#desk")
      : raw.startsWith("#center")
        ? $("#center")
        : raw.startsWith("#matrix")
          ? $("#matrix")
          : $("#growth");
    const matrix = section === $("#matrix");
    const switching = !study.open || section.hidden;
    if (
      !switching &&
      ["center", "desk"].includes(section.id) &&
      section.childElementCount
    )
      return;
    const formerTab = study.querySelector(":focus");
    const sameTabRow = formerTab?.closest(".matrix-tabs, .path-steps nav");
    const rolePicker = formerTab?.id === "studyRole";
    $("#matrix").hidden = !matrix;
    $("#growth").hidden = section !== $("#growth");
    $("#desk").hidden = section !== $("#desk");
    $("#center").hidden = section !== $("#center");
    $("#matrixLink").href = $(".matrix-link").getAttribute("href");
    updateStudyCount();
    for (const a of study.querySelectorAll(".study-head a"))
      if (a.id === section.id + "Link") a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    if (section === $("#desk")) desk.open();
    else if (section === $("#center")) center.open();
    else if (matrix) showMatrix(params);
    else showGrowth(params.get("skill"));
    if (!study.open) {
      study.dataset.parent = history.state?.parent || "";
      study.showModal();
    }
    if (switching || (!sameTabRow && !rolePicker))
      $(".study-body").scrollTop = 0;
    if (sameTabRow)
      section.querySelector("[aria-current]")?.focus({ preventScroll: true });
    if (rolePicker && matrix) $("#studyRole").focus({ preventScroll: true });
  }
  function route(initial = false, restoring = false, resume = false) {
    clearTimeout(searchTimer);
    const raw = location.hash || "#home";
    const y = restoring ? history.state?.y : undefined;
    let h;
    try {
      h = decodeURIComponent(raw);
    } catch {
      h = "#home";
    }
    if (!signedIn() && needsAccount(raw)) {
      history.replaceState(null, "", "#home");
      navigate(raw);
      return;
    }
    if (h.startsWith("#resource=")) {
      dialog.dataset.parent = history.state?.parent || "";
      openResource(h.slice(10), resume);
      if (restoring && Number.isFinite(history.state?.readerY)) {
        dialog.scrollTop = history.state.readerY;
        const next = [...dialog.querySelectorAll(".companions a")].find(
          (a) => a.hash === history.state.next,
        );
        next?.focus({ preventScroll: true });
      }
      return;
    }
    const inStudy = /^#(growth|matrix|center|desk)(?:[?]|$)/.test(h);
    // Preserve the actual DOM, focus, and both scroll positions on dismissal.
    for (const panel of [dialog, study]) {
      if (!panel.open || (panel === study && inStudy)) continue;
      panel.close();
      if (restoring && panel.dataset.parent === raw && (!inStudy || study.open))
        return;
    }
    if (inStudy) {
      if (discovery && signedIn()) displayStudy(raw);
      else if (!window.LibraryAccount?.user && !initial)
        window.LibraryAccount?.open();
      return;
    }
    if (h === "#home" || h === "#about") {
      navActive(h.slice(1));
      if (Number.isFinite(y)) window.scrollTo({ top: y, behavior: "instant" });
      else if (!initial || h === "#about")
        $(h).scrollIntoView({ behavior: "instant" });
      return;
    }
    if (h === "#methods" || h === "#templates" || h.startsWith("#category=")) {
      resetState();
      state.kind =
        h === "#methods" ? "方法卡" : h === "#templates" ? "模板" : h.slice(10);
      if (!kinds.includes(state.kind)) state.kind = "全部";
    } else if (h.startsWith("#library")) {
      const p = new URLSearchParams(raw.split("?")[1] || "");
      state.q = (p.get("q") || "").slice(0, 100);
      state.role = choice("roles", p.get("role"))?.id || "";
      state.task = choice("tasks", p.get("task"))?.id || "";
      state.skill = choice("skills", p.get("skill"))?.id || "";
      state.tool = choice("tools", p.get("tool"))?.id || "";
      state.kind = kinds.includes(p.get("kind")) ? p.get("kind") : "全部";
      state.topic = topics.includes(p.get("topic")) ? p.get("topic") : "全部";
      state.savedOnly = p.get("saved") === "1";
      state.page = Math.max(1, parseInt(p.get("page"), 10) || 1);
      state.sort =
        (signedIn() || p.get("sort") !== "downloads") &&
        ["name", "type", "latest", "downloads"].includes(p.get("sort"))
          ? p.get("sort")
          : "recommended";
      $("#searchInput").value = state.q;
    } else return;
    if (discovery) {
      render();
      writeState();
    }
    if (Number.isFinite(y)) window.scrollTo({ top: y, behavior: "instant" });
    else revealLibrary();
  }
  function showHelp() {
    showDialog(
      '<div class="info-content"><div class="detail-category">PERSONAL LIBRARY / GUIDE</div><h2 id="detailTitle">欢迎来到我的资料库</h2><h3>访客与会员</h3><p>无需登录即可搜索、筛选和查看已发布资料的摘要与配套资料。登录后可阅读全文、预览支持的附件并下载。用户名用于登录，昵称用于展示。忘记密码时可联系站长协助重置。</p><h3>找到你需要的内容</h3><p>首页可选工作场景，或搜索“客诉”“漏检”“量具不准”。选择岗位就能筛选资料，点击岗位指南可查看核心能力、常用工具和六个岗位的学习重点。资料库可按岗位、能力、工具、分类和主题组合筛选，支持多种排序和两种视图。点击已选条件上的 × 可单独移除条件。按 / 可聚焦搜索框。</p><h3>成长中心</h3><p>在“我的成长”中评估六项能力，保存后可查看历史、导出和清空记录。用右上角的调色盘切换配色、明暗及卡片风格。</p><p>在“质检员 → 质量工程师”中选择一项练习，对照交付成果自查。进度随账号保存，点击已掌握可以撤销。</p><h3>收藏与下载</h3><p>点击书签即可收藏，收藏随账号保存。XLSX 可切换工作表预览，PDF、图片、文本和 CSV 也可在线查看。其他 Office 文件和 ZIP 请下载后打开。</p><h3>个人工作台</h3><p>登录后点击昵称，打开个人工作台。可继续阅读、重新下载、查看收藏更新、选择学习岗位或查看最近六次自评的变化。在记录设置中可暂停记录或清空本机历史。</p><h3>个人设置</h3><p>点击右上角昵称可修改显示名称和密码、查看收藏或退出登录。</p></div>',
    );
  }
  document.addEventListener("click", async (e) => {
    const mark = e.target.closest("[data-complete]");
    if (mark) return markSkill(mark);
    const explain = e.target.closest("[data-explain]");
    if (explain) {
      const tip = $("#roleTip"),
        t = choice("tools", explain.dataset.explain);
      const open = explain.getAttribute("aria-expanded") === "false";
      document
        .querySelectorAll("[data-explain]")
        .forEach((b) =>
          b.setAttribute("aria-expanded", String(b === explain && open)),
        );
      tip.hidden = !open;
      tip.innerHTML = open
        ? `<b>${esc(t.label)}</b>　${esc(t.use)} <a href="#growth?skill=${t.skill}">练习这项能力 ${icon("arrow-right")}</a>`
        : "";
      return;
    }
    const role = e.target.closest("[data-role]");
    if (role) {
      selectFilter("role", role.dataset.role);
      return;
    }
    const save = e.target.closest("[data-save]");
    if (save) {
      toggleSave(save.dataset.save);
      return;
    }
    const query = e.target.closest("[data-query]");
    if (query) {
      navigate("#library?q=" + encodeURIComponent(query.dataset.query));
      return;
    }
    const copy = e.target.closest("[data-copy]");
    if (copy) {
      const url = new URL(location.href);
      url.hash = "resource=" + copy.dataset.copy;
      try {
        await navigator.clipboard.writeText(url.href);
        toast("资料链接已复制");
      } catch {
        const area = document.createElement("textarea");
        area.value = url.href;
        dialog.append(area);
        area.select();
        let ok = false;
        try {
          ok = document.execCommand("copy");
        } catch {}
        area.remove();
        toast(ok ? "资料链接已复制" : "请从地址栏复制当前资料链接");
      }
      return;
    }
    const link = e.target.closest('a[href^="#"]');
    if (
      link &&
      !e.defaultPrevented &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.shiftKey &&
      !e.altKey &&
      e.button === 0
    ) {
      e.preventDefault();
      if (!$("#mobileNav").hidden) {
        $("#menuToggle").click();
        $("#menuToggle").focus({ preventScroll: true });
      }
      navigate(link.getAttribute("href"), link.hasAttribute("data-resume"));
    }
    if (e.target.closest("#printDetail")) window.print();
  });
  const extraFilters = $("#extraFilters");
  function finishFilter() {
    extraFilters.open = false;
    extraFilters.querySelector("summary").focus({ preventScroll: true });
  }
  $("#finishFilter").onclick = finishFilter;
  document.addEventListener("click", (e) => {
    if (extraFilters.open && !extraFilters.contains(e.target))
      extraFilters.open = false;
  });
  extraFilters.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && extraFilters.open) finishFilter();
  });
  function selectFilter(key, value) {
    clearTimeout(searchTimer);
    state.q = $("#searchInput").value.trim();
    state[key] = value;
    // Keep independent choices until explicitly removed with their chip.
    state.page = 1;
    render();
    writeState();
  }
  for (const key of ["role", "task", "kind", "skill", "tool", "topic"])
    $("#" + key + "Select").onchange = (e) => selectFilter(key, e.target.value);
  $("#loadMore").onclick = () => {
    const shown = $("#libraryGrid").childElementCount;
    state.page++;
    render(true);
    writeState();
    $("#libraryGrid")
      .children[shown]?.querySelector(".resource-title")
      ?.focus({ preventScroll: true });
  };
  $("#searchInput").addEventListener("input", () => {
    if (!discovery) return;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.q = $("#searchInput").value.trim();
      state.page = 1;
      render();
      writeState();
    }, 130);
  });
  $("#searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    clearTimeout(searchTimer);
    if (!discovery) {
      navigate(
        "#library?q=" + encodeURIComponent($("#searchInput").value.trim()),
      );
      return;
    }
    state.q = $("#searchInput").value.trim();
    state.page = 1;
    render();
    writeState();
    revealLibrary();
  });
  $("#sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    state.page = 1;
    render();
    writeState();
  });
  $("#resetFilters").onclick = reset;
  $("#emptyReset").onclick = reset;
  $("#savedFilter").onclick = () => {
    if (!signedIn()) return navigate("#library?saved=1");
    state.savedOnly = !state.savedOnly;
    state.page = 1;
    render();
    writeState();
  };
  $("#savedNav").onclick = () => navigate("#library?saved=1");
  $("#gridView").onclick = () => {
    state.view = "grid";
    persist("qw-catalog-view", "grid");
    render();
  };
  $("#listView").onclick = () => {
    state.view = "list";
    persist("qw-catalog-view", "list");
    render();
  };
  $("#menuToggle").onclick = () => {
    const open = $("#mobileNav").hidden;
    $("#mobileNav").hidden = !open;
    $("#menuToggle").setAttribute("aria-expanded", open);
    $("#menuToggle").setAttribute(
      "aria-label",
      open ? "关闭导航菜单" : "打开导航菜单",
    );
    $("#topbar").classList.toggle("menu-open", open);
  };
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "/" &&
      !$("dialog[open]") &&
      !e.ctrlKey &&
      !e.metaKey &&
      !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) &&
      !document.activeElement.isContentEditable
    ) {
      e.preventDefault();
      $("#searchInput").focus({ preventScroll: true });
      $("#searchInput").scrollIntoView({
        block: "nearest",
        behavior: "instant",
      });
    }
    if (e.key === "Escape" && !$("dialog[open]") && !$("#mobileNav").hidden) {
      $("#menuToggle").click();
      $("#menuToggle").focus();
    }
  });
  $("#backTop").onclick = () =>
    window.scrollTo({ top: 0, behavior: "instant" });
  $("#helpButton").onclick = showHelp;
  $("#updateNotice").onclick = () => {
    showDialog(
      '<div class="info-content"><h2 id="detailTitle">更新记录</h2><h3>2.9 · 个人工作台</h3><p>登录后点击昵称，进入个人工作台。可接着上次的位置阅读，查看下载记录、收藏更新和自评趋势，按岗位选择学习路线。</p><h3>2.8 · 搜索与配套资料</h3><p>可以直接搜索“来料不合格”“PPAP清单”等常用说法。打开资料后，可在同一面板查看相关方法和模板。</p><h3>2.7 · 访客浏览</h3><p>公开已发布资料的目录和摘要，筛选条件可逐个移除。关闭阅读面板可回到刚刚浏览的位置。</p><h3>2.6 · 成长中心与主题</h3><p>增加六项能力自评、历史记录和主题切换。</p><h3>2.5 · Excel 模板</h3><p>新增 22 份工作簿，包含填写示例、空白表单和使用说明。</p></div>',
    );
  };
  $("#privacyButton").onclick = () => {
    showDialog(
      '<div class="info-content"><h2 id="detailTitle">隐私说明</h2><h3>浏览与搜索</h3><p>已发布资料的目录、摘要和标签公开展示。关键词在浏览器中匹配。分享带有筛选条件的地址时，网址会包含这些关键词和条件。</p><h3>个人工作台</h3><p>登录后，最近阅读和下载记录各保留最近 30 份资料，仅存于当前浏览器，按账号分开。记录包含资料编号、时间、版本或阅读位置。下载记录只代表发起下载，服务器仍累计资料下载次数。</p><p>在工作台的“记录设置”可暂停、恢复或清空记录。退出登录会保留本地记录，共用设备建议先清空。清除浏览器站点数据会同时移除本地记录、岗位偏好和收藏更新的已读标记。</p><h3>个人设置</h3><p>主题和列表视图仅保存在当前浏览器。账号、收藏、案例掌握标记和已保存的自评记录保存在服务器，登录后可跨设备查看。</p><h3>管理记录</h3><p>可在成长中心导出自评、删除单条记录或清空全部自查数据。取消收藏可移除书签。会员注销账号会同时删除收藏和自查数据。</p></div>',
    );
  };
  $("#retryCatalog").onclick = () => window.LibraryAccount.refresh();
  function onScroll() {
    $("#topbar").classList.toggle("scrolled", scrollY > 40);
    $("#backTop").hidden = scrollY < 650;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("popstate", () => route(false, true));
  function renderAll() {
    initFilters();
    const pathLinks = document.querySelectorAll(".learning-panel a");
    pathLinks.forEach(
      (link) =>
        (link.hidden = !items.some((x) => link.hash === "#resource=" + x.id)),
    );
    $(".learning-panel").hidden = ![...pathLinks].some((link) => !link.hidden);
    const featured = items.filter((x) => x.featured).slice(0, 4);
    $("#featuredGrid").innerHTML = featured.map(feature).join("");
    $("#featured").hidden = featured.length === 0;
    const member = signedIn();
    const picks = items.filter(
      (x) => !featured.includes(x) && (member ? x.file : x.kind === "模板"),
    );
    if (member) picks.sort((a, b) => b.downloads - a.downloads);
    $("#picksTitle").textContent = member ? "热门下载" : "实用模板";
    $(".popular-panel").hidden = picks.length === 0;
    $("#popularList").innerHTML = picks
      .slice(0, 5)
      .map(
        (x, i) =>
          '<a class="popular-link" href="#resource=' +
          esc(x.id) +
          '"><i>' +
          String(i + 1).padStart(2, "0") +
          "</i><span><b>" +
          esc(x.title) +
          "</b><small>" +
          (member
            ? esc(x.kind) + " · " + (x.downloads || 0) + " 次下载"
            : esc(x.format || x.kind)) +
          "</small></span></a>",
      )
      .join("");
    $("#sortSelect option[value=downloads]").hidden = !member;
    $("#loadingCatalog").hidden = true;
    $("#libraryGate").hidden = true;
    $("#library").hidden = false;
    render();
    route(true);
    hydrate();
  }
  let generation = 0;
  window.loadLibrary = async () => {
    const current = ++generation;
    desk.reset();
    center.reset();
    try {
      const member = signedIn();
      const [data, favorites] = await Promise.all([
        window.LibraryAccount.request(
          member ? "/api/resources" : "/api/catalog",
        ),
        member ? window.LibraryAccount.request("/api/favorites") : { ids: [] },
      ]);
      if (generation !== current || signedIn() !== member) return;
      discovery = data.discovery;
      completed.clear();
      (data.completed || []).forEach((key) => {
        if (choice("skills", key)) completed.add(key);
      });
      items = data.items;
      for (const item of items) item.search = makeIndex(item);
      saved.clear();
      favorites.ids.forEach((id) => saved.add(id));
      if (member) desk.start(window.LibraryAccount.user.id, favorites.savedAt);
      renderAll();
    } catch (e) {
      if (generation !== current) return;
      $("#loadingCatalog").hidden = true;
      $("#libraryGate").hidden = false;
      $("#libraryGate p").textContent = e.message;
    }
  };
  window.lockLibrary = (reload = true) => {
    const previousPage = location.hash;
    const wasPrivate = discovery && needsAccount(previousPage);
    toggleConditions(false);
    if (wasPrivate) history.replaceState(null, "", "#home");
    if (discovery) resetState();
    generation++;
    desk.reset();
    center.reset();
    clearTimeout(searchTimer);
    discovery = null;
    completed.clear();
    if (dialog.open) dialog.close();
    if (study.open) study.close();
    extraFilters.open = false;
    for (const id of [
      "matrix",
      "growth",
      "roleFilters",
      "roleSelect",
      "taskSelect",
      "skillSelect",
      "toolSelect",
      "topicSelect",
      "kindSelect",
      "toolUse",
    ])
      $("#" + id).replaceChildren();
    items = [];
    saved.clear();
    $("#featured").hidden = true;
    $("#library").hidden = true;
    $("#libraryGate").hidden = true;
    $("#loadingCatalog").hidden = false;
    $("#featuredGrid").replaceChildren();
    $("#libraryGrid").replaceChildren();
    $("#popularList").replaceChildren();
    $("#dialogContent").replaceChildren();
    $("#growthLink").textContent = "案例练习";
    $(".save-dot").hidden = true;
    $("#savedCount").textContent = "0";
    $("#activeFilters").replaceChildren();
    $("#resultCount").replaceChildren();
    if (reload) return window.loadLibrary();
  };
  hydrate();
  onScroll();
})();
