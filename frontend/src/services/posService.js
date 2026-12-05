import { authService } from './authService';

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
const API_BASE_URL = `${BASE_URL}/api`;

async function request(endpoint, options = {}, { requireAdmin = false } = {}) {
  const token = authService.getToken();
  const activeStoreId = localStorage.getItem('multipos_active_store_id');
  const adminToken = requireAdmin ? authService.getAdminToken() : null;

  if (requireAdmin && !adminToken) {
    const error = new Error('يتطلب هذا الإجراء تسجيل الدخول إلى لوحة الإدارة.');
    error.code = 'ADMIN_GATE_REQUIRED';
    throw error;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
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
    if (
      response.status === 403 &&
      (data.code === 'ADMIN_GATE_REQUIRED' || data.code === 'ADMIN_GATE_EXPIRED')
    ) {
      sessionStorage.removeItem('multipos_admin_token');
      sessionStorage.removeItem('multipos_admin_expires_at');
    }

    const firstValidationError = data.errors
      ? Object.values(data.errors)[0]?.[0]
      : null;
    const error = new Error(
      firstValidationError || data.message || 'حدث خطأ أثناء الاتصال بالخادم.'
    );
    error.code = data.code || null;
    error.status = response.status;
    throw error;
  }

  return data;
}

export const posService = {
  // ========================
  // 1. مسارات شاشة الكاشير (POS)
  // ========================
  async getBranches() {
    return request('/branches', { method: 'GET' });
  },

  async getProducts({ branchId, filter = 'all', search = '' } = {}) {
    const params = new URLSearchParams();
    if (branchId) params.set('branch_id', String(branchId));
    if (filter && filter !== 'all') params.set('filter', filter);
    if (search.trim()) params.set('search', search.trim());

    const query = params.toString();
    return request(`/products${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  async getOrders({ branchId, status, page = 1 } = {}) {
    const params = new URLSearchParams();
    if (branchId) params.set('branch_id', String(branchId));
    if (status) params.set('status', status);
    if (page > 1) params.set('page', String(page));

    const query = params.toString();
    return request(`/orders${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  async createOrder(payload) {
    return request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getOrder(orderId) {
    return request(`/orders/${orderId}`, { method: 'GET' });
  },

  async recallOrder(orderId) {
    return request(`/orders/${orderId}/recall`, {
      method: 'POST',
    });
  },

  // ========================
  // 2. مسارات لوحة الإدارة (محمية بـ Admin Gate)
  // ========================
  async updateAdminPin(pin) {
    return request(
      '/admin/pin',
      {
        method: 'POST',
        body: JSON.stringify({ pin }),
      },
      { requireAdmin: true }
    );
  },

  // الفروع
  async createBranch(payload) {
    return request(
      '/admin/branches',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async updateBranch(branchId, payload) {
    return request(
      `/admin/branches/${branchId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async deleteBranch(branchId) {
    return request(
      `/admin/branches/${branchId}`,
      {
        method: 'DELETE',
      },
      { requireAdmin: true }
    );
  },

  // المنتجات والمخزون
  async createProduct(payload) {
    return request(
      '/admin/products',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async updateProduct(productId, payload) {
    return request(
      `/admin/products/${productId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async adjustStock(productId, payload) {
    return request(
      `/admin/products/${productId}/stock`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async deleteProduct(productId) {
    return request(
      `/admin/products/${productId}`,
      {
        method: 'DELETE',
      },
      { requireAdmin: true }
    );
  },

  // استرجاع/إلغاء الفواتير المكتملة
  async cancelOrder(orderId) {
    return request(
      `/admin/orders/${orderId}/cancel`,
      {
        method: 'POST',
      },
      { requireAdmin: true }
    );
  },

  // إدارة موظفي الكاشير
  async getEmployees() {
    return request('/admin/employees', { method: 'GET' }, { requireAdmin: true });
  },

  async createEmployee(payload) {
    return request(
      '/admin/employees',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async updateEmployee(employeeId, payload) {
    return request(
      `/admin/employees/${employeeId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async deleteEmployee(employeeId) {
    return request(
      `/admin/employees/${employeeId}`,
      {
        method: 'DELETE',
      },
      { requireAdmin: true }
    );
  },
};