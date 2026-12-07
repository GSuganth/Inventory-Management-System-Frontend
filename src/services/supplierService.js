import apiClient from './apiClient';

export const supplierService = {
  listSuppliers: async (params = {}) => {
    const { data } = await apiClient.get('/suppliers', { params });
    return data;
  },

  listOptions: async () => {
    const { data } = await apiClient.get('/suppliers/options');
    return data;
  },

  getSupplier: async (supplierId) => {
    const { data } = await apiClient.get(`/suppliers/${supplierId}`);
    return data;
  },

  createSupplier: async (payload) => {
    const { data } = await apiClient.post('/suppliers', payload);
    return data;
  },

  updateSupplier: async (supplierId, payload) => {
    const { data } = await apiClient.put(`/suppliers/${supplierId}`, payload);
    return data;
  },

  deleteSupplier: async (supplierId) => {
    await apiClient.delete(`/suppliers/${supplierId}`);
  },
};
