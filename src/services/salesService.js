import apiClient from './apiClient';

export const salesService = {
  listSalesOrders: async (params = {}) => {
    const { data } = await apiClient.get('/sales-orders', { params });
    return data;
  },

  getSalesOrder: async (orderId) => {
    const { data } = await apiClient.get(`/sales-orders/${orderId}`);
    return data;
  },

  createSalesOrder: async (payload) => {
    const { data } = await apiClient.post('/sales-orders', payload);
    return data;
  },

  updateSalesOrder: async (orderId, payload) => {
    const { data } = await apiClient.put(`/sales-orders/${orderId}`, payload);
    return data;
  },

  confirmSalesOrder: async (orderId) => {
    const { data } = await apiClient.post(`/sales-orders/${orderId}/confirm`);
    return data;
  },

  fulfillSalesOrder: async (orderId, payload = null) => {
    const { data } = await apiClient.post(`/sales-orders/${orderId}/fulfill`, payload || {});
    return data;
  },

  cancelSalesOrder: async (orderId) => {
    const { data } = await apiClient.post(`/sales-orders/${orderId}/cancel`);
    return data;
  },

  deleteSalesOrder: async (orderId) => {
    await apiClient.delete(`/sales-orders/${orderId}`);
  },
};
