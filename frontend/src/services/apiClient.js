const BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
export const API_ROOT = `${BASE_URL}/api`;

const AUTH_STORAGE_KEYS = [
  'multipos_token',
  'multipos_user',
  'multipos_permissions',
];

const STORE_STORAGE_KEYS = [
  'multipos_store',
  'multipos_stores',
  'multipos_selected_business',
  'multipos_active_store_id',
  'multipos_active_branch_id',
  'multipos_active_business_id',
];

const ADMIN_SESSION_KEYS = [
  'multipos_admin_token',
  'multipos_admin_expires_at',
];

export function clearAllSessionStorage() {
  [...AUTH_STORAGE_KEYS, ...STORE_STORAGE_KEYS].forEach((key) => {
    localStorage.removeItem(key);
  });

  [...AUTH_STORAGE_KEYS, ...ADMIN_SESSION_KEYS].forEach((key) => {
    sessionStorage.removeItem(key);
  });
}

export function clearAdminSessionStorage() {
  ADMIN_SESSION_KEYS.forEach((key) => {
    sessionStorage.removeItem(key);
  });
}

export function getStoredToken() {
  return (
    localStorage.getItem('multipos_token') ||
    sessionStorage.getItem('multipos_token') ||
    null
  );
}

export function getValidAdminToken() {
  const token = sessionStorage.getItem('multipos_admin_token');
  if (!token) return null;

  const expiresAt = sessionStorage.getItem('multipos_admin_expires_at');
  if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
    clearAdminSessionStorage();
    return null;
  }

  return token;
}

export async function apiRequest(
  endpoint,
  options = {},
  { requireAdmin = false, skipAuthRedirect = false } = {}
) {
  const token = getStoredToken();
  const activeStoreId = localStorage.getItem('multipos_active_store_id');
  const adminToken = requireAdmin ? getValidAdminToken() : sessionStorage.getItem('multipos_admin_token');

  if (requireAdmin && !adminToken) {
    const error = new Error('يتطلب هذا الإجراء تسجيل الدخول إلى لوحة الإدارة.');
    error.code = 'ADMIN_GATE_REQUIRED';
    error.status = 403;
    throw error;
  }

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  const response = await fetch(`${API_ROOT}${normalizedEndpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(activeStoreId ? { 'X-Store-Id': activeStoreId } : {}),
      ...(adminToken ? { 'X-Admin-Token': adminToken } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect) {
      clearAllSessionStorage();
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }

    if (
      response.status === 403 &&
      (data.code === 'ADMIN_GATE_REQUIRED' || data.code === 'ADMIN_GATE_EXPIRED')
    ) {
      clearAdminSessionStorage();
    }

    const firstValidationError = data.errors
      ? Object.values(data.errors)[0]?.[0]
      : null;

    const error = new Error(
      firstValidationError || data.message || 'حدث خطأ أثناء الاتصال بالخادم.'
    );
    error.code = data.code || null;
    error.status = response.status;
    error.errors = data.errors || null;
    throw error;
  }

  return data;
}