const BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
const API_URL = `${BASE_URL}/api/auth`;
const ADMIN_API_URL = `${BASE_URL}/api/admin`;

function buildDefaultPermissions(user) {
  const isOwner = (user?.role || 'owner') === 'owner';
  return {
    role: user?.role || 'owner',
    is_owner: isOwner,
    can_access_admin: isOwner,
    can_switch_business: isOwner,
    can_switch_branches: isOwner || Boolean(user?.can_switch_branches),
    assigned_store_id: user?.store_id || null,
    assigned_branch_id: user?.branch_id || null,
    has_admin_pin: false,
  };
}

function saveAuthSession(token, user, remember = true, permissions = null) {
  localStorage.removeItem('multipos_token');
  localStorage.removeItem('multipos_user');
  localStorage.removeItem('multipos_permissions');
  sessionStorage.removeItem('multipos_token');
  sessionStorage.removeItem('multipos_user');
  sessionStorage.removeItem('multipos_permissions');

  const storage = remember ? localStorage : sessionStorage;
  const resolvedPermissions = permissions || buildDefaultPermissions(user);

  storage.setItem('multipos_token', token);
  storage.setItem('multipos_user', JSON.stringify(user));
  storage.setItem('multipos_permissions', JSON.stringify(resolvedPermissions));
}

async function request(endpoint, options = {}) {
  const token =
    localStorage.getItem('multipos_token') ||
    sessionStorage.getItem('multipos_token');
  const activeStoreId = localStorage.getItem('multipos_active_store_id');
  const adminToken = sessionStorage.getItem('multipos_admin_token');

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(activeStoreId ? { 'X-Store-Id': activeStoreId } : {}),
      ...(adminToken ? { 'X-Admin-Token': adminToken } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const firstValidationError = data.errors
      ? Object.values(data.errors)[0][0]
      : null;
    throw new Error(firstValidationError || data.message || 'حدث خطأ غير متوقع.');
  }

  return data;
}

export const authService = {
  async register({ name, email, password }) {
    const data = await request('/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });

    if (data.token) {
      saveAuthSession(data.token, data.user, true, data.permissions);
    }

    return data;
  },

  async login({ email, password, remember = true }) {
    const data = await request('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (data.token) {
      saveAuthSession(data.token, data.user, remember, data.permissions);
    }

    return data;
  },

  async fetchMe() {
    const data = await request('/me', { method: 'GET' });
    if (data.user) {
      const remember = Boolean(localStorage.getItem('multipos_token'));
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem('multipos_user', JSON.stringify(data.user));
      if (data.permissions) {
        storage.setItem('multipos_permissions', JSON.stringify(data.permissions));
      }
    }
    return data;
  },

  async logout() {
    try {
      await request('/logout', { method: 'POST' });
    } finally {
      localStorage.removeItem('multipos_token');
      localStorage.removeItem('multipos_user');
      localStorage.removeItem('multipos_permissions');
      localStorage.removeItem('multipos_store');
      localStorage.removeItem('multipos_stores');
      localStorage.removeItem('multipos_selected_business');
      localStorage.removeItem('multipos_active_store_id');
      localStorage.removeItem('multipos_active_branch_id');
      sessionStorage.removeItem('multipos_token');
      sessionStorage.removeItem('multipos_user');
      sessionStorage.removeItem('multipos_permissions');
      sessionStorage.removeItem('multipos_admin_token');
      sessionStorage.removeItem('multipos_admin_expires_at');
    }
  },

  getToken() {
    return (
      localStorage.getItem('multipos_token') ||
      sessionStorage.getItem('multipos_token')
    );
  },

  getUser() {
    const rawUser =
      localStorage.getItem('multipos_user') ||
      sessionStorage.getItem('multipos_user');
    try {
      return rawUser ? JSON.parse(rawUser) : null;
    } catch {
      return null;
    }
  },

  getPermissions() {
    const raw =
      localStorage.getItem('multipos_permissions') ||
      sessionStorage.getItem('multipos_permissions');
    try {
      return raw ? JSON.parse(raw) : buildDefaultPermissions(this.getUser());
    } catch {
      return buildDefaultPermissions(this.getUser());
    }
  },

  isOwner() {
    return Boolean(this.getPermissions()?.is_owner);
  },

  isAuthenticated() {
    return Boolean(this.getToken());
  },

  // --- إدارة جلسة بوابة المدير (Admin Gate) ---
  async verifyAdmin({ identifier, password, pin }) {
    const payload = pin ? { pin } : { identifier, password };
    const data = await request('/verify-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (data.admin_token) {
      sessionStorage.setItem('multipos_admin_token', data.admin_token);
      if (data.expires_at) {
        sessionStorage.setItem('multipos_admin_expires_at', data.expires_at);
      }
    }

    return data;
  },

  async lockAdmin() {
    try {
      if (this.getAdminToken()) {
        await request('/lock-admin', { method: 'POST' });
      }
    } finally {
      sessionStorage.removeItem('multipos_admin_token');
      sessionStorage.removeItem('multipos_admin_expires_at');
    }
  },

  getAdminToken() {
    const token = sessionStorage.getItem('multipos_admin_token');
    if (!token) return null;

    const expiresAt = sessionStorage.getItem('multipos_admin_expires_at');
    if (expiresAt && new Date(expiresAt).getTime() <= Date.now()) {
      sessionStorage.removeItem('multipos_admin_token');
      sessionStorage.removeItem('multipos_admin_expires_at');
      return null;
    }

    return token;
  },

  hasValidAdminSession() {
    return Boolean(this.getAdminToken());
  },

  async updateAdminCredentials(payload) {
    const token =
      localStorage.getItem('multipos_token') ||
      sessionStorage.getItem('multipos_token');
    const activeStoreId = localStorage.getItem('multipos_active_store_id');
    const adminToken = sessionStorage.getItem('multipos_admin_token');

    const response = await fetch(`${ADMIN_API_URL}/credentials`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(activeStoreId ? { 'X-Store-Id': activeStoreId } : {}),
        ...(adminToken ? { 'X-Admin-Token': adminToken } : {}),
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const firstValidationError = data.errors
        ? Object.values(data.errors)[0][0]
        : null;
      const err = new Error(
        firstValidationError || data.message || 'تعذر تحديث بيانات أمان المدير.'
      );
      if (data.code) err.code = data.code;
      throw err;
    }

    const remember = Boolean(localStorage.getItem('multipos_token'));
    const storage = remember ? localStorage : sessionStorage;

    if (data.user) {
      storage.setItem('multipos_user', JSON.stringify(data.user));
    }
    if (data.permissions) {
      storage.setItem('multipos_permissions', JSON.stringify(data.permissions));
    }

    return data;
  },

  async loginWithGoogle(accessToken, remember = true, intent = 'login') {
    const data = await request('/google', {
      method: 'POST',
      body: JSON.stringify({ access_token: accessToken, intent }),
    });

    if (data.token) {
      saveAuthSession(data.token, data.user, remember, data.permissions);
    }

    return data;
  },

  triggerGooglePopup({ onSuccess, onError }) {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!clientId) {
      onError('مفتاح VITE_GOOGLE_CLIENT_ID غير مضاف في ملف .env');
      return;
    }

    if (!window.google?.accounts?.oauth2) {
      onError('جاري تحميل خدمة Google، انتظر ثانية وحاول مجدداً.');
      return;
    }

    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'email profile',
      callback: async (tokenResponse) => {
        if (tokenResponse?.error || !tokenResponse?.access_token) {
          onError('تم إلغاء تسجيل الدخول عبر Google.');
          return;
        }
        onSuccess(tokenResponse.access_token);
      },
    });

    tokenClient.requestAccessToken();
  },
};