export const schema = [
  "CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, display_name TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('member','admin')), status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','disabled')), created_at TEXT NOT NULL, last_login TEXT)",
  "CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id)",
  "CREATE TABLE IF NOT EXISTS resources (id TEXT PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', content TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '[]', steps TEXT NOT NULL DEFAULT '[]', tip TEXT NOT NULL DEFAULT '', code TEXT NOT NULL DEFAULT '', english TEXT NOT NULL DEFAULT '', tone TEXT NOT NULL DEFAULT 'green', icon TEXT NOT NULL DEFAULT 'file', featured INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')), file_id TEXT, version TEXT NOT NULL DEFAULT '1.0', downloads INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS resources_status ON resources(status, updated_at)",
  "CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL, created_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS file_chunks (file_id TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE, chunk_no INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(file_id,chunk_no))",
  "CREATE TABLE IF NOT EXISTS favorites (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE, created_at TEXT NOT NULL, PRIMARY KEY(user_id,resource_id))",
  "CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires_at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS audit_log (id TEXT PRIMARY KEY, user_id TEXT, action TEXT NOT NULL, target TEXT, created_at TEXT NOT NULL)",
];

export const discoverySchema = [
  "CREATE TABLE IF NOT EXISTS resource_discovery (resource_id TEXT PRIMARY KEY REFERENCES resources(id) ON DELETE CASCADE, profile TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS skill_progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, skill_id TEXT NOT NULL, completed_at TEXT NOT NULL, PRIMARY KEY(user_id, skill_id))",
  "INSERT OR IGNORE INTO app_meta(key, value) VALUES('discovery_version', '1')",
];
