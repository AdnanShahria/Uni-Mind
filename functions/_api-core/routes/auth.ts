import {
  hashPassword,
  generateSalt,
  signToken,
  generateUUID,
  getJwtSecret,
  requireAuth,
  jsonResponse,
  sanitizeUser,
  timingSafeEqualStr,
} from '../utils';
import type { Env } from '../index';

function buildAuthUserPayload(row: any) {
  let badges: any[] = [];
  if (typeof row.badges === 'string') {
    try { badges = JSON.parse(row.badges); } catch { badges = []; }
  } else if (Array.isArray(row.badges)) {
    badges = row.badges;
  }
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    institution: row.institution,
    district: row.district || '',
    country: row.country || '',
    major: row.major,
    session: row.session || '',
    role: row.role,
    bio: row.bio || '',
    avatar_url: row.avatar_url || null,
    cover_url: row.cover_url || null,
    website_url: row.website_url || null,
    knowledge_score: Number(row.knowledge_score || 0),
    study_streak: Number(row.study_streak || 0),
    verified_educator: Boolean(row.verified_educator),
    status: row.status || 'active',
    badges,
    created_at: row.created_at,
  };
}

async function verifyPasswordMatch(password: string, storedPasswordData: string): Promise<boolean> {
  if (!storedPasswordData) return false;
  if (storedPasswordData.includes(':')) {
    const [salt, storedHash] = storedPasswordData.split(':');
    const computedHash = await hashPassword(password, salt);
    return timingSafeEqualStr(computedHash, storedHash);
  }
  // Legacy fallback (SHA-256)
  const msgUint8 = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const legacyHash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return timingSafeEqualStr(legacyHash, storedPasswordData);
}

export async function handleAuthRoutes(url: URL, request: Request, db: any, env: Env): Promise<Response | null> {
  if (!url.pathname.startsWith('/auth/')) return null;

  let jwtSecret: string;
  try {
    jwtSecret = getJwtSecret(env);
  } catch (err: any) {
    return jsonResponse({ error: err.message }, 500);
  }

  // POST /auth/register
  if (url.pathname === "/auth/register" && request.method === "POST") {
    try {
      const body: any = await request.json();
      const { name, institution, district, country, major, session, role, password } = body;
      const email = body.email?.trim().toLowerCase();

      if (!email || !password || !name) {
        return jsonResponse({ error: "Missing required fields" }, 400);
      }
      if (String(password).length < 6) {
        return jsonResponse({ error: "Password must be at least 6 characters" }, 400);
      }
      // Prevent self-registration as admin
      const requestedRole = String(role || 'Undergraduate').trim();
      const safeRole = requestedRole.toLowerCase() === 'admin' ? 'Undergraduate' : requestedRole;

      const salt = generateSalt();
      const hashedPassword = await hashPassword(password, salt);
      const combinedPasswordData = `${salt}:${hashedPassword}`;
      const userId = generateUUID();

      if (!db) {
        return jsonResponse({ error: "Database unavailable. Please try again later." }, 503);
      }

      const existingUser = await db.execute({
        sql: "SELECT id FROM users WHERE email = ?",
        args: [email],
      });

      if (existingUser.rows.length > 0) {
        return jsonResponse({ error: "User already exists" }, 400);
      }

      await db.execute({
        sql: `INSERT INTO users (
          id, email, password_hash, name, institution, district, country, major, session, role,
          knowledge_score, study_streak, badges, status, verified_educator
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, '[]', 'active', 0)`,
        args: [
          userId, email, combinedPasswordData, name.trim(), institution || '',
          district || '', country || '', major || '', session || '', safeRole,
        ],
      });

      const token = await signToken({ userId, email }, jwtSecret);
      return jsonResponse({
        success: true,
        message: "Registered successfully!",
        token,
        user: {
          id: userId,
          email,
          name: name.trim(),
          institution: institution || '',
          major: major || '',
          session: session || '',
          role: safeRole,
          knowledge_score: 0,
          study_streak: 0,
          verified_educator: false,
          badges: [],
          status: 'active',
        },
      });
    } catch (err: any) {
      return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
    }
  }

  // POST /auth/login
  if (url.pathname === "/auth/login" && request.method === "POST") {
    try {
      const body: any = await request.json();
      const { password } = body;
      const email = body.email?.trim().toLowerCase();

      if (!email || !password) {
        return jsonResponse({ error: "Email and password are required" }, 400);
      }

      if (!db) {
        return jsonResponse({ error: "Database unavailable" }, 503);
      }

      const result = await db.execute({
        sql: "SELECT * FROM users WHERE email = ?",
        args: [email],
      });

      if (result.rows.length === 0) {
        return jsonResponse({ error: "Invalid email or password" }, 401);
      }

      const userRow = result.rows[0];
      const isValid = await verifyPasswordMatch(password, String(userRow.password_hash || ''));
      if (!isValid) {
        return jsonResponse({ error: "Invalid email or password" }, 401);
      }

      if (String(userRow.status || 'active').toLowerCase() === 'suspended') {
        return jsonResponse({ error: "Your account has been suspended. Please contact an administrator." }, 403);
      }

      const token = await signToken({ userId: userRow.id, email: userRow.email }, jwtSecret);
      return jsonResponse({
        success: true,
        message: "Authorized successfully!",
        token,
        user: buildAuthUserPayload(userRow),
      });
    } catch (err: any) {
      return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
    }
  }

  // GET /auth/me
  if (url.pathname === "/auth/me" && request.method === "GET") {
    const auth = await requireAuth(request, env);
    if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);
    if (!db) return jsonResponse({ error: "Database unavailable" }, 503);

    try {
      const res = await db.execute({
        sql: "SELECT * FROM users WHERE id = ?",
        args: [auth.userId],
      });
      if (res.rows.length === 0) {
        return jsonResponse({ error: "User not found" }, 404);
      }
      const userRow = res.rows[0];
      if (String(userRow.status || 'active').toLowerCase() === 'suspended') {
        return jsonResponse({ error: "Account suspended" }, 403);
      }
      return jsonResponse({ success: true, user: buildAuthUserPayload(sanitizeUser(userRow)) });
    } catch (err: any) {
      return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
    }
  }

  // POST /auth/change-password
  if (url.pathname === "/auth/change-password" && request.method === "POST") {
    const auth = await requireAuth(request, env);
    if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);
    if (!db) return jsonResponse({ error: "Database unavailable" }, 503);

    try {
      const body: any = await request.json();
      const { currentPassword, newPassword } = body;
      if (!currentPassword || !newPassword) {
        return jsonResponse({ error: "Current password and new password are required" }, 400);
      }
      if (String(newPassword).length < 6) {
        return jsonResponse({ error: "New password must be at least 6 characters" }, 400);
      }

      const res = await db.execute({
        sql: "SELECT id, password_hash FROM users WHERE id = ?",
        args: [auth.userId],
      });
      if (res.rows.length === 0) {
        return jsonResponse({ error: "User not found" }, 404);
      }

      const ok = await verifyPasswordMatch(currentPassword, String(res.rows[0].password_hash || ''));
      if (!ok) {
        return jsonResponse({ error: "Current password is incorrect" }, 401);
      }

      const newSalt = generateSalt();
      const newHash = await hashPassword(newPassword, newSalt);
      await db.execute({
        sql: "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
        args: [`${newSalt}:${newHash}`, new Date().toISOString(), auth.userId],
      });

      return jsonResponse({ success: true, message: "Password updated successfully" });
    } catch (err: any) {
      return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
    }
  }

  // POST /auth/change-email
  if (url.pathname === "/auth/change-email" && request.method === "POST") {
    const auth = await requireAuth(request, env);
    if (!auth) return jsonResponse({ error: "Unauthorized" }, 401);
    if (!db) return jsonResponse({ error: "Database unavailable" }, 503);

    try {
      const body: any = await request.json();
      const newEmail = String(body.newEmail || body.email || '').trim().toLowerCase();
      if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        return jsonResponse({ error: "A valid email address is required" }, 400);
      }

      const exists = await db.execute({
        sql: "SELECT id FROM users WHERE email = ? AND id != ?",
        args: [newEmail, auth.userId],
      });
      if (exists.rows.length > 0) {
        return jsonResponse({ error: "Email address is already in use" }, 409);
      }

      await db.execute({
        sql: "UPDATE users SET email = ?, updated_at = ? WHERE id = ?",
        args: [newEmail, new Date().toISOString(), auth.userId],
      });

      const updatedRes = await db.execute({
        sql: "SELECT * FROM users WHERE id = ?",
        args: [auth.userId],
      });
      const token = await signToken({ userId: auth.userId, email: newEmail }, jwtSecret);
      return jsonResponse({
        success: true,
        message: "Email updated successfully",
        token,
        user: buildAuthUserPayload(updatedRes.rows[0]),
      });
    } catch (err: any) {
      return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
    }
  }

  return null;
}
