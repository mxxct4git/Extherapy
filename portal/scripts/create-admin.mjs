const supabaseUrl = (
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || ""
).replace(/\/$/, "");
const secretKey =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";

const username = (process.env.ADMIN_USERNAME || "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";
const displayName = (process.env.ADMIN_DISPLAY_NAME || username).trim();
const role = "site_admin";
const authEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();

function fail(message) {
  console.error(`\n创建管理员失败：${message}\n`);
  process.exit(1);
}

if (!supabaseUrl) {
  fail("缺少 SUPABASE_URL 或 VITE_SUPABASE_URL。");
}
if (!secretKey) {
  fail("缺少 SUPABASE_SECRET_KEY 或 SUPABASE_SERVICE_ROLE_KEY。请勿使用 anon/publishable key。");
}
if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)) {
  fail("ADMIN_USERNAME 必须为 3–32 位，只能包含小写字母、数字、点、下划线或连字符。");
}
if (password.length < 12) {
  fail("ADMIN_PASSWORD 至少需要 12 个字符。");
}
if (!displayName || displayName.length > 100) {
  fail("ADMIN_DISPLAY_NAME 不能为空且不能超过 100 个字符。");
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authEmail)) {
  fail("ADMIN_EMAIL 不能为空，并且必须是有效的邮箱地址。");
}

const commonHeaders = {
  apikey: secretKey,
  Authorization: `Bearer ${secretKey}`,
  "Content-Type": "application/json",
};

async function readResponse(response) {
  const body = await response.json().catch(() => null);
  if (response.ok) return body;

  const detail =
    body?.msg || body?.message || body?.error_description || body?.error || response.statusText;
  throw new Error(`${response.status} ${detail}`);
}

async function createAuthUser() {
  const response = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: commonHeaders,
    body: JSON.stringify({
      email: authEmail,
      password,
      email_confirm: true,
      app_metadata: { role },
      user_metadata: { username, display_name: displayName },
    }),
  });

  return readResponse(response);
}

async function createAdminProfile(userId) {
  const response = await fetch(`${supabaseUrl}/rest/v1/admin_profiles`, {
    method: "POST",
    headers: {
      ...commonHeaders,
      Prefer: "return=representation",
    },
    body: JSON.stringify({
      user_id: userId,
      username,
      display_name: displayName,
      is_active: true,
    }),
  });

  return readResponse(response);
}

async function deleteAuthUser(userId) {
  await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
    headers: commonHeaders,
  });
}

let authUserId;

try {
  const authResult = await createAuthUser();
  authUserId = authResult?.id || authResult?.user?.id;
  if (!authUserId) throw new Error("Supabase 未返回新用户 ID。");

  try {
    await createAdminProfile(authUserId);
  } catch (profileError) {
    await deleteAuthUser(authUserId);
    throw new Error(`admin_profiles 写入失败，已回滚 Auth 用户。${profileError.message}`);
  }

  console.log("\n管理员创建成功");
  console.log(`用户名：${username}`);
  console.log(`显示名称：${displayName}`);
  console.log(`角色：${role}`);
  console.log(`Auth 邮箱：${authEmail}`);
  console.log("\n密码未输出。现在可以删除 .env.admin.local 中的 ADMIN_PASSWORD。\n");
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
