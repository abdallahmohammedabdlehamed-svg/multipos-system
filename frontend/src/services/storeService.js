const BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
const API_BASE_URL = `${BASE_URL}/api`;

function getAuthToken() {
  return (
    localStorage.getItem('multipos_token') ||
    sessionStorage.getItem('multipos_token') ||
    ''
  );
}

async function request(endpoint, options = {}) {
  const token = getAuthToken();
  const activeStoreId = localStorage.getItem('multipos_active_store_id');

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(activeStoreId ? { 'X-Store-Id': activeStoreId } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const firstValidationError = data.errors
      ? Object.values(data.errors)[0]?.[0]
      : null;
    throw new Error(firstValidationError || data.message || 'حدث خطأ أثناء الاتصال بالخادم.');
  }

  return data;
}

export const storeService = {
  async getStore() {
    const data = await request('/store', { method: 'GET' });

    if (data.store) {
      localStorage.setItem('multipos_store', JSON.stringify(data.store));
      localStorage.setItem('multipos_active_store_id', String(data.store.id));
    }

    if (Array.isArray(data.stores)) {
      localStorage.setItem('multipos_stores', JSON.stringify(data.stores));
    }

    if (data.permissions) {
      const storage = localStorage.getItem('multipos_token')
        ? localStorage
        : sessionStorage;
      storage.setItem('multipos_permissions', JSON.stringify(data.permissions));
    }

    return data;
  },

  setActiveStore(store) {
    if (!store) return;
    localStorage.setItem('multipos_store', JSON.stringify(store));
    localStorage.setItem('multipos_active_store_id', String(store.id));
    localStorage.removeItem('multipos_active_branch_id');
  },

  async saveBusinessType({ business_type, business_label }) {
    const data = await request('/store/business-type', {
      method: 'POST',
      body: JSON.stringify({ business_type, business_label }),
    });

    if (data.store) {
      localStorage.setItem('multipos_store', JSON.stringify(data.store));
      localStorage.setItem('multipos_active_store_id', String(data.store.id));
      localStorage.setItem(
        'multipos_selected_business',
        JSON.stringify({
          id: data.store.business_type,
          label: data.store.business_label,
        })
      );
    }

    return data;
  },

  async saveStoreSettings(payload) {
    const data = await request('/store/settings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (data.store) {
      localStorage.setItem('multipos_store', JSON.stringify(data.store));
      localStorage.setItem('multipos_active_store_id', String(data.store.id));
    }

    return data;
  },
};