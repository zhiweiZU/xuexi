"use strict";
(() => {
  const id = new URLSearchParams(location.search).get("id");
  const message = document.querySelector("#message"),
    main = document.querySelector("main"),
    header = document.querySelector("header");
  const el = (tag, text, parent) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    parent.append(node);
    return node;
  };
  let worker, timer, imageURL;
  function clear() {
    worker?.terminate();
    clearTimeout(timer);
    if (imageURL) URL.revokeObjectURL(imageURL);
    main.replaceChildren();
    header.replaceChildren();
    message.textContent = "请重新登录后打开资料。";
  }
  try {
    document.body.classList.toggle(
      "dark",
      localStorage.getItem("q-theme") === "dark",
    );
  } catch {}
  window.addEventListener("pagehide", clear);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
  window.addEventListener("storage", (e) => {
    if (e.key === "ql-account-change") clear();
  });
  function table(rows, parent) {
    const section = el("section", null, parent);
    section.tabIndex = 0;
    const t = el("table", null, section);
    rows.forEach((row, index) => {
      const tr = el("tr", null, t);
      row.slice(0, 30).forEach((cell) => {
        const merged = cell && typeof cell === "object";
        const node = el(index ? "td" : "th", merged ? cell.text : cell, tr);
        if (merged) node.colSpan = cell.span;
      });
    });
  }
  function csv(text) {
    let row = [],
      part = "",
      quoted = false;
    const rows = [];
    for (let i = 0; i <= text.length && rows.length < 100; i++) {
      const c = text[i];
      if (c === '"') {
        if (quoted && text[i + 1] === '"') {
          part += '"';
          i++;
        } else quoted = !quoted;
      } else if (c === undefined || (!quoted && (c === "," || c === "\n"))) {
        if (row.length < 30) row.push(part);
        part = "";
        if (c !== ",") {
          rows.push(row);
          row = [];
        }
      } else part += c;
    }
    table(rows, main);
    message.textContent = "最多预览前 100 行、30 列。";
  }
  function markdown(text) {
    const lines = text.split("\n", 1001);
    if (lines.length > 1000) message.textContent = "当前预览前 1000 行。";
    let rows = [];
    const flush = () => {
      if (rows.length) table(rows, main);
      rows = [];
    };
    for (const line of lines.slice(0, 1000)) {
      const s = line.trim();
      if (s.startsWith("|") && s.endsWith("|")) {
        const cells = s
          .slice(1, -1)
          .split("|", 30)
          .map((c) => c.trim());
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        continue;
      }
      flush();
      if (!s) continue;
      const h = /^(#{1,4})\s+(.+)/.exec(s);
      if (h) el("h" + h[1].length, h[2], main);
      else if (s.startsWith("> ")) el("blockquote", s.slice(2), main);
      else el("p", s.replace(/^- /, "• "), main);
    }
    flush();
  }
  function excel(buffer) {
    worker = new Worker("/sheet-reader.js?v=2");
    const choose = el("select", null, main);
    choose.setAttribute("aria-label", "选择工作表");
    choose.hidden = true;
    const area = el("div", null, main);
    function failed() {
      clearTimeout(timer);
      worker.terminate();
      main.replaceChildren();
      message.textContent = "暂时无法预览此表格，请下载原文件查看。";
    }
    function request(index, bytes) {
      message.textContent = "正在读取工作表…";
      choose.disabled = true;
      timer = setTimeout(failed, 18000);
      worker.postMessage({ index, buffer: bytes }, bytes ? [bytes] : []);
    }
    worker.onerror = failed;
    worker.onmessage = ({ data }) => {
      clearTimeout(timer);
      if (data.error) return failed();
      if (!choose.options.length)
        data.names.forEach((name, i) => choose.add(new Option(name, i)));
      choose.hidden = false;
      choose.disabled = false;
      area.replaceChildren();
      message.textContent =
        "每张表最多显示前 100 行、30 列的单元格内容。完整格式、图表与公式请下载查看。";
      if (data.rows.length) table(data.rows, area);
      else el("p", "此工作表为空。", area);
    };
    choose.onchange = () => request(Number(choose.value));
    request(0, buffer);
  }
  async function load() {
    if (!id || !/^[a-z0-9-]+$/i.test(id)) throw new Error();
    const url = "/api/resources/" + id;
    const result = await fetch(url + "/preview", { cache: "no-store" });
    if (!result.ok) {
      message.textContent =
        result.status === 401
          ? "请先登录资料库，再打开预览。"
          : "附件不存在或暂未发布。";
      el("a", "返回资料库", main).href = "/#resource=" + id;
      return;
    }
    const name = decodeURIComponent(
      (result.headers.get("Content-Disposition") || "").split("UTF-8''")[1] ||
        "",
    );
    const ext = name.split(".").pop().toLowerCase();
    if (window === window.top) {
      header.hidden = false;
      el("b", name, header);
      el("a", "下载原文件", header).href = url + "/download";
      document.title = name + " · 附件预览";
    }
    message.textContent = "";
    if (ext === "xlsx") excel(await result.arrayBuffer());
    else if (result.headers.get("Content-Type")?.startsWith("image/")) {
      imageURL = URL.createObjectURL(await result.blob());
      const img = el("img", null, main);
      img.alt = name;
      img.src = imageURL;
    } else if (["md", "txt", "csv"].includes(ext)) {
      const raw = await result.text();
      const text = raw.slice(0, 150000).replace(/\r\n?/g, "\n").trimEnd();
      if (ext === "md") markdown(text);
      else if (ext === "csv") csv(text);
      else el("pre", text, main);
      if (raw.length > 150000)
        message.textContent += " 仅显示部分内容，请下载查看完整文件。";
    } else throw new Error();
  }
  load().catch(() => {
    message.textContent = "附件读取失败，请关闭后重试或下载原文件。";
  });
})();
