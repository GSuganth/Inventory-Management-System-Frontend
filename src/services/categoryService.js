import apiClient from './apiClient';

export const categoryService = {
  listCategories: async (params = {}) => {
    const { data } = await apiClient.get('/categories', { params });
    return data;
  },

  listOptions: async () => {
    const { data } = await apiClient.get('/categories/options');
    return data;
  },

  getCategory: async (categoryId) => {
    const { data } = await apiClient.get(`/categories/${categoryId}`);
    return data;
  },

  createCategory: async (payload) => {
    const { data } = await apiClient.post('/categories', payload);
    return data;
  },

  updateCategory: async (categoryId, payload) => {
    const { data } = await apiClient.put(`/categories/${categoryId}`, payload);
    return data;
  },

  deleteCategory: async (categoryId) => {
    await apiClient.delete(`/categories/${categoryId}`);
  },
};
