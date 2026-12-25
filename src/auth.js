const encoder = new TextEncoder();
const bytesToHex = (buffer) =>
  Array.from(new Uint8Array(buffer), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
const fromHex = (s) =>
  new Uint8Array(s.match(/.{2}/g).map((x) => parseInt(x, 16)));
export const randomToken = () =>
  bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
export const digest = async (text) =>
  bytesToHex(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
export async function hashPassword(
  password,
  salt = randomToken(),
  iterations = 100000,
) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: fromHex(salt), iterations },
    key,
    256,
  );
  return "pbkdf2-sha256$" + iterations + "$" + salt + "$" + bytesToHex(bits);
}
export async function verifyPassword(password, encoded) {
  const parts = encoded.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2-sha256") return false;
  const computed = await hashPassword(password, parts[2], Number(parts[1]));
  const a = encoder.encode(computed),
    b = encoder.encode(encoded);
  return a.length === b.length && crypto.subtle.timingSafeEqual(a, b);
}
export async function currentUser(request, db) {
  const token = (request.headers.get("Cookie") || "")
    .split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith("ql_session="))
    ?.slice(11);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return db
    .prepare(
      "SELECT u.id,u.username,u.display_name,u.role,u.status FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.status='active'",
    )
    .bind(await digest(token), Date.now())
    .first();
}
export async function newSession(db, userId) {
  const token = randomToken();
  await db
    .prepare(
      "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
    )
    .bind(await digest(token), userId, Date.now() + 7 * 86400000)
    .run();
  return (
    "ql_session=" +
    token +
    "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800"
  );
}
export const clearCookie =
  "ql_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";
