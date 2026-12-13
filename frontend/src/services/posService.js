import { apiRequest } from './apiClient';

export const posService = {
  // ========================
  // 1. مسارات شاشة الكاشير (POS)
  // ========================
  async getBranches() {
    return apiRequest('/branches', { method: 'GET' });
  },

  async getProducts({ branchId, filter = 'all', search = '' } = {}) {
    const params = new URLSearchParams();
    if (branchId) params.set('branch_id', String(branchId));
    if (filter && filter !== 'all') params.set('filter', filter);
    if (search.trim()) params.set('search', search.trim());

    const query = params.toString();
    return apiRequest(`/products${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  async getOrders({ branchId, status, page = 1 } = {}) {
    const params = new URLSearchParams();
    if (branchId) params.set('branch_id', String(branchId));
    if (status) params.set('status', status);
    if (page > 1) params.set('page', String(page));

    const query = params.toString();
    return apiRequest(`/orders${query ? `?${query}` : ''}`, { method: 'GET' });
  },

  async createOrder(payload) {
    return apiRequest('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getOrder(orderId) {
    return apiRequest(`/orders/${orderId}`, { method: 'GET' });
  },

  async recallOrder(orderId) {
    return apiRequest(`/orders/${orderId}/recall`, {
      method: 'POST',
    });
  },

  // ========================
  // 2. مسارات لوحة الإدارة (محمية بـ Admin Gate)
  // ========================
  async updateAdminPin(pin) {
    return apiRequest(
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
    return apiRequest(
      '/admin/branches',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async updateBranch(branchId, payload) {
    return apiRequest(
      `/admin/branches/${branchId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async deleteBranch(branchId) {
    return apiRequest(
      `/admin/branches/${branchId}`,
      {
        method: 'DELETE',
      },
      { requireAdmin: true }
    );
  },

  // المنتجات والمخزون
  async createProduct(payload) {
    return apiRequest(
      '/admin/products',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async updateProduct(productId, payload) {
    return apiRequest(
      `/admin/products/${productId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async adjustStock(productId, payload) {
    return apiRequest(
      `/admin/products/${productId}/stock`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async deleteProduct(productId) {
    return apiRequest(
      `/admin/products/${productId}`,
      {
        method: 'DELETE',
      },
      { requireAdmin: true }
    );
  },

  // استرجاع/إلغاء الفواتير المكتملة
  async cancelOrder(orderId) {
    return apiRequest(
      `/admin/orders/${orderId}/cancel`,
      {
        method: 'POST',
      },
      { requireAdmin: true }
    );
  },

  // إدارة موظفي الكاشير
  async getEmployees() {
    return apiRequest('/admin/employees', { method: 'GET' }, { requireAdmin: true });
  },

  async createEmployee(payload) {
    return apiRequest(
      '/admin/employees',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async updateEmployee(employeeId, payload) {
    return apiRequest(
      `/admin/employees/${employeeId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      { requireAdmin: true }
    );
  },

  async deleteEmployee(employeeId) {
    return apiRequest(
      `/admin/employees/${employeeId}`,
      {
        method: 'DELETE',
      },
      { requireAdmin: true }
    );
  },
};