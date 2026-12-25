export const mockUsers = new Map<string, any>();
export const mockMetadataRequests = new Map<string, any>();

export function generateUUID(): string {
  return crypto.randomUUID();
}

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, apikey, Authorization",
};

export function jsonResponse(
  data: any,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      ...extraHeaders,
    },
  });
}

export function getJwtSecret(env: { JWT_SECRET?: string; TURSO_AUTH_TOKEN?: string }): string {
  const secret = env?.JWT_SECRET?.trim();
  if (secret) {
    return secret;
  }
  const tursoToken = env?.TURSO_AUTH_TOKEN?.trim();
  if (tursoToken) {
    return `unimind-derived-jwt:${tursoToken}`;
  }
  throw new Error("Server misconfiguration: JWT_SECRET is not set.");
}

function encodeBase64Url(source: Uint8Array | string): string {
  const uint8Array = typeof source === 'string'
    ? new TextEncoder().encode(source)
    : source;
  let binary = '';
  for (let i = 0; i < uint8Array.byteLength; i++) {
    binary += String.fromCharCode(uint8Array[i]);
  }
  return btoa(binary)
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function decodeBase64Url(source: string): Uint8Array {
  const base64 = source.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (base64.length % 4)) % 4;
  const padded = base64 + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Generate a random salt (hex string)
export function generateSalt(length = 16): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Hash password with salt using PBKDF2-SHA256 (100,000 iterations, 256-bit)
export async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );

  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'HMAC', hash: 'SHA-256', length: 256 },
    true,
    ['sign']
  );

  const exportedKey = await crypto.subtle.exportKey('raw', key);
  const hashArray = Array.from(new Uint8Array(exportedKey));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Constant-time string comparison for password hashes
export function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function signToken(payload: any, secret: string): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const encodedHeader = encodeBase64Url(JSON.stringify(header));
  const encodedPayload = encodeBase64Url(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 })
  ); // 7 days expiry

  const dataToSign = `${encodedHeader}.${encodedPayload}`;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(dataToSign));
  const encodedSignature = encodeBase64Url(new Uint8Array(signature));
  return `${dataToSign}.${encodedSignature}`;
}

export async function verifyToken(request: Request, secret: string): Promise<any | null> {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.substring(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const dataToSign = `${encodedHeader}.${encodedPayload}`;

  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const signatureBytes = decodeBase64Url(encodedSignature);
    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      signatureBytes as any,
      enc.encode(dataToSign)
    );

    if (!isValid) return null;

    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(encodedPayload)));
    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function requireAuth(
  request: Request,
  env: { JWT_SECRET?: string; TURSO_AUTH_TOKEN?: string }
): Promise<{ userId: string; email: string } | null> {
  const secret = getJwtSecret(env);
  const payload = await verifyToken(request, secret);
  if (!payload || !payload.userId) return null;
  return { userId: String(payload.userId), email: String(payload.email || '') };
}

export async function requireAdmin(
  request: Request,
  db: any,
  env: { JWT_SECRET?: string; TURSO_AUTH_TOKEN?: string }
): Promise<{ user: any | null; errorResponse: Response | null }> {
  let secret: string;
  try {
    secret = getJwtSecret(env);
  } catch (err: any) {
    return { user: null, errorResponse: jsonResponse({ error: err.message }, 500) };
  }

  const payload = await verifyToken(request, secret);
  if (!payload || !payload.userId) {
    return { user: null, errorResponse: jsonResponse({ error: "Unauthorized" }, 401) };
  }

  if (!db) {
    return { user: null, errorResponse: jsonResponse({ error: "Database unavailable" }, 503) };
  }

  try {
    const res = await db.execute({
      sql: "SELECT id, email, name, role, status FROM users WHERE id = ?",
      args: [payload.userId],
    });
    if (!res.rows || res.rows.length === 0) {
      return { user: null, errorResponse: jsonResponse({ error: "Unauthorized" }, 401) };
    }
    const row = res.rows[0];
    if (String(row.status || 'active').toLowerCase() === 'suspended') {
      return { user: null, errorResponse: jsonResponse({ error: "Account suspended" }, 403) };
    }
    if (String(row.role || '').toLowerCase() !== 'admin') {
      return { user: null, errorResponse: jsonResponse({ error: "Admin access required" }, 403) };
    }
    return { user: row, errorResponse: null };
  } catch (err: any) {
    return { user: null, errorResponse: jsonResponse({ error: err.message || "Auth check failed" }, 500) };
  }
}

export async function logAdminAudit(
  db: any,
  admin: { id: string; email: string },
  action: string,
  targetType: string | null,
  targetId: string | null,
  details: string | object | null
): Promise<void> {
  if (!db) return;
  try {
    const detailStr =
      details === null || details === undefined
        ? null
        : typeof details === 'string'
          ? details
          : JSON.stringify(details);
    await db.execute({
      sql: `INSERT INTO admin_audit_logs (id, admin_id, admin_email, action, target_type, target_id, details, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        generateUUID(),
        admin.id,
        admin.email,
        action,
        targetType,
        targetId,
        detailStr,
        new Date().toISOString(),
      ],
    });
  } catch (err) {
    console.error("[logAdminAudit] Failed:", err);
  }
}

export function sanitizeUser(row: any) {
  if (!row) return null;
  const copy = { ...row };
  delete copy.password_hash;
  return copy;
}
