import { api, ApiError, json } from "./api.js";
import { currentUser } from "./auth.js";
const legacyFiles = new Set([
  "/workbench",
  "/workbench.html",
  "/catalog.js",
  "/app.js",
  "/analysis.js",
  "/audits.js",
  "/records.js",
  "/tools.js",
  "/export.js",
]);
const security = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "same-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};
export default {
  async fetch(request, env, ctx) {
    let response;
    try {
      const url = new URL(request.url);
      const path = decodeURIComponent(url.pathname);
      if (path.startsWith("/api/")) response = await api(request, env, ctx);
      else if (path.startsWith("/templates/") || path === "/catalog-data.js")
        response = json({ error: "资料已迁移，请登录后从资料库访问。" }, 401);
      else if (legacyFiles.has(path)) {
        const user = env.DB
          ? await currentUser(request, env.DB).catch(() => null)
          : null;
        response =
          user?.role === "admin"
            ? await env.ASSETS.fetch(request)
            : json({ error: "请使用管理员账号访问。" }, user ? 403 : 401);
      } else response = await env.ASSETS.fetch(request);
    } catch (e) {
      if (!(e instanceof ApiError)) console.error("Request failed", e.message);
      response = json(
        {
          error:
            e instanceof ApiError ? e.message : "服务暂时不可用，请稍后重试。",
        },
        e instanceof ApiError ? e.status : 500,
      );
    }
    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(security)) headers.set(k, v);
    if (
      new URL(request.url).pathname.startsWith("/api/") ||
      legacyFiles.has(new URL(request.url).pathname)
    )
      headers.set("Cache-Control", "private, no-store");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
  async scheduled(event, env, ctx) {
    if (env.DB)
      ctx.waitUntil(
        env.DB.batch([
          env.DB.prepare("DELETE FROM sessions WHERE expires_at<?").bind(
            Date.now(),
          ),
          env.DB.prepare("DELETE FROM rate_limits WHERE expires_at<?").bind(
            Date.now(),
          ),
        ]),
      );
  },
};
