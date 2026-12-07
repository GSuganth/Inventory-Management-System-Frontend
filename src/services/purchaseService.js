import apiClient from './apiClient';

export const purchaseService = {
  listPurchaseOrders: async (params = {}) => {
    const { data } = await apiClient.get('/purchase-orders', { params });
    return data;
  },

  getPurchaseOrder: async (orderId) => {
    const { data } = await apiClient.get(`/purchase-orders/${orderId}`);
    return data;
  },

  createPurchaseOrder: async (payload) => {
    const { data } = await apiClient.post('/purchase-orders', payload);
    return data;
  },

  updatePurchaseOrder: async (orderId, payload) => {
    const { data } = await apiClient.put(`/purchase-orders/${orderId}`, payload);
    return data;
  },

  markAsOrdered: async (orderId) => {
    const { data } = await apiClient.post(`/purchase-orders/${orderId}/order`);
    return data;
  },

  receivePurchaseOrder: async (orderId, payload = null) => {
    const { data } = await apiClient.post(`/purchase-orders/${orderId}/receive`, payload || {});
    return data;
  },

  cancelPurchaseOrder: async (orderId) => {
    const { data } = await apiClient.post(`/purchase-orders/${orderId}/cancel`);
    return data;
  },

  deletePurchaseOrder: async (orderId) => {
    await apiClient.delete(`/purchase-orders/${orderId}`);
  },
};
