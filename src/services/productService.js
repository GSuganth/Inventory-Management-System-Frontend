import apiClient from './apiClient';

export const productService = {
  listProducts: async (params = {}) => {
    const { data } = await apiClient.get('/products', { params });
    return data;
  },

  getProduct: async (productId) => {
    const { data } = await apiClient.get(`/products/${productId}`);
    return data;
  },

  createProduct: async (payload) => {
    const { data } = await apiClient.post('/products', payload);
    return data;
  },

  updateProduct: async (productId, payload) => {
    const { data } = await apiClient.put(`/products/${productId}`, payload);
    return data;
  },

  deleteProduct: async (productId) => {
    await apiClient.delete(`/products/${productId}`);
  },
};
