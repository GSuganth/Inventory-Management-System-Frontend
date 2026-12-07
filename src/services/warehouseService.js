import apiClient from './apiClient';

export const warehouseService = {
  listWarehouses: async (params = {}) => {
    const { data } = await apiClient.get('/warehouses', { params });
    return data;
  },

  listOptions: async () => {
    const { data } = await apiClient.get('/warehouses/options');
    return data;
  },

  getWarehouse: async (warehouseId) => {
    const { data } = await apiClient.get(`/warehouses/${warehouseId}`);
    return data;
  },

  createWarehouse: async (payload) => {
    const { data } = await apiClient.post('/warehouses', payload);
    return data;
  },

  updateWarehouse: async (warehouseId, payload) => {
    const { data } = await apiClient.put(`/warehouses/${warehouseId}`, payload);
    return data;
  },

  deleteWarehouse: async (warehouseId) => {
    await apiClient.delete(`/warehouses/${warehouseId}`);
  },
};
