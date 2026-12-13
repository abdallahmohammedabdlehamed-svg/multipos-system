import {
  apiRequest,
  clearAdminSessionStorage,
  clearAllSessionStorage,
  getStoredToken,
  getValidAdminToken,
} from './apiClient';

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

function getActiveStorage() {
  if (localStorage.getItem('multipos_token')) return localStorage;
  if (sessionStorage.getItem('multipos_token')) return sessionStorage;
  return localStorage;
}

function saveAuthSession(token, user, remember = true, permissions = null) {
  clearAllSessionStorage();

  const storage = remember ? localStorage : sessionStorage;
  const resolvedPermissions = permissions || buildDefaultPermissions(user);

  storage.setItem('multipos_token', token);
  storage.setItem('multipos_user', JSON.stringify(user));
  storage.setItem('multipos_permissions', JSON.stringify(resolvedPermissions));
}

export const authService = {
  async register({ name, email, password }) {
    const data = await apiRequest(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      },
      { skipAuthRedirect: true }
    );

    if (data.token) {
      saveAuthSession(data.token, data.user, true, data.permissions);
    }

    return data;
  },

  async login({ email, password, remember = true }) {
    const data = await apiRequest(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      { skipAuthRedirect: true }
    );

    if (data.token) {
      saveAuthSession(data.token, data.user, remember, data.permissions);
    }

    return data;
  },

  async fetchMe() {
    const data = await apiRequest('/auth/me', { method: 'GET' });
    if (data.user) {
      const storage = getActiveStorage();
      storage.setItem('multipos_user', JSON.stringify(data.user));
      if (data.permissions) {
        storage.setItem('multipos_permissions', JSON.stringify(data.permissions));
      }
    }
    return data;
  },

  async logout() {
    try {
      if (getStoredToken()) {
        await apiRequest(
          '/auth/logout',
          { method: 'POST' },
          { skipAuthRedirect: true }
        );
      }
    } catch {
      // نتجاهل أخطاء الشبكة أثناء الخروج لضمان مسح الجلسة محلياً
    } finally {
      clearAllSessionStorage();
    }
  },

  getToken() {
    return getStoredToken();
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
    const data = await apiRequest('/auth/verify-admin', {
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
      if (getValidAdminToken()) {
        await apiRequest(
          '/auth/lock-admin',
          { method: 'POST' },
          { skipAuthRedirect: true }
        );
      }
    } catch {
      // نضمن قفل الجلسة محلياً حتى لو فشل طلب الإغلاق
    } finally {
      clearAdminSessionStorage();
    }
  },

  getAdminToken() {
    return getValidAdminToken();
  },

  hasValidAdminSession() {
    return Boolean(getValidAdminToken());
  },

  async updateAdminCredentials(payload) {
    const data = await apiRequest(
      '/admin/credentials',
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );

    const storage = getActiveStorage();
    if (data.user) {
      storage.setItem('multipos_user', JSON.stringify(data.user));
    }
    if (data.permissions) {
      storage.setItem('multipos_permissions', JSON.stringify(data.permissions));
    }

    return data;
  },

  async loginWithGoogle(accessToken, remember = true, intent = 'login') {
    const data = await apiRequest(
      '/auth/google',
      {
        method: 'POST',
        body: JSON.stringify({ access_token: accessToken, intent }),
      },
      { skipAuthRedirect: true }
    );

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