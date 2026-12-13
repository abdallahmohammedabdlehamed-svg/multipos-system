import { apiRequest } from './apiClient';
import { setOnboardingCompleted } from '../utils/onboardingFlow';

function getActiveStorage() {
  if (localStorage.getItem('multipos_token')) return localStorage;
  if (sessionStorage.getItem('multipos_token')) return sessionStorage;
  return localStorage;
}

function syncStoreInList(store) {
  if (!store || store.id == null) return;

  try {
    const rawList = localStorage.getItem('multipos_stores');
    const list = rawList ? JSON.parse(rawList) : [];
    if (!Array.isArray(list)) return;

    const index = list.findIndex((item) => String(item.id) === String(store.id));
    const nextList =
      index > -1
        ? list.map((item, idx) => (idx === index ? { ...item, ...store } : item))
        : [...list, store];

    localStorage.setItem('multipos_stores', JSON.stringify(nextList));
  } catch {
    // نتجاهل أخطاء قراءة/كتابة قائمة المتاجر المحلية
  }
}

function persistActiveStore(store, permissions = null) {
  if (!store) return;

  localStorage.setItem('multipos_store', JSON.stringify(store));
  if (store.id != null) {
    localStorage.setItem('multipos_active_store_id', String(store.id));
  }
  syncStoreInList(store);

  const userRaw =
    localStorage.getItem('multipos_user') ||
    sessionStorage.getItem('multipos_user');
  let currentUser;
  try {
    currentUser = userRaw ? JSON.parse(userRaw) : null;
  } catch {
    currentUser = null;
  }

  if (Number(store.onboarding_step ?? 0) >= 4 && currentUser) {
    setOnboardingCompleted(currentUser, true);
  }

  if (permissions) {
    const storage = getActiveStorage();
    storage.setItem('multipos_permissions', JSON.stringify(permissions));
  }
}

export const storeService = {
  async getStore() {
    const data = await apiRequest('/store', { method: 'GET' });

    if (Array.isArray(data.stores)) {
      localStorage.setItem('multipos_stores', JSON.stringify(data.stores));
    }

    if (data.store) {
      persistActiveStore(data.store, data.permissions);
    } else if (data.permissions) {
      const storage = getActiveStorage();
      storage.setItem('multipos_permissions', JSON.stringify(data.permissions));
    }

    return data;
  },

  setActiveStore(store) {
    if (!store) return;
    localStorage.setItem('multipos_store', JSON.stringify(store));
    if (store.id != null) {
      localStorage.setItem('multipos_active_store_id', String(store.id));
    }
    syncStoreInList(store);
    localStorage.removeItem('multipos_active_branch_id');
  },

  async saveBusinessType({ business_type, business_label }) {
    const data = await apiRequest('/store/business-type', {
      method: 'POST',
      body: JSON.stringify({ business_type, business_label }),
    });

    if (data.store) {
      persistActiveStore(data.store, data.permissions);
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
    const data = await apiRequest('/store/settings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (data.store) {
      persistActiveStore(data.store, data.permissions);
    }

    return data;
  },
};