"use strict";
(() => {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const choices = {
    palette: ["pine", "ocean", "iris", "sand"],
    mode: ["light", "dark", "auto"],
    covers: ["category", "unified"],
  };
  const keys = { palette: "q-palette", mode: "q-theme", covers: "q-covers" };
  const current = {};
  const controls = {
    palette: "pick",
    mode: "modeChoice",
    covers: "coverChoice",
  };
  let panel;
  function apply() {
    root.dataset.theme =
      current.mode === "auto"
        ? system.matches
          ? "dark"
          : "light"
        : current.mode;
    root.dataset.palette = current.palette;
    root.dataset.covers = current.covers;
    document.querySelector('meta[name="theme-color"]').content = {
      pine: "#103a39",
      ocean: "#0d3568",
      iris: "#362563",
      sand: "#633829",
    }[current.palette];
    if (!panel) return;
    for (const b of panel.querySelectorAll("button:not(#resetTheme)")) {
      for (const [k, attr] of Object.entries(controls))
        if (b.dataset[attr])
          b.setAttribute("aria-pressed", b.dataset[attr] === current[k]);
    }
  }
  function read() {
    for (const [k, opts] of Object.entries(choices)) {
      let value;
      try {
        value = localStorage.getItem(keys[k]);
      } catch {}
      current[k] = opts.includes(value) ? value : opts[0];
    }
    apply();
  }
  read();
  system.addEventListener("change", apply);
  window.addEventListener("storage", (e) => {
    if (!e.key || Object.values(keys).includes(e.key)) read();
  });
  document.addEventListener("DOMContentLoaded", () => {
    panel = document.querySelector("#themePanel");
    const trigger = document.querySelector("#themeToggle");
    function toggle(open) {
      trigger.setAttribute("aria-expanded", open);
      panel.hidden = !open;
      if (open) {
        const nav = document.querySelector("#mobileNav");
        if (!nav.hidden) document.querySelector("#menuToggle").click();
        panel
          .querySelector('[aria-pressed="true"]')
          .focus({ preventScroll: true });
      }
    }
    trigger.onclick = () => toggle(panel.hidden);
    panel.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      for (const [k, attr] of Object.entries(controls)) {
        if (b.id === "resetTheme") current[k] = choices[k][0];
        else if (b.dataset[attr]) current[k] = b.dataset[attr];
      }
      apply();
      try {
        for (const k of Object.keys(keys))
          localStorage.setItem(keys[k], current[k]);
      } catch {
        document.querySelector("#themeNote").textContent =
          "当前浏览器未允许保存，设置仅本次有效";
      }
    });
    const dismiss = (e) => {
      if (
        !panel.hidden &&
        !panel.contains(e.target) &&
        !trigger.contains(e.target)
      )
        toggle(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hidden) {
        toggle(false);
        trigger.focus({ preventScroll: true });
      }
    });
    apply();
  });
})();
