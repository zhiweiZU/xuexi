import {
  assessmentSchema,
  readAssessments,
  validLevels,
  saveAssessment,
  setMastery,
  deleteAssessments,
} from "./assessments.js";
import { installWorkbooks } from "./install-workbooks.js";
import { schema, discoverySchema } from "./schema.js";
import { discovery, profileFor } from "./discovery.js";
import { seeds, seedFiles } from "./seed.js";
import {
  currentUser,
  hashPassword,
  verifyPassword,
  newSession,
  clearCookie,
  digest,
} from "./auth.js";
const MAX_FILE = 10 * 1024 * 1024,
  CHUNK = 256 * 1024;
const kinds = [
  "体系条款",
  "质量工具",
  "方法卡",
  "现场审核",
  "模板",
  "案例分析",
  "其他资料",
];
const now = () => new Date().toISOString(),
  id = () => crypto.randomUUID();
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new ApiError(status, message);
};
export const json = (data, status = 200, headers = {}) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
let ready;
export async function initialize(db) {
  if (!ready)
    ready = (async () => {
      try {
        if (
          await db
            .prepare("SELECT value FROM app_meta WHERE key='schema_version'")
            .first()
        )
          return;
      } catch {}
      await db.batch(schema.map((sql) => db.prepare(sql)));
      const time = now();
      for (const f of seedFiles) {
        const bytes = Uint8Array.from(atob(f.base64), (c) => c.charCodeAt(0));
        await db.batch([
          db
            .prepare(
              "INSERT OR IGNORE INTO files(id,name,mime,size,created_at) VALUES(?,?,?,?,?)",
            )
            .bind(f.id, f.name, f.mime, bytes.length, time),
          db
            .prepare(
              "INSERT OR IGNORE INTO file_chunks(file_id,chunk_no,data) VALUES(?,?,?)",
            )
            .bind(f.id, 0, bytes.buffer),
        ]);
      }
      await db.batch(
        seeds.map((x) =>
          db
            .prepare(
              "INSERT OR IGNORE INTO resources(id,title,kind,summary,tags,steps,tip,code,english,tone,icon,featured,status,file_id,version,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            )
            .bind(
              x.id,
              x.title,
              x.kind,
              x.text,
              JSON.stringify(x.tags),
              JSON.stringify(x.steps),
              x.tip,
              x.code,
              x.english,
              x.tone,
              x.icon,
              ["8d", "spc", "iatf", "pfmea"].includes(x.id) ? 1 : 0,
              "published",
              x.fileId || null,
              "1.0",
              time,
              time,
            ),
        ),
      );
      await db
        .prepare(
          "INSERT OR IGNORE INTO app_meta(key,value) VALUES('schema_version','1')",
        )
        .run();
    })()
      .then(async () => {
        const version = await db
          .prepare("SELECT value FROM app_meta WHERE key='discovery_version'")
          .first();
        if (!version)
          await db.batch(discoverySchema.map((sql) => db.prepare(sql)));
        if (
          !(await db
            .prepare(
              "SELECT value FROM app_meta WHERE key='assessment_version'",
            )
            .first())
        )
          await db.batch(assessmentSchema.map((sql) => db.prepare(sql)));
        await installWorkbooks(db);
      })
      .catch((e) => {
        ready = null;
        throw e;
      });
  return ready;
}
async function body(request) {
  if (!(request.headers.get("Content-Type") || "").includes("application/json"))
    fail(415, "请使用 JSON 提交。");
  if (Number(request.headers.get("Content-Length")) > 200000)
    fail(413, "提交内容过长。");
  const text = await request.text();
  if (text.length > 100000) fail(413, "提交内容过长。");
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    fail(400, "提交格式不正确。");
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    fail(400, "提交格式不正确。");
  return data;
}
const clean = (value, max) =>
  String(value ?? "")
    .trim()
    .slice(0, max);
function account(data) {
  const username = clean(data.username, 33).toLowerCase(),
    password = String(data.password || "");
  if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(username))
    fail(400, "用户名需为 3–32 位字母、数字、下划线、点或短横线。");
  if (password.length < 12 || password.length > 128)
    fail(400, "密码长度须为 12–128 位。");
  return {
    username,
    password,
    displayName: clean(data.displayName, 40) || username,
  };
}
async function limit(db, key, max, windowMs) {
  const time = Date.now(),
    hashed = await digest(key + ":" + Math.floor(time / windowMs));
  const row = await db
    .prepare(
      "INSERT INTO rate_limits(key,hits,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits",
    )
    .bind(hashed, time + windowMs)
    .first();
  if (row.hits > max) fail(429, "操作较频繁，请稍后再试。");
}
const safeUser = (u) => ({
  id: u.id,
  username: u.username,
  displayName: u.display_name,
  role: u.role,
});
async function audit(db, user, action, target) {
  await db
    .prepare(
      "INSERT INTO audit_log(id,user_id,action,target,created_at) VALUES(?,?,?,?,?)",
    )
    .bind(id(), user?.id || null, action, target, now())
    .run();
}
function parsed(value) {
  try {
    return JSON.parse(value) || [];
  } catch {
    return [];
  }
}
const sheetType =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const canPreview = (mime) =>
  mime === sheetType ||
  /^(application\/pdf|image\/(png|jpeg|webp)|text\/)/.test(mime);
// Public catalogue rows have an independent allowlist. Member-only fields
// (including editor keywords and filenames) never pass through this mapper.
const publicDiscovery = {
  roles: discovery.roles.map(({ id, label, title, code, priority }) => ({
    id,
    label,
    title,
    code,
    priority,
  })),
  tasks: discovery.tasks,
  skills: discovery.skills.map(({ id, label, goal }) => ({ id, label, goal })),
  tools: discovery.tools.map(({ id, label, skill, use, aliases }) => ({
    id,
    label,
    skill,
    use,
    aliases,
  })),
};
export async function publicCatalog(db) {
  const { results } = await db
    .prepare(
      `SELECT r.id,r.title,r.kind,r.summary,r.tags,r.code,r.english,r.icon,r.featured,
            r.version,r.updated_at,d.profile,f.name AS file_name
     FROM resources r LEFT JOIN resource_discovery d ON d.resource_id=r.id
     LEFT JOIN files f ON f.id=r.file_id
     WHERE r.status='published' ORDER BY r.featured DESC,r.updated_at DESC,r.id`,
    )
    .all();
  const items = results.map((r) => {
    const { roles, tasks, primarySkill, skills, tools } = profileFor(
      r.id,
      r.profile && parsed(r.profile),
    );
    const extension = r.file_name?.split(".").pop().toUpperCase();
    const format =
      /^(PDF|PNG|JPE?G|WEBP|TXT|MD|CSV|DOCX?|XLSX?|PPTX?|ZIP)$/.test(extension)
        ? extension
        : null;
    return {
      id: r.id,
      title: r.title,
      kind: r.kind,
      text: r.summary,
      tags: parsed(r.tags),
      featured: !!r.featured,
      icon: r.icon,
      code: r.english === "PERSONAL COLLECTION" ? format || "NOTE" : r.code,
      english: r.english,
      version: r.version,
      updatedAt: r.updated_at,
      format,
      profile: {
        roles,
        tasks,
        primarySkill,
        skills,
        tools,
        aliases: profileFor(r.id).aliases,
      },
    };
  });
  return { items, discovery: publicDiscovery };
}
function resource(r) {
  return {
    id: r.id,
    title: r.title,
    kind: r.kind,
    text: r.summary,
    content: r.content,
    tags: parsed(r.tags),
    profile: profileFor(r.id, r.profile && parsed(r.profile)),
    steps: parsed(r.steps),
    tip: r.tip,
    code:
      r.english === "PERSONAL COLLECTION"
        ? r.file_name?.split(".").pop().toUpperCase() || "NOTE"
        : r.code,
    english: r.english,
    tone: r.tone,
    icon: r.icon,
    featured: !!r.featured,
    status: r.status,
    version: r.version,
    downloads: r.downloads,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    file: r.file_id ? "/api/resources/" + r.id + "/download" : null,
    fileName: r.file_name || null,
    fileSize: r.file_size || 0,
    mime: r.file_mime || null,
    format: r.file_name?.split(".").pop().toUpperCase() || null,
    preview:
      r.file_id && canPreview(r.file_mime)
        ? r.file_mime === "application/pdf"
          ? "/api/resources/" + r.id + "/preview"
          : "/reader?id=" + encodeURIComponent(r.id)
        : null,
  };
}
const selectResource =
  "SELECT r.*, d.profile, f.name AS file_name, f.size AS file_size, f.mime AS file_mime FROM resources r LEFT JOIN files f ON f.id=r.file_id LEFT JOIN resource_discovery d ON d.resource_id=r.id";
function metadata(d) {
  const title = clean(d.title, 120),
    kind = clean(d.kind, 30);
  if (title.length < 2) fail(400, "请填写至少 2 个字的资料标题。");
  if (!kinds.includes(kind)) fail(400, "请选择有效分类。");
  return {
    title,
    kind,
    status: ["draft", "published", "archived"].includes(d.status)
      ? d.status
      : "draft",
    summary: clean(d.summary, 500),
    content: clean(d.content, 50000),
    tags: JSON.stringify(
      (Array.isArray(d.tags) ? d.tags : String(d.tags || "").split(/[,，]/))
        .map((x) => clean(x, 24))
        .filter(Boolean)
        .slice(0, 8),
    ),
    featured: d.featured ? 1 : 0,
    version: clean(d.version, 30) || "1.0",
  };
}
function fileType(name, b) {
  const ext = name.split(".").pop().toLowerCase(),
    types = {
      pdf: "application/pdf",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      txt: "text/plain; charset=utf-8",
      md: "text/plain; charset=utf-8",
      csv: "text/csv; charset=utf-8",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      xlsx: sheetType,
      pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      doc: "application/msword",
      xls: "application/vnd.ms-excel",
      ppt: "application/vnd.ms-powerpoint",
      zip: "application/zip",
    };
  if (!types[ext])
    fail(400, "支持 PDF、图片、文本、Markdown、CSV、Office 文档及 ZIP 文件。");
  if (ext === "pdf" && String.fromCharCode(...b.slice(0, 5)) !== "%PDF-")
    fail(400, "文件内容与 PDF 格式不符。");
  if (
    ["xlsx", "docx", "pptx", "zip"].includes(ext) &&
    !(b[0] === 80 && b[1] === 75)
  )
    fail(400, "文件格式与扩展名不符。");
  if (["doc", "xls", "ppt"].includes(ext) && !(b[0] === 208 && b[1] === 207))
    fail(400, "Office 文件格式不正确。");
  if (
    ext === "png" &&
    !(b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71)
  )
    fail(400, "PNG 图片格式不正确。");
  if (["jpg", "jpeg"].includes(ext) && !(b[0] === 255 && b[1] === 216))
    fail(400, "JPEG 图片格式不正确。");
  if (
    ext === "webp" &&
    !(
      String.fromCharCode(...b.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...b.slice(8, 12)) === "WEBP"
    )
  )
    fail(400, "WebP 图片格式不正确。");
  if (["txt", "md", "csv"].includes(ext)) {
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(b);
    } catch {
      fail(400, "文本文件请使用 UTF-8 编码。");
    }
  }
  return types[ext];
}
async function deleteUnusedFile(db, fileId) {
  await db
    .prepare(
      "DELETE FROM files WHERE id=? AND NOT EXISTS(SELECT 1 FROM resources WHERE file_id=?)",
    )
    .bind(fileId, fileId)
    .run();
}
async function upload(request, db, existing) {
  if (Number(request.headers.get("Content-Length")) > MAX_FILE + 200000)
    fail(413, "单份文件最多 10 MB。");
  let form, data;
  try {
    form = await request.formData();
    data = JSON.parse(String(form.get("metadata") || "{}"));
  } catch {
    fail(400, "资料信息格式不正确。");
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    fail(400, "资料信息格式不正确。");
  const prior =
    existing &&
    profileFor(existing.id, existing.profile && parsed(existing.profile));
  const hasProfile =
    data.profile &&
    typeof data.profile === "object" &&
    !Array.isArray(data.profile);
  const assignment = hasProfile
    ? profileFor(existing?.id, data.profile)
    : prior;
  if (hasProfile && !Object.hasOwn(data.profile, "tools") && prior)
    assignment.tools = prior.tools;
  if (
    (hasProfile &&
      Object.hasOwn(data.profile, "primarySkill") &&
      data.profile.primarySkill !== assignment.primarySkill) ||
    (data.status === "published" && !assignment?.primarySkill)
  ) {
    fail(400, "请为发布的资料选择一项主要能力。");
  }
  const m = metadata(data),
    file = form.get("file");
  let fileId = existing?.file_id || null,
    createdFile = null;
  if (file && typeof file.arrayBuffer === "function" && file.size) {
    if (file.size > MAX_FILE) fail(413, "单份文件最多 10 MB。");
    const bytes = new Uint8Array(await file.arrayBuffer()),
      name = clean(file.name.replace(/[\\/\x00-\x1f\x7f]/g, "_"), 180),
      mime = fileType(name, bytes);
    fileId = id();
    createdFile = fileId;
    await db
      .prepare(
        "INSERT INTO files(id,name,mime,size,created_at) VALUES(?,?,?,?,?)",
      )
      .bind(fileId, name, mime, file.size, now())
      .run();
    try {
      for (let s = 0; s < bytes.length; s += CHUNK)
        await db
          .prepare(
            "INSERT INTO file_chunks(file_id,chunk_no,data) VALUES(?,?,?)",
          )
          .bind(fileId, Math.floor(s / CHUNK), bytes.slice(s, s + CHUNK).buffer)
          .run();
    } catch (e) {
      await db.prepare("DELETE FROM files WHERE id=?").bind(fileId).run();
      throw e;
    }
  }
  const resourceId = existing?.id || id(),
    time = now();
  try {
    const write = existing
      ? db
          .prepare(
            "UPDATE resources SET title=?,kind=?,summary=?,content=?,tags=?,featured=?,status=?,file_id=?,version=?,updated_at=? WHERE id=?",
          )
          .bind(
            m.title,
            m.kind,
            m.summary,
            m.content,
            m.tags,
            m.featured,
            m.status,
            fileId,
            m.version,
            time,
            resourceId,
          )
      : db
          .prepare(
            "INSERT INTO resources(id,title,kind,summary,content,tags,featured,status,file_id,version,code,english,tone,icon,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
          )
          .bind(
            resourceId,
            m.title,
            m.kind,
            m.summary,
            m.content,
            m.tags,
            m.featured,
            m.status,
            fileId,
            m.version,
            m.kind === "模板" ? "TEMPLATE" : "DOC",
            "PERSONAL COLLECTION",
            "green",
            "file",
            time,
            time,
          );
    // Editors opened before this update omit profile; preserve their existing assignments.
    if (hasProfile) {
      await db.batch([
        write,
        db
          .prepare(
            "INSERT INTO resource_discovery(resource_id,profile) VALUES (?,?) ON CONFLICT(resource_id) DO UPDATE SET profile=excluded.profile",
          )
          .bind(resourceId, JSON.stringify(assignment)),
      ]);
    } else await write.run();
  } catch (e) {
    if (createdFile)
      await db.prepare("DELETE FROM files WHERE id=?").bind(createdFile).run();
    throw e;
  }
  if (existing?.file_id && existing.file_id !== fileId)
    await deleteUnusedFile(db, existing.file_id);
  return resourceId;
}
async function serveFile(request, db, item, preview) {
  const file = await db
    .prepare("SELECT * FROM files WHERE id=?")
    .bind(item.file_id)
    .first();
  if (!file) fail(404, "附件不存在。");
  if (preview && !canPreview(file.mime))
    fail(415, "此格式请下载后在本机打开。");
  let start = 0,
    end = file.size - 1,
    status = 200;
  const range = request.headers.get("Range");
  if (range) {
    const m = range.match(/^bytes=(\d*)-(\d*)$/);
    if (!m || (!m[1] && !m[2]))
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": "bytes */" + file.size },
      });
    if (!m[1] && m[2]) start = Math.max(0, file.size - Number(m[2]));
    else {
      start = Number(m[1] || 0);
      if (m[2]) end = Math.min(end, Number(m[2]));
    }
    if (start > end || start >= file.size)
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": "bytes */" + file.size },
      });
    status = 206;
  }
  const headers = {
    "Content-Type":
      preview && file.mime.startsWith("text/")
        ? "text/plain; charset=utf-8"
        : file.mime,
    "Content-Disposition":
      (preview ? "inline" : "attachment") +
      "; filename*=UTF-8''" +
      encodeURIComponent(file.name).replace(/'/g, "%27"),
    "Content-Length": String(end - start + 1),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Content-Security-Policy":
      file.mime === "application/pdf"
        ? "frame-ancestors 'self'; default-src 'none'; object-src 'self'"
        : "sandbox; default-src 'none'; style-src 'unsafe-inline'",
  };
  if (status === 206)
    headers["Content-Range"] = "bytes " + start + "-" + end + "/" + file.size;
  if (request.method === "HEAD") return new Response(null, { status, headers });
  let chunkNo = Math.floor(start / CHUNK),
    offset = chunkNo * CHUNK;
  const stream = new ReadableStream({
    async pull(c) {
      try {
        if (offset > end) {
          c.close();
          return;
        }
        const row = await db
          .prepare(
            "SELECT data FROM file_chunks WHERE file_id=? AND chunk_no=?",
          )
          .bind(file.id, chunkNo)
          .first();
        if (!row) throw new Error("Missing file chunk");
        const bytes = new Uint8Array(row.data);
        c.enqueue(
          bytes.slice(
            Math.max(0, start - offset),
            Math.min(bytes.length, end - offset + 1),
          ),
        );
        offset += bytes.length;
        chunkNo++;
        if (offset > end) c.close();
      } catch (e) {
        c.error(e);
      }
    },
  });
  if (!preview && start === 0)
    await db
      .prepare("UPDATE resources SET downloads=downloads+1 WHERE id=?")
      .bind(item.id)
      .run();
  return new Response(stream, { status, headers });
}
export async function api(request, env, ctx) {
  if (!env.DB) fail(503, "资料库正在初始化，请稍后刷新。");
  const db = env.DB;
  await initialize(db);
  const url = new URL(request.url),
    path = url.pathname,
    method = request.method,
    ip = request.headers.get("CF-Connecting-IP") || "local";
  if (
    !["GET", "HEAD", "OPTIONS"].includes(method) &&
    request.headers.get("Origin") !== url.origin
  )
    fail(403, "请求来源验证失败，请刷新后重试。");
  if (path === "/api/health")
    return json({ ok: true, version: "personal-library-2.10" });
  if (path === "/api/catalog" && method === "GET")
    return json(await publicCatalog(db));
  if (path === "/api/auth/session" && method === "GET") {
    const u = await currentUser(request, db);
    return json({ user: u ? safeUser(u) : null });
  }
  if (path === "/api/auth/register" && method === "POST") {
    await limit(db, "register:" + ip, 5, 3600000);
    const d = account(await body(request));
    if (
      await db
        .prepare("SELECT id FROM users WHERE username=?")
        .bind(d.username)
        .first()
    )
      fail(409, "该用户名已被使用。");
    const userId = id();
    const created = await db
      .prepare(
        "INSERT INTO users(id,username,display_name,password_hash,created_at) VALUES(?,?,?,?,?) ON CONFLICT(username) DO NOTHING",
      )
      .bind(
        userId,
        d.username,
        d.displayName,
        await hashPassword(d.password),
        now(),
      )
      .run();
    if (!created.meta.changes) fail(409, "该用户名已被使用。");
    await audit(db, { id: userId }, "register", userId);
    return json(
      {
        user: {
          id: userId,
          username: d.username,
          displayName: d.displayName,
          role: "member",
        },
      },
      201,
      { "Set-Cookie": await newSession(db, userId) },
    );
  }
  if (path === "/api/auth/setup" && method === "POST") {
    await limit(db, "setup:" + ip, 8, 3600000);
    const input = await body(request);
    if (
      !env.ADMIN_SETUP_HASH ||
      (await digest(String(input.token || ""))) !== env.ADMIN_SETUP_HASH
    )
      fail(403, "管理员邀请链接无效。");
    if (
      await db
        .prepare("SELECT id FROM users WHERE role='admin' LIMIT 1")
        .first()
    )
      fail(409, "管理员已创建，请使用管理端登录。");
    const d = account(input),
      userId = id(),
      hash = await hashPassword(d.password);
    const r = await db
      .prepare(
        "INSERT INTO users(id,username,display_name,password_hash,role,created_at) SELECT ?,?,?,?,'admin',? WHERE NOT EXISTS(SELECT 1 FROM users WHERE role='admin') ON CONFLICT(username) DO NOTHING",
      )
      .bind(userId, d.username, d.displayName, hash, now())
      .run();
    if (!r.meta.changes)
      fail(409, "管理员已创建，或用户名已被使用。请使用独立的管理员用户名。");
    await audit(db, { id: userId }, "admin_setup", userId);
    return json(
      {
        user: {
          id: userId,
          username: d.username,
          displayName: d.displayName,
          role: "admin",
        },
      },
      201,
      { "Set-Cookie": await newSession(db, userId) },
    );
  }
  if (path === "/api/auth/login" && method === "POST") {
    const d = await body(request),
      username = clean(d.username, 33).toLowerCase(),
      password = String(d.password || "");
    await limit(db, "login-ip:" + ip, 30, 900000);
    await limit(db, "login-account:" + username, 12, 900000);
    if (password.length > 128) fail(400, "用户名或密码不正确。");
    const u = await db
      .prepare("SELECT * FROM users WHERE username=?")
      .bind(username)
      .first();
    if (
      !u ||
      u.status !== "active" ||
      !(await verifyPassword(password, u.password_hash))
    )
      fail(401, "用户名或密码不正确，或账号已停用。");
    await db
      .prepare("UPDATE users SET last_login=? WHERE id=?")
      .bind(now(), u.id)
      .run();
    return json({ user: safeUser(u) }, 200, {
      "Set-Cookie": await newSession(db, u.id),
    });
  }
  if (path === "/api/auth/logout" && method === "POST") {
    const token = (request.headers.get("Cookie") || "")
      .split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith("ql_session="))
      ?.slice(11);
    if (token)
      await db
        .prepare("DELETE FROM sessions WHERE token_hash=?")
        .bind(await digest(token))
        .run();
    return json({ ok: true }, 200, { "Set-Cookie": clearCookie });
  }
  const user = await currentUser(request, db);
  if (!user) fail(401, "请登录后查看完整资料或使用个人功能。");
  if (path === "/api/auth/account" && method === "DELETE") {
    if (user.role === "admin") fail(400, "站点管理员不能自行注销。");
    await limit(db, "close-account:" + user.id, 5, 3600000);
    const d = await body(request),
      record = await db
        .prepare("SELECT password_hash FROM users WHERE id=?")
        .bind(user.id)
        .first();
    if (
      !(await verifyPassword(
        String(d.password || "").slice(0, 128),
        record.password_hash,
      ))
    )
      fail(400, "密码不正确。");
    await audit(db, user, "account_delete", user.id);
    await db.prepare("DELETE FROM users WHERE id=?").bind(user.id).run();
    return json({ ok: true }, 200, { "Set-Cookie": clearCookie });
  }
  if (path === "/api/auth/profile" && method === "PATCH") {
    const d = await body(request),
      name = clean(d.displayName, 40);
    if (!name) fail(400, "请填写昵称。");
    await db
      .prepare("UPDATE users SET display_name=? WHERE id=?")
      .bind(name, user.id)
      .run();
    return json({ user: { ...safeUser(user), displayName: name } });
  }
  if (path === "/api/auth/password" && method === "POST") {
    await limit(db, "password:" + user.id, 5, 3600000);
    const d = await body(request),
      password = String(d.password || "");
    if (password.length < 12 || password.length > 128)
      fail(400, "新密码长度须为 12–128 位。");
    const record = await db
      .prepare("SELECT password_hash FROM users WHERE id=?")
      .bind(user.id)
      .first();
    if (
      !(await verifyPassword(String(d.oldPassword || ""), record.password_hash))
    )
      fail(400, "原密码不正确。");
    await db.batch([
      db
        .prepare("UPDATE users SET password_hash=? WHERE id=?")
        .bind(await hashPassword(password), user.id),
      db.prepare("DELETE FROM sessions WHERE user_id=?").bind(user.id),
    ]);
    await audit(db, user, "password_change", user.id);
    return json({ ok: true }, 200, {
      "Set-Cookie": await newSession(db, user.id),
    });
  }
  if (path === "/api/resources" && method === "GET") {
    const r = await db
      .prepare(
        selectResource +
          " WHERE r.status='published' ORDER BY r.featured DESC,r.updated_at DESC,r.id",
      )
      .all();
    const progress = await db
      .prepare("SELECT skill_id FROM skill_progress WHERE user_id=?")
      .bind(user.id)
      .all();
    return json({
      items: r.results.map(resource),
      kinds,
      discovery,
      completed: progress.results.map((row) => row.skill_id),
    });
  }
  if (path === "/api/assessments") {
    if (method === "GET") {
      const before = Number(url.searchParams.get("before"));
      if (!Number.isSafeInteger(before) || before < 0)
        fail(400, "记录页码无效。");
      return json(await readAssessments(db, user.id, before));
    }
    if (method === "POST") {
      const { levels } = await body(request);
      if (!validLevels(levels)) fail(400, "请为六项能力分别选择一个等级。");
      await limit(db, "assessment:" + user.id, 60, 3600000);
      await saveAssessment(db, user.id, levels, now());
      return json(await readAssessments(db, user.id), 201);
    }
    if (method === "DELETE") {
      if ((await body(request)).clearAll !== true)
        fail(400, "请确认清空自查数据。");
      await deleteAssessments(db, user.id);
      return json(await readAssessments(db, user.id));
    }
  }
  const review = path.match(/^\/api\/assessments\/([1-9][0-9]*)$/);
  if (review && method === "DELETE") {
    const key = Number(review[1]);
    if (!Number.isSafeInteger(key)) fail(400, "记录编号无效。");
    const result = await deleteAssessments(db, user.id, key);
    if (!result.meta.changes) fail(404, "记录已不存在，请重新打开成长中心。");
    return json({ ok: true });
  }
  const skill = path.match(/^\/api\/progress\/([a-z]+)$/);
  if (skill && ["PUT", "DELETE"].includes(method)) {
    if (!discovery.skills.some((x) => x.id === skill[1]))
      fail(404, "未找到这项能力。");
    await setMastery(db, user.id, skill[1], method === "PUT", now());
    return json({ ok: true });
  }
  const fm = path.match(/^\/api\/resources\/([^/]+)\/(download|preview)$/);
  if (fm && ["GET", "HEAD"].includes(method)) {
    const item = await db
      .prepare("SELECT * FROM resources WHERE id=?")
      .bind(fm[1])
      .first();
    if (!item || (item.status !== "published" && user.role !== "admin"))
      fail(404, "资料不存在或暂未发布。");
    return serveFile(request, db, item, fm[2] === "preview");
  }
  if (path === "/api/favorites" && method === "GET") {
    const r = await db
      .prepare(
        "SELECT f.resource_id,f.created_at FROM favorites f JOIN resources r ON r.id=f.resource_id WHERE f.user_id=? AND r.status='published'",
      )
      .bind(user.id)
      .all();
    return json({
      ids: r.results.map((x) => x.resource_id),
      savedAt: Object.fromEntries(
        r.results.map((x) => [x.resource_id, x.created_at]),
      ),
    });
  }
  const fav = path.match(/^\/api\/favorites\/([^/]+)$/);
  if (fav && ["PUT", "DELETE"].includes(method)) {
    if (
      !(await db
        .prepare("SELECT id FROM resources WHERE id=? AND status='published'")
        .bind(fav[1])
        .first())
    )
      fail(404, "资料不存在。");
    if (method === "PUT")
      await db
        .prepare(
          "INSERT OR IGNORE INTO favorites(user_id,resource_id,created_at) VALUES(?,?,?)",
        )
        .bind(user.id, fav[1], now())
        .run();
    else
      await db
        .prepare("DELETE FROM favorites WHERE user_id=? AND resource_id=?")
        .bind(user.id, fav[1])
        .run();
    return json({ ok: true });
  }
  if (!path.startsWith("/api/admin/")) fail(404, "接口不存在。");
  if (user.role !== "admin") fail(403, "只有管理员可以执行此操作。");
  if (path === "/api/admin/stats" && method === "GET") {
    const q = [
      "SELECT COUNT(*) AS value FROM resources",
      "SELECT COUNT(*) AS value FROM resources WHERE status='published'",
      "SELECT COUNT(*) AS value FROM users WHERE role='member'",
      "SELECT COALESCE(SUM(downloads),0) AS value FROM resources",
      "SELECT COALESCE(SUM(size),0) AS value FROM files",
    ];
    const s = await db.batch(q.map((x) => db.prepare(x)));
    return json(
      Object.fromEntries(
        ["resources", "published", "members", "downloads", "storage"].map(
          (k, i) => [k, s[i].results[0].value],
        ),
      ),
    );
  }
  if (path === "/api/admin/resources" && method === "GET") {
    const r = await db
      .prepare(selectResource + " ORDER BY r.updated_at DESC")
      .all();
    return json({ items: r.results.map(resource), kinds, discovery });
  }
  if (path === "/api/admin/resources" && method === "POST") {
    await limit(db, "upload:" + user.id, 100, 3600000);
    const resourceId = await upload(request, db, null);
    await audit(db, user, "resource_create", resourceId);
    return json({ id: resourceId }, 201);
  }
  const ar = path.match(/^\/api\/admin\/resources\/([^/]+)$/);
  if (ar) {
    const item = await db
      .prepare(selectResource + " WHERE r.id=?")
      .bind(ar[1])
      .first();
    if (!item) fail(404, "资料不存在。");
    if (method === "PUT") {
      await upload(request, db, item);
      await audit(db, user, "resource_update", item.id);
      return json({ ok: true });
    }
    if (method === "PATCH") {
      const d = await body(request);
      if (!["draft", "published", "archived"].includes(d.status))
        fail(400, "状态不正确。");
      if (
        d.status === "published" &&
        !profileFor(item.id, item.profile && parsed(item.profile)).primarySkill
      )
        fail(400, "请先编辑资料并选择一项主要能力。");
      await db
        .prepare("UPDATE resources SET status=?,updated_at=? WHERE id=?")
        .bind(d.status, now(), item.id)
        .run();
      await audit(db, user, "resource_" + d.status, item.id);
      return json({ ok: true });
    }
    if (method === "DELETE") {
      await db.prepare("DELETE FROM resources WHERE id=?").bind(item.id).run();
      if (item.file_id) await deleteUnusedFile(db, item.file_id);
      await audit(db, user, "resource_delete", item.id);
      return json({ ok: true });
    }
  }
  if (path === "/api/admin/users" && method === "GET") {
    const q = clean(url.searchParams.get("q"), 80),
      p = Math.max(1, Number(url.searchParams.get("page")) || 1);
    const r = await db
      .prepare(
        "SELECT id,username,display_name,role,status,created_at,last_login FROM users WHERE instr(lower(username||display_name),lower(?))>0 ORDER BY created_at DESC LIMIT 50 OFFSET ?",
      )
      .bind(q, (p - 1) * 50)
      .all();
    return json({ users: r.results, page: p });
  }
  const au = path.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (au && method === "PATCH") {
    const d = await body(request),
      target = await db
        .prepare("SELECT id,role FROM users WHERE id=?")
        .bind(au[1])
        .first();
    if (!target) fail(404, "用户不存在。");
    if (target.role === "admin") fail(400, "管理员账号请通过个人设置修改。");
    const statements = [];
    if (d.status) {
      if (!["active", "disabled"].includes(d.status))
        fail(400, "用户状态不正确。");
      statements.push(
        db
          .prepare("UPDATE users SET status=? WHERE id=?")
          .bind(d.status, target.id),
      );
    }
    if (d.displayName)
      statements.push(
        db
          .prepare("UPDATE users SET display_name=? WHERE id=?")
          .bind(clean(d.displayName, 40), target.id),
      );
    if (d.password) {
      const password = String(d.password);
      if (password.length < 12 || password.length > 128)
        fail(400, "密码长度须为 12–128 位。");
      statements.push(
        db
          .prepare("UPDATE users SET password_hash=? WHERE id=?")
          .bind(await hashPassword(password), target.id),
      );
    }
    if (!statements.length) fail(400, "没有需要修改的内容。");
    if (d.status === "disabled" || d.password)
      statements.push(
        db.prepare("DELETE FROM sessions WHERE user_id=?").bind(target.id),
      );
    await db.batch(statements);
    await audit(
      db,
      user,
      d.password ? "user_password_reset" : "user_update",
      target.id,
    );
    return json({ ok: true });
  }
  if (path === "/api/admin/logs" && method === "GET") {
    const r = await db
      .prepare(
        "SELECT l.*,u.username FROM audit_log l LEFT JOIN users u ON u.id=l.user_id ORDER BY l.created_at DESC LIMIT 100",
      )
      .all();
    return json({ logs: r.results });
  }
  fail(404, "接口不存在。");
}
