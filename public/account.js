"use strict";
(() => {
  const $ = (s) => document.querySelector(s),
    esc = (v) =>
      String(v ?? "").replace(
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
  const account = { user: null, request, open: openAccount, refresh };
  window.LibraryAccount = account;
  const dialog = document.createElement("dialog");
  dialog.id = "accountDialog";
  dialog.className = "account-dialog";
  dialog.setAttribute("aria-labelledby", "accountTitle");
  document.body.append(dialog);
  async function request(url, options = {}) {
    const headers = new Headers(options.headers);
    if (options.body && !(options.body instanceof FormData))
      headers.set("Content-Type", "application/json");
    const r = await fetch(url, {
      ...options,
      headers,
      credentials: "same-origin",
    });
    let data;
    try {
      data = await r.json();
    } catch {
      throw new Error("服务器响应异常，请稍后重试。");
    }
    if (!r.ok) {
      if (r.status === 401 && account.user) {
        account.user = null;
        update();
        window.lockLibrary?.();
      }
      throw Object.assign(new Error(data.error || "操作失败，请重试。"), {
        status: r.status,
      });
    }
    if (
      [
        "/api/auth/logout",
        "/api/auth/account",
        "/api/auth/login",
        "/api/auth/register",
        "/api/auth/setup",
      ].includes(url)
    ) {
      try {
        localStorage.setItem("ql-account-change", crypto.randomUUID());
      } catch {}
    }
    return data;
  }
  function update() {
    const button = $("#accountButton");
    if (button)
      button.textContent = account.user
        ? account.user.displayName
        : "登录 / 注册";
    document.body.classList.toggle("signed-in", !!account.user);
    document.dispatchEvent(
      new CustomEvent("accountchange", { detail: account.user }),
    );
  }
  async function refresh() {
    try {
      const data = await request("/api/auth/session");
      account.user = data.user;
      update();
      if (account.user) await window.loadLibrary?.();
      else await window.lockLibrary?.();
    } catch (e) {
      const p = $("#libraryGate p");
      if (p) {
        p.textContent = e.message;
        $("#loadingCatalog").hidden = true;
        $("#libraryGate").hidden = false;
      }
      update();
    }
  }
  function show(html) {
    dialog.innerHTML =
      '<button type="button" class="account-close" aria-label="关闭">×</button>' +
      html;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector(".account-close").onclick = () => dialog.close();
  }
  const errorHTML = '<p class="form-error" role="alert" hidden></p>';
  const fields = (register = false) =>
    '<label>用户名<input name="username" autocomplete="username" required minlength="3" maxlength="32" pattern="[a-zA-Z0-9][a-zA-Z0-9_.\\-]{2,31}" placeholder="字母、数字、下划线，3–32 位"></label>' +
    (register
      ? '<label>显示名称<input name="displayName" autocomplete="nickname" required maxlength="40" placeholder="你希望展示的昵称"></label>'
      : "") +
    '<label>密码<input name="password" type="password" autocomplete="' +
    (register ? "new-password" : "current-password") +
    '" required minlength="' +
    (register ? "12" : "1") +
    '" maxlength="128" placeholder="' +
    (register ? "至少 12 位" : "请输入密码") +
    '"></label>' +
    (register
      ? '<label>确认密码<input name="confirm" type="password" autocomplete="new-password" required minlength="12" maxlength="128" placeholder="再次输入密码"></label>'
      : "");
  function login(mode = "login") {
    const register = mode === "register";
    show(
      '<div class="account-heading"><span class="eyebrow">MY QUALITY LIBRARY</span><h2 id="accountTitle">' +
        (register ? "创建你的资料库账号" : "欢迎回来") +
        "</h2><p>" +
        (register
          ? "免费注册后可阅读全文、收藏和下载资料。"
          : "登录后可阅读全文、预览附件、下载并收藏资料。") +
        '</p></div><div class="auth-tabs"><button type="button" data-mode="login" class="' +
        (!register ? "active" : "") +
        '">账号登录</button><button type="button" data-mode="register" class="' +
        (register ? "active" : "") +
        '">免费注册</button></div><form class="account-form">' +
        fields(register) +
        errorHTML +
        '<button class="primary-btn" type="submit">' +
        (register ? "注册并进入资料库" : "登录资料库") +
        '</button></form><p class="auth-note">' +
        (register
          ? "仅需用户名与昵称，无需提交手机号或邮箱。"
          : "忘记密码可联系站长协助重置。") +
        "</p>",
    );
    dialog
      .querySelectorAll("[data-mode]")
      .forEach((b) => (b.onclick = () => login(b.dataset.mode)));
    bindForm(async (data) => {
      if (register && data.password !== data.confirm)
        throw new Error("两次输入的密码不一致。");
      const r = await request("/api/auth/" + mode, {
        method: "POST",
        body: JSON.stringify(data),
      });
      account.user = r.user;
      update();
      dialog.close();
      await window.loadLibrary?.();
    });
  }
  function bindForm(callback) {
    const form = dialog.querySelector("form");
    form.onsubmit = async (e) => {
      e.preventDefault();
      const button = form.querySelector("button[type=submit]"),
        error = form.querySelector(".form-error");
      error.hidden = true;
      button.disabled = true;
      try {
        await callback(Object.fromEntries(new FormData(form)));
      } catch (e) {
        error.textContent = e.message;
        error.hidden = false;
      } finally {
        button.disabled = false;
      }
    };
  }
  function profile() {
    const updates = $("#accountButton")?.dataset.updates;
    show(
      '<div class="account-heading"><span class="eyebrow">MY ACCOUNT</span><h2 id="accountTitle">你好，' +
        esc(account.user.displayName) +
        "</h2><p>@" +
        esc(account.user.username) +
        " · " +
        (account.user.role === "admin" ? "站点管理员" : "注册会员") +
        '</p></div><div class="account-actions"><button type="button" id="myDesk">个人工作台' +
        (updates ? " · " + esc(updates) + " 份收藏有更新" : "") +
        '</button><button type="button" id="myCenter">成长中心</button><button type="button" id="myFavorites">我的收藏</button><button type="button" id="editProfile">修改昵称</button><button type="button" id="changePassword">修改密码</button>' +
        (account.user.role === "admin"
          ? '<a href="/admin.html">进入资料管理后台 ↗</a>'
          : "") +
        '<button type="button" id="logout">退出登录</button>' +
        (account.user.role === "member"
          ? '<button type="button" id="closeAccount">注销我的账号</button>'
          : "") +
        "</div>",
    );
    $("#myDesk").onclick = () => {
      dialog.close();
      if ($("#deskLink")) $("#deskLink").click();
      else location.href = "/#desk";
    };
    $("#myCenter").onclick = () => {
      dialog.close();
      if ($("#centerLink")) $("#centerLink").click();
      else location.href = "/#center";
    };
    $("#myFavorites").onclick = () => {
      dialog.close();
      $("#savedNav")?.click();
      if (!$("#savedNav")) location.href = "/#library?saved=1";
    };
    $("#editProfile").onclick = () => {
      show(
        '<h2 id="accountTitle">修改昵称</h2><form class="account-form"><label>显示名称<input name="displayName" required maxlength="40" value="' +
          esc(account.user.displayName) +
          '"></label>' +
          errorHTML +
          '<button type="submit" class="primary-btn">保存</button></form>',
      );
      bindForm(async (data) => {
        const r = await request("/api/auth/profile", {
          method: "PATCH",
          body: JSON.stringify(data),
        });
        account.user = r.user;
        update();
        profile();
      });
    };
    $("#changePassword").onclick = () => {
      show(
        '<h2 id="accountTitle">修改密码</h2><form class="account-form"><label>原密码<input type="password" name="oldPassword" required autocomplete="current-password"></label><label>新密码<input type="password" name="password" required minlength="12" maxlength="128" autocomplete="new-password" placeholder="至少 12 位"></label><label>确认新密码<input type="password" name="confirm" required autocomplete="new-password"></label>' +
          errorHTML +
          '<button type="submit" class="primary-btn">更新密码</button></form>',
      );
      bindForm(async (data) => {
        if (data.password !== data.confirm)
          throw new Error("两次输入的密码不一致。");
        await request("/api/auth/password", {
          method: "POST",
          body: JSON.stringify(data),
        });
        profile();
      });
    };
    if ($("#closeAccount"))
      $("#closeAccount").onclick = () => {
        show(
          '<h2 id="accountTitle">注销我的账号</h2><p class="auth-note">注销后，账号、收藏、自查进度和历史自评将永久删除。请输入当前密码确认。</p><form class="account-form"><label>当前密码<input name="password" type="password" required maxlength="128" autocomplete="current-password"></label>' +
            errorHTML +
            '<button type="submit" class="primary-btn">确认注销账号</button></form>',
        );
        bindForm(async (data) => {
          const owner = account.user.id;
          await request("/api/auth/account", {
            method: "DELETE",
            body: JSON.stringify(data),
          });
          try {
            localStorage.removeItem("qw-desk-v1:" + owner);
          } catch {}
          account.user = null;
          update();
          window.lockLibrary?.();
          dialog.close();
        });
      };
    $("#logout").onclick = async () => {
      try {
        await request("/api/auth/logout", { method: "POST" });
        account.user = null;
        update();
        window.lockLibrary?.();
        dialog.close();
        if (document.body.dataset.page === "admin") location.reload();
      } catch (e) {
        alert(e.message);
      }
    };
  }
  function openAccount() {
    account.user ? profile() : login();
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-account],#accountButton")) openAccount();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== "ql-account-change") return;
    dialog.close();
    account.user = null;
    window.lockLibrary?.(false);
    update();
    refresh();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) refresh();
  });
  refresh();
})();
