const JSON_HEADERS = { 'Content-Type': 'application/json' };
const TOKEN_KEY = 'nexusflow_token';
const USER_KEY = 'nexusflow_user';

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function updateStoredUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(url, options = {}) {
  const token = getAuthToken();
  const res = await fetch(url, {
    ...options,
    headers: {
      ...JSON_HEADERS,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (
      res.status === 401 &&
      !url.startsWith('/api/auth/login') &&
      !url.startsWith('/api/auth/signup')
    ) {
      clearAuthSession();
      onUnauthorizedCallback?.();
    }
    throw new Error(data.error || `Request failed with HTTP ${res.status}`);
  }
  return data;
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}

export const api = {
  // Auth & Profile
  signup: (payload) =>
    request('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/auth/me'),
  updateProfile: (payload) =>
    request('/api/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  changePassword: (payload) =>
    request('/api/auth/password', { method: 'PUT', body: JSON.stringify(payload) }),
  updatePreferences: (payload) =>
    request('/api/auth/preferences', { method: 'PUT', body: JSON.stringify(payload) }),
  getSession: () => request('/api/auth/session'),

  // Devices
  listDevices: (params) => request(`/api/devices${buildQuery(params)}`),
  getDeviceDetails: (deviceId, limit = 80) =>
    request(`/api/devices/${encodeURIComponent(deviceId)}?limit=${limit}`),
  createDevice: (payload) =>
    request('/api/devices', { method: 'POST', body: JSON.stringify(payload) }),
  updateDevice: (deviceId, payload) =>
    request(`/api/devices/${encodeURIComponent(deviceId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
  deleteDevice: (deviceId) =>
    request(`/api/devices/${encodeURIComponent(deviceId)}`, { method: 'DELETE' }),

  // Rules
  listRules: () => request('/api/rules'),
  saveRule: (payload) =>
    request(payload.ruleId ? `/api/rules/${payload.ruleId}` : '/api/rules', {
      method: payload.ruleId ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    }),
  deployRule: (ruleId) => request(`/api/rules/${ruleId}/deploy`, { method: 'POST' }),
  stopRule: (ruleId) => request(`/api/rules/${ruleId}/stop`, { method: 'POST' }),
  duplicateRule: (ruleId) => request(`/api/rules/${ruleId}/duplicate`, { method: 'POST' }),
  deleteRule: (ruleId) => request(`/api/rules/${ruleId}`, { method: 'DELETE' }),
  previewCompile: (graph) =>
    request('/api/rules/compile-preview', {
      method: 'POST',
      body: JSON.stringify({ graph })
    }),

  // Telemetry & Analytics
  getRecentTelemetry: (deviceId = 'turbine-01', limit = 60, range) =>
    request(`/api/telemetry/recent${buildQuery({ deviceId, limit, range })}`),
  getAnalytics: (params) => request(`/api/telemetry/analytics${buildQuery(params)}`),
  getStats: () => request('/api/telemetry/stats'),
  ingestTelemetry: (readings) =>
    request('/api/telemetry', {
      method: 'POST',
      body: JSON.stringify({ readings })
    }),

  // Alerts & Webhooks
  getAlerts: (paramsOrLimit = 100) => {
    const params =
      typeof paramsOrLimit === 'number' ? { limit: paramsOrLimit } : paramsOrLimit || {};
    return request(`/api/alerts${buildQuery(params)}`);
  },
  markAlertRead: (alertId, read = true) =>
    request(`/api/alerts/${encodeURIComponent(alertId)}/read`, {
      method: 'PATCH',
      body: JSON.stringify({ read })
    }),
  resolveAlert: (alertId, resolved = true) =>
    request(`/api/alerts/${encodeURIComponent(alertId)}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ resolved })
    }),
  markAllAlertsRead: () => request('/api/alerts/mark-all-read', { method: 'POST' }),
  clearAlerts: () => request('/api/alerts', { method: 'DELETE' }),
  getTestWebhooks: () => request('/api/webhooks/test-receiver'),

  // Activities, Assistant & System Health
  listActivities: (params) => request(`/api/activities${buildQuery(params)}`),
  chatAssistant: (payload) =>
    request('/api/assistant/chat', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getSystemHealth: () => request('/api/system/health'),

  // Simulator
  getSimulatorStatus: () => request('/api/simulator/status'),
  startSimulator: (intervalMs = 500) =>
    request('/api/simulator/start', {
      method: 'POST',
      body: JSON.stringify({ intervalMs })
    }),
  stopSimulator: () => request('/api/simulator/stop', { method: 'POST' }),
  injectSpike: (payload) =>
    request('/api/simulator/spike', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};
