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
  const groupLabels = {
    roles: "适用岗位",
    tasks: "工作场景",
    skills: "辅助能力",
    tools: "关联工具",
  };
  let discovery;
  let tab = "resources",
    items = [],
    users = [],
    logs = [],
    page = 1,
    searchTimer,
    toastTimer;
  const api = (path, options) => window.LibraryAccount.request(path, options);
  const statuses = {
    published: "已发布",
    draft: "草稿",
    archived: "已下架",
    active: "正常",
    disabled: "已停用",
  };
  const date = (s) =>
    s
      ? new Date(s).toLocaleString("zh-CN", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";
  const size = (n) =>
    n > 1048576
      ? (n / 1048576).toFixed(1) + " MB"
      : Math.ceil(n / 1024) + " KB";
  const pill = (s) =>
    '<span class="status-pill status-' + s + '">' + statuses[s] + "</span>";
  function toast(s) {
    $("#adminToast").textContent = s;
    $("#adminToast").classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(
      () => $("#adminToast").classList.remove("show"),
      2600,
    );
  }
  function error(e) {
    $("#adminError").hidden = false;
    $("#adminError").textContent = e.message;
  }
  async function stats() {
    const s = await api("/api/admin/stats");
    $("#statsGrid").innerHTML = [
      ["全部资料", s.resources],
      ["已发布", s.published],
      ["注册访客", s.members],
      ["累计下载", s.downloads],
    ]
      .map(
        ([label, value]) =>
          "<div><b>" + value + "</b><span>" + label + "</span></div>",
      )
      .join("");
  }
  function table(headers, rows) {
    return (
      '<div class="admin-table-wrap"><table class="admin-table"><thead><tr>' +
      headers.map((x) => "<th>" + x + "</th>").join("") +
      "</tr></thead><tbody>" +
      rows.join("") +
      "</tbody></table></div>"
    );
  }
  function render() {
    const q = $("#adminSearch").value.trim().toLowerCase(),
      status = $("#statusFilter").value;
    let html = "";
    if (tab === "resources") {
      const list = items.filter(
        (x) =>
          (status === "all" || x.status === status) &&
          [
            x.title,
            x.kind,
            ...x.tags,
            ...x.profile.aliases,
            ...Object.keys(groupLabels).flatMap((key) =>
              discovery[key]
                .filter((opt) => x.profile[key].includes(opt.id))
                .map((opt) => opt.label + " " + (opt.code || "")),
            ),
          ]
            .join(" ")
            .toLowerCase()
            .includes(q),
      );
      html = list.length
        ? table(
            ["资料", "分类 / 版本", "状态", "下载", "更新时间", "操作"],
            list.map(
              (x) =>
                "<tr><td><b>" +
                esc(x.title) +
                "</b><small>" +
                (x.fileName
                  ? esc(x.fileName) + " · " + size(x.fileSize)
                  : "纯文字资料") +
                (x.featured ? " · 精选" : "") +
                "</small><small>" +
                esc(
                  discovery.skills.find((s) => s.id === x.profile.primarySkill)
                    ?.label || "待归类",
                ) +
                "</small></td><td>" +
                esc(x.kind) +
                "<small>v" +
                esc(x.version) +
                "</small></td><td>" +
                pill(x.status) +
                "</td><td>" +
                x.downloads +
                "</td><td>" +
                date(x.updatedAt) +
                '</td><td><div class="table-actions"><button type="button" data-edit="' +
                x.id +
                '">编辑</button><button type="button" data-status="' +
                x.id +
                '" data-value="' +
                (x.status === "published" ? "archived" : "published") +
                '">' +
                (x.status === "published" ? "下架" : "发布") +
                "</button>" +
                (x.preview
                  ? '<a target="_blank" rel="noopener" href="' +
                    x.preview +
                    '">预览</a>'
                  : x.file
                    ? '<a href="' + x.file + '" download>下载</a>'
                    : "") +
                '<button type="button" class="danger" data-delete="' +
                x.id +
                '">删除</button></div></td></tr>',
            ),
          )
        : '<p class="admin-empty">没有匹配的资料，点击“上传资料”添加第一份内容。</p>';
    } else if (tab === "users") {
      html = users.length
        ? table(
            ["用户", "角色", "状态", "注册时间", "最后登录", "操作"],
            users.map(
              (u) =>
                "<tr><td><b>" +
                esc(u.display_name) +
                "</b><small>@" +
                esc(u.username) +
                "</small></td><td>" +
                (u.role === "admin" ? "管理员" : "注册会员") +
                "</td><td>" +
                pill(u.status) +
                "</td><td>" +
                date(u.created_at) +
                "</td><td>" +
                date(u.last_login) +
                "</td><td>" +
                (u.role === "admin"
                  ? "—"
                  : '<div class="table-actions"><button type="button" data-user-name="' +
                    u.id +
                    '">改昵称</button><button type="button" data-user-status="' +
                    u.id +
                    '" data-value="' +
                    (u.status === "active" ? "disabled" : "active") +
                    '">' +
                    (u.status === "active" ? "停用" : "启用") +
                    '</button><button type="button" data-user-password="' +
                    u.id +
                    '">重置密码</button></div>') +
                "</td></tr>",
            ),
          )
        : '<p class="admin-empty">没有匹配用户。</p>';
    } else {
      const names = {
        register: "访客注册",
        account_delete: "注销账号",
        admin_setup: "创建管理员",
        resource_create: "创建资料",
        resource_update: "修改资料",
        resource_published: "发布资料",
        resource_archived: "下架资料",
        resource_draft: "转为草稿",
        resource_delete: "删除资料",
        user_update: "修改用户",
        user_password_reset: "重置用户密码",
        password_change: "修改个人密码",
      };
      const list = logs.filter((x) =>
        (x.username + " " + (names[x.action] || x.action) + " " + x.target)
          .toLowerCase()
          .includes(q),
      );
      html = list.length
        ? table(
            ["时间", "操作人", "操作", "关联编号"],
            list.map(
              (l) =>
                "<tr><td>" +
                date(l.created_at) +
                "</td><td>" +
                esc(l.username || "—") +
                "</td><td>" +
                esc(names[l.action] || l.action) +
                "</td><td><small>" +
                esc(l.target) +
                "</small></td></tr>",
            ),
          )
        : '<p class="admin-empty">暂无操作记录。</p>';
    }
    $("#adminList").innerHTML = html;
  }
  async function load() {
    $("#adminError").hidden = true;
    $("#refreshData").disabled = true;
    try {
      await stats();
      if (tab === "resources") {
        const data = await api("/api/admin/resources");
        items = data.items;
        discovery = data.discovery;
      } else if (tab === "users")
        users = (
          await api(
            "/api/admin/users?q=" +
              encodeURIComponent($("#adminSearch").value.trim()) +
              "&page=" +
              page,
          )
        ).users;
      else logs = (await api("/api/admin/logs")).logs;
      render();
      $("#userPagination").hidden = tab !== "users";
      $("#userPage").textContent = "第 " + page + " 页";
      $("#prevUsers").disabled = page === 1;
      $("#nextUsers").disabled = users.length < 50;
    } catch (e) {
      error(e);
    } finally {
      $("#refreshData").disabled = false;
    }
  }
  function openEditor(resourceId) {
    if (!discovery) return toast("请等待资料加载完成后重试。");
    const form = $("#resourceForm");
    form.reset();
    const x = items.find((x) => x.id === resourceId);
    $("#editorTitle").textContent = x ? "编辑资料" : "上传资料";
    form.elements.id.value = x?.id || "";
    form.elements.title.value = x?.title || "";
    form.elements.kind.value = x?.kind || "模板";
    form.elements.version.value = x?.version || "1.0";
    form.elements.summary.value = x?.text || "";
    form.elements.content.value = x?.content || "";
    form.elements.tags.value = x?.tags.join(", ") || "";
    form.elements.aliases.value = x?.profile.aliases.join("、") || "";
    const checks = (key, options, selected) =>
      "<div>" +
      options
        .map(
          (opt) =>
            `<label><input type="checkbox" name="${key}" value="${esc(opt.id)}" ${selected.includes(opt.id) ? "checked" : ""}>${esc(opt.label)}</label>`,
        )
        .join("") +
      "</div>";
    const group = (key) =>
      `<fieldset><legend>${groupLabels[key]}</legend>${checks(key, discovery[key], x?.profile[key] || [])}</fieldset>`;
    const main = x?.profile.primarySkill || "";
    const extra = (x?.profile.skills || []).filter((id) => id !== main);
    const tools = x?.profile.tools || [];
    $("#assignmentFields").innerHTML = `${group("roles")}
      <label>主要能力<select name="primarySkill"><option value="">选择主要能力</option>${discovery.skills.map((s) => `<option value="${s.id}">${esc(s.label)} · ${esc(s.goal)}</option>`).join("")}</select></label>
      <details class="secondary-skills" ${extra.length ? "open" : ""}><summary>辅助能力（选填）</summary>
        <fieldset>${checks("skills", discovery.skills, extra)}</fieldset></details>
      <fieldset class="tools-field"><legend>关联工具 <small>只选正文或附件直接用到的工具</small></legend>
        ${discovery.skills
          .map((s) => {
            const opts = discovery.tools.filter((t) => t.skill === s.id);
            return `<details data-family="${s.id}"><summary>${esc(s.label)}<span></span></summary>${checks("tools", opts, tools)}</details>`;
          })
          .join("")}</fieldset>
      ${group("tasks")}`;
    form.elements.primarySkill.value = main;
    const syncTools = (expand) => {
      const primary = form.elements.primarySkill.value;
      for (const input of form.querySelectorAll("[name=skills]")) {
        input.disabled = input.value === primary;
        input.parentElement.hidden = input.disabled;
        if (input.disabled) input.checked = false;
      }
      for (const family of form.querySelectorAll("[data-family]")) {
        const chosen = [...family.querySelectorAll("input:checked")].map(
          (i) => i.parentElement.textContent,
        );
        family.querySelector("summary span").textContent = chosen.join("、");
        if (expand)
          family.open = family.dataset.family === primary || chosen.length > 0;
      }
    };
    syncTools(true);
    $("#assignmentFields").onchange = (e) =>
      syncTools(e.target.name === "primarySkill");
    form.elements.status.value = x?.status || "draft";
    form.elements.featured.checked = !!x?.featured;
    $("#currentFile").textContent = x?.fileName
      ? "当前附件：" +
        x.fileName +
        "（" +
        size(x.fileSize) +
        "）。不选新文件则保留原附件。"
      : "支持在线预览 XLSX、PDF、图片、文本和 CSV。其他 Office 文档及 ZIP 可下载。";
    $("#editorError").hidden = true;
    $("#editorDialog").showModal();
  }
  $("#resourceForm").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target,
      fields = new FormData(form),
      values = Object.fromEntries(fields),
      file = form.elements.file.files[0],
      button = $("#saveResource");
    if (
      !values.primarySkill &&
      (values.status === "published" || fields.has("skills"))
    ) {
      $(".editor-discovery").open = true;
      form.elements.primarySkill.focus();
      $("#editorError").hidden = false;
      $("#editorError").textContent =
        "发布资料或添加辅助能力前，请选择一项主要能力。";
      toast($("#editorError").textContent);
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      $("#editorError").hidden = false;
      $("#editorError").textContent = "单份文件最多 10 MB。";
      return;
    }
    const payload = new FormData();
    payload.set(
      "metadata",
      JSON.stringify({
        title: values.title,
        kind: values.kind,
        version: values.version,
        summary: values.summary,
        content: values.content,
        tags: values.tags,
        profile: {
          roles: fields.getAll("roles"),
          tasks: fields.getAll("tasks"),
          primarySkill: values.primarySkill,
          skills: fields.getAll("skills"),
          tools: fields.getAll("tools"),
          aliases: values.aliases,
        },
        status: values.status,
        featured: form.elements.featured.checked,
      }),
    );
    if (file) payload.set("file", file);
    button.disabled = true;
    button.textContent = "正在上传保存…";
    $("#editorError").hidden = true;
    try {
      await api("/api/admin/resources" + (values.id ? "/" + values.id : ""), {
        method: values.id ? "PUT" : "POST",
        body: payload,
      });
      $("#editorDialog").close();
      toast(
        values.status === "published"
          ? "资料已发布，目录和摘要现已公开"
          : "资料已保存",
      );
      await load();
    } catch (e) {
      $("#editorError").hidden = false;
      $("#editorError").textContent = e.message;
    } finally {
      button.disabled = false;
      button.textContent = "保存资料";
    }
  };
  document.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-tab]");
    if (t) {
      tab = t.dataset.tab;
      page = 1;
      $("#adminSearch").value = "";
      $("#statusFilter").hidden = tab !== "resources";
      $("#newResource").hidden = tab !== "resources";
      $("#pageTitle").textContent = {
        resources: "资料与模板",
        users: "注册用户",
        logs: "操作记录",
      }[tab];
      $("#pageLead").textContent = {
        resources: "把好用的经验与模板，整理成可以分享的资料。",
        users: "查看会员、修改昵称、停用账号或协助重置密码。",
        logs: "追踪资料发布、账号管理等关键操作。",
      }[tab];
      $("#adminSearch").placeholder =
        tab === "users"
          ? "搜索用户名或昵称"
          : tab === "logs"
            ? "搜索操作人、操作或编号"
            : "搜索标题、分类或标签";
      document
        .querySelectorAll("[data-tab]")
        .forEach((b) => b.classList.toggle("active", b === t));
      await load();
      return;
    }
    const edit = e.target.closest("[data-edit]");
    if (edit) {
      openEditor(edit.dataset.edit);
      return;
    }
    try {
      const status = e.target.closest("[data-status]");
      if (status) {
        if (
          status.dataset.value === "published" &&
          !items.find((x) => x.id === status.dataset.status)?.profile
            .primarySkill
        ) {
          openEditor(status.dataset.status);
          $("#resourceForm").elements.status.value = "published";
          $(".editor-discovery").open = true;
          $("#resourceForm").elements.primarySkill.focus();
          toast("发布前，请选择一项主要能力。 ");
          return;
        }
        await api("/api/admin/resources/" + status.dataset.status, {
          method: "PATCH",
          body: JSON.stringify({ status: status.dataset.value }),
        });
        toast(status.dataset.value === "published" ? "已发布" : "已下架");
        await load();
        return;
      }
      const del = e.target.closest("[data-delete]");
      if (del) {
        const x = items.find((x) => x.id === del.dataset.delete);
        if (
          !confirm(
            "确定永久删除“" +
              x.title +
              "”及其不再被其他资料使用的附件？此操作无法撤销。",
          )
        )
          return;
        await api("/api/admin/resources/" + x.id, { method: "DELETE" });
        toast("资料已删除");
        await load();
        return;
      }
      const userStatus = e.target.closest("[data-user-status]");
      if (userStatus) {
        if (
          userStatus.dataset.value === "disabled" &&
          !confirm("停用后，该用户会立即退出且无法登录。确定继续？")
        )
          return;
        await api("/api/admin/users/" + userStatus.dataset.userStatus, {
          method: "PATCH",
          body: JSON.stringify({ status: userStatus.dataset.value }),
        });
        toast("用户状态已更新");
        await load();
        return;
      }
      const editUser = e.target.closest(
        "[data-user-name],[data-user-password]",
      );
      if (editUser)
        openMemberEditor(
          users.find(
            (x) =>
              x.id ===
              (editUser.dataset.userName || editUser.dataset.userPassword),
          ),
          !!editUser.dataset.userPassword,
        );
    } catch (e) {
      error(e);
    }
  });
  $("#newResource").onclick = () => openEditor();
  $("#cancelEdit").onclick = $("#closeEditor").onclick = () =>
    $("#editorDialog").close();
  $("#refreshData").onclick = load;
  $("#statusFilter").onchange = render;
  $("#adminSearch").oninput = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (tab === "users") {
        page = 1;
        load();
      } else render();
    }, 250);
  };
  $("#prevUsers").onclick = () => {
    page--;
    load();
  };
  $("#nextUsers").onclick = () => {
    page++;
    load();
  };
  function openMemberEditor(user, password) {
    const modal = $("#adminMemberDialog"),
      form = modal.querySelector("form");
    form.reset();
    $("#memberEditorTitle").textContent =
      (password ? "重置密码 · " : "修改昵称 · ") + user.username;
    form.elements.displayName.disabled = password;
    form.elements.displayName.value = user.display_name;
    form.elements.displayName.closest("label").hidden = password;
    for (const input of [form.elements.password, form.elements.confirm]) {
      input.closest("label").hidden = !password;
      input.disabled = !password;
    }
    const warning = form.querySelector(".form-error");
    warning.hidden = true;
    modal.showModal();
    form.onsubmit = async (event) => {
      event.preventDefault();
      const button = form.querySelector("button[type=submit]");
      button.disabled = true;
      try {
        const {
          displayName,
          password: value,
          confirm,
        } = Object.fromEntries(new FormData(form));
        if (password && value !== confirm)
          throw new Error("两次输入的密码不一致。");
        if (!password && !displayName.trim()) throw new Error("请输入昵称。");
        await api("/api/admin/users/" + user.id, {
          method: "PATCH",
          body: JSON.stringify(
            password ? { password: value } : { displayName },
          ),
        });
        modal.close();
        toast(password ? "密码已重置，原登录会话已退出" : "昵称已更新");
        await load();
      } catch (e) {
        warning.hidden = false;
        warning.textContent = e.message;
      } finally {
        button.disabled = false;
      }
    };
  }
  $("#adminMemberDialog .account-close").onclick = () =>
    $("#adminMemberDialog").close();
  $("#adminMemberDialog").onclose = () => $("#adminMemberDialog form").reset();
  function checkUser(user) {
    const admin = user?.role === "admin";
    $("#adminGate").hidden = admin;
    $("#adminContent").hidden = !admin;
    if (user && !admin && !$("#setupForm"))
      $("#adminGate p").textContent =
        "当前账号是访客账号，无法进入管理端。请切换管理员账号。";
    if (admin) load();
    else {
      items = [];
      users = [];
      logs = [];
      $("#adminList").replaceChildren();
      $("#statsGrid").replaceChildren();
      $("#editorDialog").close();
      $("#adminMemberDialog").close();
    }
  }
  document.addEventListener("accountchange", (e) => checkUser(e.detail));
  if (window.LibraryAccount?.user) checkUser(window.LibraryAccount.user);
  const token = location.hash.startsWith("#setup=")
    ? location.hash.slice(7)
    : null;
  if (token) {
    history.replaceState(null, "", location.pathname);
    const gate = $("#adminGate");
    gate.innerHTML =
      '<h1>创建站点管理员</h1><p>这是一次性管理员邀请。创建后请使用自己的账号登录后台。</p><form id="setupForm" class="account-form" style="max-width:420px;margin:25px auto;text-align:left"><label>管理员用户名<input name="username" required pattern="[a-zA-Z0-9][a-zA-Z0-9_.\\-]{2,31}" autocomplete="username" placeholder="3–32 位字母或数字"></label><label>显示名称<input name="displayName" required maxlength="40" autocomplete="nickname"></label><label>设置密码<input name="password" type="password" required minlength="12" maxlength="128" autocomplete="new-password" placeholder="至少 12 位"></label><label>确认密码<input name="confirm" type="password" required autocomplete="new-password"></label><p class="form-error" id="setupError" hidden></p><button type="submit" class="primary-btn">创建管理员并进入后台</button></form>';
    $("#setupForm").onsubmit = async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target)),
        button = e.target.querySelector("button");
      button.disabled = true;
      try {
        if (data.password !== data.confirm)
          throw new Error("两次输入的密码不一致。");
        await api("/api/auth/setup", {
          method: "POST",
          body: JSON.stringify({ ...data, token }),
        });
        location.reload();
      } catch (e) {
        $("#setupError").hidden = false;
        $("#setupError").textContent = e.message;
        button.disabled = false;
      }
    };
  }
})();
