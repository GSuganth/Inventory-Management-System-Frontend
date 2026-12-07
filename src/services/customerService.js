import apiClient from './apiClient';

export const customerService = {
  listCustomers: async (params = {}) => {
    const { data } = await apiClient.get('/customers', { params });
    return data;
  },

  listOptions: async () => {
    const { data } = await apiClient.get('/customers/options');
    return data;
  },

  getCustomer: async (customerId) => {
    const { data } = await apiClient.get(`/customers/${customerId}`);
    return data;
  },

  createCustomer: async (payload) => {
    const { data } = await apiClient.post('/customers', payload);
    return data;
  },

  updateCustomer: async (customerId, payload) => {
    const { data } = await apiClient.put(`/customers/${customerId}`, payload);
    return data;
  },

  deleteCustomer: async (customerId) => {
    await apiClient.delete(`/customers/${customerId}`);
  },
};
