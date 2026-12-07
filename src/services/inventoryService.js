import apiClient from './apiClient';

export const inventoryService = {
  listInventory: async (params = {}) => {
    const { data } = await apiClient.get('/inventory', { params });
    return data;
  },

  adjustStock: async (payload) => {
    const { data } = await apiClient.post('/inventory/adjustments', payload);
    return data;
  },

  transferStock: async (payload) => {
    const { data } = await apiClient.post('/inventory/transfers', payload);
    return data;
  },

  updateReorderLevel: async (inventoryId, reorderLevel) => {
    const { data } = await apiClient.patch(`/inventory/${inventoryId}/reorder-level`, {
      reorderLevel,
    });
    return data;
  },

  listMovements: async (params = {}) => {
    const { data } = await apiClient.get('/inventory/movements', { params });
    return data;
  },
};
