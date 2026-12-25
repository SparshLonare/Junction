export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const TOKEN_KEY = 'partfinder_token';

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Append only meaningful values to URLSearchParams.
 * Explicitly preserves 0 (e.g. radius=0 means unlimited) while omitting '', null, undefined.
 */
function buildQueryString(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    const str = String(value).trim();
    if (str === '') return;
    sp.set(key, str);
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

async function request(path, options = {}) {
  const {
    method = 'GET',
    body,
    params,
    skipUnauthorized = false,
    signal,
  } = options;

  const token = getStoredToken();
  const isFormData = body instanceof FormData;
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  // Never set Content-Type manually for FormData — browser generates multipart boundary
  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const url = `${API_BASE_URL}${path}${params ? buildQueryString(params) : ''}`;

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body:
        body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(
      `Unable to reach the PartFinder API (${API_BASE_URL}). Please make sure the backend server is running.`,
      0,
      null
    );
  }

  let data = null;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  } else {
    try {
      const text = await res.text();
      data = text ? { message: text } : null;
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && !skipUnauthorized && unauthorizedHandler) {
      unauthorizedHandler();
    }
    const message =
      data?.message ||
      (res.status === 404
        ? 'The requested resource was not found.'
        : res.status >= 500
          ? 'Server error. Please try again in a moment.'
          : `Request failed (${res.status}).`);
    throw new ApiError(message, res.status, data);
  }

  return data;
}

export const api = {
  // Health & Stats
  health: () => request('/health', { skipUnauthorized: true }),
  getStats: () => request('/stats', { skipUnauthorized: true }),

  // Auth
  login: ({ email, password }) =>
    request('/auth/login', {
      method: 'POST',
      body: { email: String(email || '').trim(), password },
      skipUnauthorized: true,
    }),

  register: (payload) => {
    const body = {
      name: String(payload.name || '').trim(),
      businessName: String(payload.businessName || '').trim(),
      email: String(payload.email || '').trim(),
      password: payload.password,
      role: payload.role,
      phone: String(payload.phone || '').trim(),
    };
    const area = String(payload.area || '').trim();
    if (area) body.area = area;

    // CRITICAL: omit lat/lng when blank so backend doesn't convert "" -> 0
    const latStr = payload.lat === null || payload.lat === undefined ? '' : String(payload.lat).trim();
    const lngStr = payload.lng === null || payload.lng === undefined ? '' : String(payload.lng).trim();
    if (latStr !== '' && lngStr !== '') {
      const latNum = Number(latStr);
      const lngNum = Number(lngStr);
      if (Number.isFinite(latNum) && Number.isFinite(lngNum)) {
        body.lat = latNum;
        body.lng = lngNum;
      }
    }

    return request('/auth/register', {
      method: 'POST',
      body,
      skipUnauthorized: true,
    });
  },

  me: (options = {}) =>
    request('/auth/me', {
      skipUnauthorized: options.skipUnauthorized ?? false,
    }),

  // Search (optionalAuth — token attached automatically if stored)
  search: ({ q, lat, lng, radius, area, signal } = {}) =>
    request('/search', {
      params: {
        q,
        lat,
        lng,
        radius,
        area,
      },
      skipUnauthorized: true,
      signal,
    }),

  // Parts / Stock (protected) — GET /parts/mine returns raw Part[]
  getMyParts: () => request('/parts/mine'),
  createPart: (payload) => request('/parts', { method: 'POST', body: payload }),
  updatePart: (id, payload) => request(`/parts/${id}`, { method: 'PUT', body: payload }),
  deletePart: (id) => request(`/parts/${id}`, { method: 'DELETE' }),
  uploadParts: (file, visibility = 'public') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('visibility', visibility === 'blind' ? 'blind' : 'public');
    return request('/parts/upload', { method: 'POST', body: formData });
  },

  // Urgent Requests & Responses (protected)
  createRequest: (payload) => request('/requests', { method: 'POST', body: payload }),
  // GET /requests/mine returns raw RequestWithCount[]
  getMyRequests: () => request('/requests/mine'),
  // GET /requests/nearby returns raw NearbyRequest[]
  getNearbyRequests: ({ radius } = {}) =>
    request('/requests/nearby', { params: { radius } }),
  // GET /requests/:id returns { request, responses }
  getRequestById: (id) => request(`/requests/${id}`),
  // Returns unpopulated Response — caller should refetch /requests/:id or update local state
  respondToRequest: (id, payload) =>
    request(`/requests/${id}/respond`, { method: 'POST', body: payload }),
  // Returns unpopulated Request — caller should refetch /requests/:id or merge fields
  updateRequestStatus: (id, status) =>
    request(`/requests/${id}/status`, { method: 'PATCH', body: { status } }),

  // Blind Match (anonymous, consent-based brokered exchange — all protected)
  getBlindHubs: () => request('/blind/hubs'),
  getBlindInvites: () => request('/blind/invites'),
  submitBlindOffer: (id, payload) =>
    request(`/blind/invites/${id}/offer`, { method: 'POST', body: payload }),
  declineBlindInvite: (id) =>
    request(`/blind/invites/${id}/decline`, { method: 'POST' }),
  getBlindOffers: (requestId) => request(`/blind/requests/${requestId}/offers`),
  acceptBlindOffer: (offerId, hubId) =>
    request(`/blind/offers/${offerId}/accept`, { method: 'POST', body: { hubId } }),
  getHubParcels: () => request('/blind/hub/parcels'),
  confirmHubDrop: (code) =>
    request('/blind/hub/drop', { method: 'POST', body: { code: String(code || '').trim() } }),
  confirmHubPickup: (code) =>
    request(`/blind/hub/pickup`, { method: 'POST', body: { code: String(code || '').trim() } }),

  // In-app Notifications (protected — user-scoped)
  getNotifications: ({ unread, limit } = {}) =>
    request('/notifications', {
      params: {
        unread: unread ? 'true' : undefined,
        limit,
      },
    }),
  getUnreadNotificationCount: () => request('/notifications/unread-count'),
  markNotificationRead: (id) =>
    request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () =>
    request('/notifications/read-all', { method: 'POST' }),
};
