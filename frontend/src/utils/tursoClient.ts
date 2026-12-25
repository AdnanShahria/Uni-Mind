/* eslint-disable @typescript-eslint/no-unused-vars */
const API_URL = '';
let cachedMetadata: { data: any, timestamp: number } | null = null;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// In-flight request deduplication & short-TTL read cache
const inFlightGets = new Map<string, Promise<any>>();
const readCache = new Map<string, { result: any; ts: number }>();
const READ_CACHE_TTL = 15_000; // 15 seconds

const CROSS_INVALIDATION_TABLES = new Set([
  'users',
  'posts',
  'notes',
  'communities',
  'tasks',
  'connections',
]);

export function invalidateTursoCache(prefix?: string) {
  if (!prefix) {
    readCache.clear();
    return;
  }
  for (const key of readCache.keys()) {
    if (key.startsWith(prefix)) {
      readCache.delete(key);
    }
  }
}

function cloneResult(result: any) {
  if (!result) return result;
  return {
    ...result,
    data: Array.isArray(result.data)
      ? [...result.data]
      : result.data && typeof result.data === 'object'
        ? { ...result.data }
        : result.data,
  };
}

function buildCacheKey(table: string, builder: any): string {
  const eqs = builder._eqs
    ? [...builder._eqs].sort((a: any, b: any) => String(a.column).localeCompare(String(b.column)))
    : builder._eq
      ? [builder._eq]
      : [];
  const neqs = builder._neqs
    ? [...builder._neqs].sort((a: any, b: any) => String(a.column).localeCompare(String(b.column)))
    : [];
  const ilikes = builder._ilikes
    ? [...builder._ilikes].sort((a: any, b: any) => String(a.column).localeCompare(String(b.column)))
    : [];
  const order = builder._order ? `${builder._order.column}:${builder._order.ascending ? 'asc' : 'desc'}` : '';
  const limit = builder._limit ?? '';
  const single = builder._single ? '1' : '0';
  return `${table}|eq=${JSON.stringify(eqs)}|neq=${JSON.stringify(neqs)}|ilike=${JSON.stringify(ilikes)}|order=${order}|limit=${limit}|single=${single}`;
}
const apiFetch = async (url: string, options?: RequestInit, hadToken = false): Promise<Response> => {
  const res = await fetch(url, options);
  if (
    res.status === 401 &&
    hadToken &&
    !url.includes('/auth/login') &&
    !url.includes('/auth/register')
  ) {
    window.dispatchEvent(new CustomEvent('unimind:unauthorized'));
  }
  return res;
};
const getStoredUser = () => {
  const token = localStorage.getItem('unimind_token');
  if (!token) return null;
  try {
    const storedUser = localStorage.getItem('unimind_user');
    if (storedUser) {
      return JSON.parse(storedUser);
    }
    
    // Fallback if unimind_user is missing but token exists
    const parts = token.split('.');
    if (parts.length === 3) {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padLen = (4 - (base64.length % 4)) % 4;
      const padded = base64 + '='.repeat(padLen);
      const payload = JSON.parse(atob(padded));
      return {
        id: payload.userId,
        email: payload.email,
        name: 'Scholar',
        institution: 'UniMind Cloud',
        major: 'Deep Work',
        role: 'Researcher'
      };
    }
    return null;
  } catch (e) {
    return null;
  }
};

export const turso: any = {
  auth: {
    getUser: async () => {
      const user = getStoredUser();
      if (!user) return { data: { user: null }, error: null };
      return { 
        data: { 
          user: {
            id: user.id,
            email: user.email,
            user_metadata: {
              name: user.name || 'Scholar',
              institution: user.institution || 'UniMind Cloud',
              major: user.major || 'Deep Work',
              session: user.session || '',
              role: user.role || 'Researcher',
            }
          } 
        }, 
        error: null 
      };
    },
    signInWithPassword: async ({ email, password }: any) => {
      try {
        const response = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const result = await response.json();
        if (!response.ok || result.error) {
          return { data: { user: null }, error: { message: result.error || 'Login failed' } };
        }
        if (result.token) {
          invalidateTursoCache();
          inFlightGets.clear();
          localStorage.setItem('unimind_token', result.token);
          localStorage.setItem('unimind_user', JSON.stringify(result.user));
        }
        return { 
          data: { 
            user: {
              id: result.user.id,
              email: result.user.email,
              user_metadata: {
                name: result.user.name,
                institution: result.user.institution,
                major: result.user.major,
                session: result.user.session || '',
                role: result.user.role
              }
            } 
          }, 
          error: null 
        };
      } catch (err: any) {
        return { data: { user: null }, error: { message: err.message || 'Network error' } };
      }
    },
    signUp: async ({ email, password, options }: any) => {
      try {
        const response = await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            password,
            name: options?.data?.name || 'Scholar',
            institution: options?.data?.institution || '',
            district: options?.data?.district || '',
            country: options?.data?.country || '',
            major: options?.data?.major || '',
            session: options?.data?.session || '',
            role: options?.data?.role || 'Undergraduate'
          })
        });
        const result = await response.json();
        if (!response.ok || result.error) {
          return { data: { user: null }, error: { message: result.error || 'Registration failed' } };
        }
        if (result.token) {
          invalidateTursoCache();
          inFlightGets.clear();
          localStorage.setItem('unimind_token', result.token);
          localStorage.setItem('unimind_user', JSON.stringify(result.user));
        }
        return { 
          data: { 
            user: {
              id: result.user.id,
              email: result.user.email,
              user_metadata: {
                name: result.user.name,
                institution: result.user.institution,
                major: result.user.major,
                session: result.user.session || '',
                role: result.user.role
              }
            } 
          }, 
          error: null 
        };
      } catch (err: any) {
        return { data: { user: null }, error: { message: err.message || 'Network error' } };
      }
    },
    signOut: async () => {
      invalidateTursoCache();
      inFlightGets.clear();
      localStorage.removeItem('unimind_token');
      localStorage.removeItem('unimind_user');
      return { error: null };
    },
    updateUser: async ({ data }: any) => {
      const user = getStoredUser();
      if (user) {
        if (data) {
          user.name = data.name || user.name;
          user.institution = data.institution || user.institution;
          user.major = data.major || user.major;
          user.session = data.session !== undefined ? data.session : user.session;
          user.role = data.role || user.role;
        }
        localStorage.setItem('unimind_user', JSON.stringify(user));
        invalidateTursoCache('users|');
      }
      return { data: { user }, error: null };
    }
  },
  removeChannel: (_channel: any) => {},
  channel: (_name: string) => {
    const mockChannel = {
      on: () => mockChannel,
      subscribe: () => mockChannel,
      unsubscribe: () => {}
    };
    return mockChannel;
  },
  from: (table: string) => {
    const builder: any = {
      _action: '',
      _data: null,
      _single: false,
      select: (_columns?: string, _options?: any) => {
        if (!builder._action) {
          builder._action = 'select';
        }
        return builder;
      },
      insert: (data: any) => {
        builder._action = 'insert';
        builder._data = data;
        return builder;
      },
      update: (data: any) => {
        builder._action = 'update';
        builder._data = data;
        return builder;
      },
      upsert: (data: any, _options?: any) => {
        builder._action = 'upsert';
        builder._data = data;
        return builder;
      },
      delete: () => {
        builder._action = 'delete';
        return builder;
      },
      eq: (column: string, value: any) => {
        if (!builder._eqs) builder._eqs = [];
        builder._eqs.push({ column, value });
        builder._eq = { column, value }; // backward compat
        return builder;
      },
      is: (column: string, value: any) => {
        if (!builder._eqs) builder._eqs = [];
        builder._eqs.push({ column, value });
        return builder;
      },
      neq: (column: string, value: any) => {
        if (!builder._neqs) builder._neqs = [];
        builder._neqs.push({ column, value });
        return builder;
      },
      ilike: (column: string, value: string) => {
        if (!builder._ilikes) builder._ilikes = [];
        builder._ilikes.push({ column, value });
        return builder;
      },
      order: (column: string, options?: any) => {
        builder._order = { column, ascending: options?.ascending !== false };
        return builder;
      },
      limit: (count: number) => {
        builder._limit = count;
        return builder;
      },
      single: () => {
        builder._single = true;
        return builder;
      },
      maybeSingle: () => {
        builder._single = true;
        return builder;
      },
      then: async (onfulfilled: any) => {
        try {
          const isSelect = builder._action === 'select';
          const isMutation =
            builder._action === 'insert' ||
            builder._action === 'update' ||
            builder._action === 'upsert' ||
            builder._action === 'delete';

          const useReadCache = isSelect && table !== 'metadata_approved';
          const cacheKey = useReadCache ? buildCacheKey(table, builder) : '';

          if (useReadCache) {
            const cached = readCache.get(cacheKey);
            if (cached && Date.now() - cached.ts < READ_CACHE_TTL) {
              return onfulfilled(cloneResult(cached.result));
            }
            const existingInFlight = inFlightGets.get(cacheKey);
            if (existingInFlight) {
              const sharedResult = await existingInFlight;
              return onfulfilled(cloneResult(sharedResult));
            }
          }

          const executeQuery = async () => {
            const result: any = { data: null, error: null, count: 0 };
            const token = localStorage.getItem('unimind_token');
            const hadToken = Boolean(token);
            const headers: any = {
              'Content-Type': 'application/json'
            };
            if (token) {
              headers['Authorization'] = `Bearer ${token}`;
            }

            if (table === 'posts' && builder._action === 'select') {
              const res = await apiFetch(`${API_URL}/api/feed`, { headers }, hadToken);
              const json = await res.json().catch(() => ({}));
              if (res.ok && json.success) {
                result.data = (json.data || []).map((p: any) => ({
                  ...p,
                  likes_count: p.likes_count,
                  is_liked: p.is_liked,
                  comments_count: p.comments_count,
                  shares_count: p.shares_count,
                  users: {
                    name: p.author_name,
                    role: p.author_role,
                    avatar_url: p.author_avatar_url
                  }
                }));
              } else {
                result.error = { message: json.error || `Failed to fetch feed (${res.status})` };
              }

            } else if (table === 'tasks') {
              if (builder._action === 'select') {
                const res = await apiFetch(`${API_URL}/api/tasks`, { headers }, hadToken);
                const json = await res.json();
                result.data = json.data || [];
              } else if (builder._action === 'insert') {
                const payload = Array.isArray(builder._data) ? builder._data[0] : builder._data;
                const res = await apiFetch(`${API_URL}/api/tasks`, {
                  method: 'POST',
                  headers,
                  body: JSON.stringify(payload)
                }, hadToken);
                const json = await res.json();
                result.data = json.data;
              } else if (builder._action === 'upsert' || builder._action === 'update') {
                const payload = Array.isArray(builder._data) ? builder._data[0] : builder._data;
                if (builder._eq && builder._eq.column === 'id' && !payload.id) {
                   payload.id = builder._eq.value;
                }
                const res = await apiFetch(`${API_URL}/api/dynamic/tasks`, {
                  method: 'PUT',
                  headers,
                  body: JSON.stringify(payload)
                }, hadToken);
                const json = await res.json();
                result.data = json.data;
              } else if (builder._action === 'delete') {
                const id = builder._eq?.value;
                const res = await apiFetch(`${API_URL}/api/tasks?id=${id}`, {
                  method: 'DELETE',
                  headers
                }, hadToken);
                const json = await res.json();
                result.error = json.error ? { message: json.error } : null;
              }
            } else if (table === 'metadata_requests') {
              if (builder._action === 'select') {
                const res = await apiFetch(`${API_URL}/api/metadata-requests`, { headers }, hadToken);
                const json = await res.json().catch(() => ({}));
                if (!res.ok || json.error) {
                  result.error = {
                    message:
                      json.error ||
                      (res.status === 401
                        ? 'Authentication required to view metadata requests.'
                        : res.status === 403
                          ? 'Admin access required to view metadata requests.'
                          : `Failed to fetch metadata requests (${res.status})`)
                  };
                } else {
                  result.data = json.data || [];
                }
              } else if (builder._action === 'insert') {
                cachedMetadata = null; // Invalidate cache on insert
                const payload = Array.isArray(builder._data) ? builder._data[0] : builder._data;
                const res = await apiFetch(`${API_URL}/api/metadata-requests`, {
                  method: 'POST',
                  headers,
                  body: JSON.stringify(payload)
                }, hadToken);
                const json = await res.json().catch(() => ({}));
                if (!res.ok || json.error) {
                  result.error = { message: json.error || `Failed to submit metadata request (${res.status})` };
                } else {
                  result.data = json.data;
                }
              } else if (builder._action === 'update') {
                cachedMetadata = null; // Invalidate cache on update
                const id = builder._eq?.value;
                const payload = builder._data;
                const res = await apiFetch(`${API_URL}/api/metadata-requests?id=${encodeURIComponent(id ?? '')}`, {
                  method: 'PUT',
                  headers,
                  body: JSON.stringify(payload)
                }, hadToken);
                const json = await res.json().catch(() => ({}));
                if (!res.ok || json.error) {
                  result.error = {
                    message:
                      json.error ||
                      (res.status === 401
                        ? 'Authentication required to update metadata requests.'
                        : res.status === 403
                          ? 'Admin access required to update metadata requests.'
                          : `Failed to update metadata request (${res.status})`)
                  };
                } else {
                  result.data = json.data;
                }
              }
            } else if (table === 'metadata_approved') {
              if (builder._action === 'select') {
                if (cachedMetadata && (Date.now() - cachedMetadata.timestamp < CACHE_TTL)) {
                  result.data = cachedMetadata.data;
                } else {
                  const res = await apiFetch(`${API_URL}/api/metadata/approved`, { headers }, hadToken);
                  const json = await res.json();
                  cachedMetadata = {
                    data: {
                      institutions: json.institutions || [],
                      majors: json.majors || [],
                      sessions: json.sessions || [],
                      roles: json.roles || []
                    },
                    timestamp: Date.now()
                  };
                  result.data = cachedMetadata.data;
                }
              }
            } else {
              if (table === 'flashcards') {
                if (builder._action === 'select') {
                  const noteId = builder._eq?.value;
                  const url = noteId ? `${API_URL}/api/flashcards?note_id=${noteId}` : `${API_URL}/api/flashcards`;
                  const res = await apiFetch(url, { headers }, hadToken);
                  const json = await res.json();
                  result.data = json.data || [];
                } else if (builder._action === 'insert') {
                  const payload = Array.isArray(builder._data) ? builder._data : [builder._data];
                  const res = await apiFetch(`${API_URL}/api/flashcards`, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload)
                  }, hadToken);
                  const json = await res.json();
                  result.data = json.data;
                } else if (builder._action === 'update') {
                  const id = builder._eq?.value;
                  const payload = { id, ...builder._data };
                  const res = await apiFetch(`${API_URL}/api/flashcards`, {
                    method: 'PUT',
                    headers,
                    body: JSON.stringify(payload)
                  }, hadToken);
                  const json = await res.json();
                  result.data = [json.data]; // Expect array return pattern for .then data mapping
                } else if (builder._action === 'delete') {
                  const id = builder._eq?.value;
                  const res = await apiFetch(`${API_URL}/api/flashcards?id=${id}`, {
                    method: 'DELETE',
                    headers
                  }, hadToken);
                  const json = await res.json();
                  result.error = json.error ? { message: json.error } : null;
                }
              } else {
                // Dynamic fallback for communities, research, feed posts, etc.
                const method = builder._action === 'select' ? 'GET' : 
                               builder._action === 'delete' ? 'DELETE' : 
                               builder._action === 'update' ? 'PUT' : 'POST';
                               
                let url = `${API_URL}/api/dynamic/${table}`;
                const urlObj = new URL(url, window.location.origin);
                
                if (method === 'GET' || method === 'DELETE' || method === 'PUT') {
                   if (builder._eqs && builder._eqs.length > 0) {
                       builder._eqs.forEach((eq: any) => urlObj.searchParams.append(`eq_${eq.column}`, String(eq.value)));
                   } else if (builder._eq) {
                       urlObj.searchParams.append('eqColumn', builder._eq.column);
                       urlObj.searchParams.append('eqValue', String(builder._eq.value));
                   }
                   if (method === 'GET' || method === 'DELETE') {
                       if (builder._neqs) {
                           builder._neqs.forEach((neq: any) => urlObj.searchParams.append(`neq_${neq.column}`, String(neq.value)));
                       }
                       if (builder._ilikes) {
                           builder._ilikes.forEach((il: any) => urlObj.searchParams.append(`ilike_${il.column}`, il.value.replace(/%/g, '')));
                       }
                       if (builder._order) {
                           urlObj.searchParams.append('order', builder._order.column);
                           urlObj.searchParams.append('dir', builder._order.ascending ? 'asc' : 'desc');
                       }
                       if (builder._limit) {
                           urlObj.searchParams.append('limit', builder._limit.toString());
                       }
                   }
                }
                url = urlObj.pathname + urlObj.search;
                if (API_URL) {
                    url = API_URL + url;
                }
                
                const options: any = { method, headers };
                if (method !== 'GET' && method !== 'DELETE') {
                   const rawPayload = Array.isArray(builder._data) ? builder._data[0] : builder._data;
                   const payload = rawPayload ? { ...rawPayload } : {};
                   if (method === 'PUT') {
                       if (builder._eq && builder._eq.column === 'id' && payload.id === undefined) {
                           payload.id = builder._eq.value;
                       }
                       if (builder._eqs && builder._eqs.length > 0) {
                           builder._eqs.forEach((eq: any) => {
                               if (payload[eq.column] === undefined) {
                                   payload[eq.column] = eq.value;
                               }
                           });
                       }
                   }
                   options.body = JSON.stringify(payload);
                }
                
                const res = await apiFetch(url, options, hadToken);
                const json = await res.json().catch(() => ({}));
                if (res.ok && json.success) {
                  result.data = json.data;
                } else {
                  result.error = { message: json.error || `Request failed (${res.status})` };
                }
              }
            }

            if (isMutation) {
              if (CROSS_INVALIDATION_TABLES.has(table)) {
                invalidateTursoCache();
              } else {
                invalidateTursoCache(`${table}|`);
                if (
                  table === 'post_likes' ||
                  table === 'post_comments' ||
                  table === 'post_shares'
                ) {
                  invalidateTursoCache('posts|');
                }
              }
            }

            if (builder._action === 'select' && Array.isArray(result.data)) {
              // Keep local filtering as a fallback for non-dynamic tables
              if (builder._eqs) {
                builder._eqs.forEach((eq: any) => {
                   result.data = result.data.filter((item: any) => 
                     item[eq.column] === eq.value || (eq.value === null && item[eq.column] === undefined)
                   );
                });
              } else if (builder._eq) {
                result.data = result.data.filter((item: any) => 
                  item[builder._eq.column] === builder._eq.value || (builder._eq.value === null && item[builder._eq.column] === undefined)
                );
              }
              if (builder._neqs) {
                builder._neqs.forEach((neq: any) => {
                   result.data = result.data.filter((item: any) => 
                     item[neq.column] !== neq.value && !(neq.value === null && item[neq.column] === undefined)
                   );
                });
              }
              if (builder._single) {
                result.data = result.data.length > 0 ? result.data[0] : null;
              }
            }

            result.count = Array.isArray(result.data) ? result.data.length : (result.data ? 1 : 0);
            return result;
          };

          let finalResult: any;
          if (useReadCache) {
            const promise = executeQuery()
              .then((res) => {
                if (!res.error) {
                  readCache.set(cacheKey, { result: cloneResult(res), ts: Date.now() });
                }
                return res;
              })
              .finally(() => {
                inFlightGets.delete(cacheKey);
              });
            inFlightGets.set(cacheKey, promise);
            finalResult = await promise;
            return onfulfilled(cloneResult(finalResult));
          }

          finalResult = await executeQuery();
          return onfulfilled(finalResult);
        } catch (err: any) {
          return onfulfilled({ data: null, error: { message: err.message } });
        }
      }
    };
    return builder;
  },
  // Storage has been removed — all image uploads now use IMGBB (see utils/imgbbUpload.ts)
  // Documents/PDFs are stored as base64 directly in Turso.
};

