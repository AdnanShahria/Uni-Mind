import {
  generateUUID,
  mockMetadataRequests,
  corsHeaders,
  jsonResponse,
  requireAdmin,
  logAdminAudit,
} from '../utils';

const ALLOWED_REQUEST_TYPES = new Set(['institution', 'major', 'session', 'role']);
const ALLOWED_ACTION_TYPES = new Set(['add', 'rename']);
const ALLOWED_STATUSES = new Set(['pending', 'approved', 'rejected']);

export async function handleMetadataRoutes(url: URL, request: Request, db: any, env?: any): Promise<Response | null> {
  // Public endpoint used by Registration form
  if (url.pathname === "/api/metadata/approved" && request.method === "GET") {
    try {
      let cache: any = null;
      let cacheKey: Request | null = null;

      if (typeof caches !== 'undefined') {
        const cacheUrl = new URL(request.url);
        cacheKey = new Request(cacheUrl.toString(), request);
        cache = (caches as any).default;
        if (cache) {
          const cachedResponse = await cache.match(cacheKey);
          if (cachedResponse) {
            return cachedResponse;
          }
        }
      }

      let rows: any[] = [];
      if (db) {
        const res = await db.execute("SELECT * FROM metadata_requests WHERE status IN ('approved', 'pending')");
        rows = res.rows;
      } else {
        rows = Array.from(mockMetadataRequests.values()).filter(
          (r) => r.status === 'approved' || r.status === 'pending'
        );
      }

      const institutionsMap = new Map<string, { value: string; isCustom: boolean }>();
      const majorsMap = new Map<string, { value: string; isCustom: boolean }>();
      const sessionsMap = new Map<string, { value: string; isCustom: boolean }>();
      const rolesMap = new Map<string, { value: string; isCustom: boolean }>();

      for (const row of rows) {
        const val = String(row.new_value || '');
        const cleanVal = val.includes(' | University: ') ? val.split(' | University: ')[0] : val;
        const isCustom = row.requester_email !== 'system@unimind.edu';
        const item = { value: cleanVal, isCustom };

        if (row.request_type === 'institution') {
          if (!institutionsMap.has(cleanVal) || !isCustom) institutionsMap.set(cleanVal, item);
        } else if (row.request_type === 'major') {
          if (!majorsMap.has(cleanVal) || !isCustom) majorsMap.set(cleanVal, item);
        } else if (row.request_type === 'session') {
          if (!sessionsMap.has(cleanVal) || !isCustom) sessionsMap.set(cleanVal, item);
        } else if (row.request_type === 'role') {
          if (!rolesMap.has(cleanVal) || !isCustom) rolesMap.set(cleanVal, item);
        }
      }

      const response = new Response(
        JSON.stringify({
          success: true,
          institutions: Array.from(institutionsMap.values()),
          majors: Array.from(majorsMap.values()),
          sessions: Array.from(sessionsMap.values()),
          roles: Array.from(rolesMap.values()),
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Cache-Control": "public, s-maxage=30, max-age=15",
          },
        }
      );

      if (cache && cacheKey) {
        await cache.put(cacheKey, response.clone());
      }

      return response;
    } catch (err: any) {
      return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
    }
  }

  if (url.pathname.startsWith("/api/metadata-requests")) {
    try {
      // GET requires admin
      if (request.method === "GET") {
        const { errorResponse } = await requireAdmin(request, db, env || {});
        if (errorResponse) return errorResponse;

        const res = await db.execute("SELECT * FROM metadata_requests ORDER BY created_at DESC");
        return jsonResponse({ success: true, data: res.rows });
      }

      // POST stays open for registration submissions, strictly validated & forced to pending
      if (request.method === "POST") {
        const body: any = await request.json();
        const requester_email = String(body.requester_email || '').trim().toLowerCase();
        const request_type = String(body.request_type || '').trim().toLowerCase();
        const action_type = String(body.action_type || 'add').trim().toLowerCase();
        const old_value = body.old_value ? String(body.old_value).trim().slice(0, 255) : null;
        const new_value = String(body.new_value || '').trim().slice(0, 255);

        if (!requester_email || !request_type || !new_value) {
          return jsonResponse({ error: "Missing required fields" }, 400);
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requester_email)) {
          return jsonResponse({ error: "Invalid requester email" }, 400);
        }
        if (!ALLOWED_REQUEST_TYPES.has(request_type)) {
          return jsonResponse({ error: "Invalid request_type" }, 400);
        }
        if (!ALLOWED_ACTION_TYPES.has(action_type)) {
          return jsonResponse({ error: "Invalid action_type" }, 400);
        }

        const requestId = generateUUID();
        const createdAt = new Date().toISOString();
        const forcedStatus = 'pending';

        if (db) {
          await db.execute({
            sql: `INSERT INTO metadata_requests (
              id, requester_email, request_type, action_type, old_value, new_value, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
              requestId, requester_email, request_type, action_type,
              old_value, new_value, forcedStatus, createdAt, createdAt,
            ],
          });
        }

        const newRequest = {
          id: requestId,
          requester_email,
          request_type,
          action_type,
          old_value,
          new_value,
          status: forcedStatus,
          created_at: createdAt,
          updated_at: createdAt,
        };
        mockMetadataRequests.set(requestId, newRequest);

        return jsonResponse({ success: true, data: newRequest });
      }

      // PUT requires admin + logs audit
      if (request.method === "PUT") {
        const { user: admin, errorResponse } = await requireAdmin(request, db, env || {});
        if (errorResponse) return errorResponse;

        const requestId = url.searchParams.get("id");
        if (!requestId) {
          return jsonResponse({ error: "Missing request ID" }, 400);
        }

        const body: any = await request.json();
        const status = String(body.status || '').trim().toLowerCase();
        if (!ALLOWED_STATUSES.has(status)) {
          return jsonResponse({ error: "Invalid status value" }, 400);
        }

        const updatedAt = new Date().toISOString();
        await db.execute({
          sql: "UPDATE metadata_requests SET status = ?, updated_at = ? WHERE id = ?",
          args: [status, updatedAt, requestId],
        });

        await logAdminAudit(db, admin, `metadata_${status}`, 'metadata_request', requestId, { status });

        const req = mockMetadataRequests.get(requestId);
        if (req) {
          req.status = status;
          req.updated_at = updatedAt;
          mockMetadataRequests.set(requestId, req);
        }

        return jsonResponse({ success: true, data: { id: requestId, status } });
      }
    } catch (err: any) {
      console.error("Metadata Requests API error:", err);
      return jsonResponse({ error: err.message || "Internal Server Error" }, 500);
    }
  }

  return null;
}
