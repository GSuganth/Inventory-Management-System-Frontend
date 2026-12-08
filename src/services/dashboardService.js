import apiClient from './apiClient';

export const dashboardService = {
  getSummary: async (params = {}) => {
    const { data } = await apiClient.get('/dashboard/summary', { params });
    return data;
  },

  getTrends: async (params = {}) => {
    const { data } = await apiClient.get('/dashboard/trends', { params });
    return data;
  },

  getStockDistribution: async (params = {}) => {
    const { data } = await apiClient.get('/dashboard/stock-distribution', { params });
    return data;
  },

  getLowStockAlerts: async (params = {}) => {
    const { data } = await apiClient.get('/dashboard/low-stock', { params });
    return data;
  },

  getRecentMovements: async (params = {}) => {
    const { data } = await apiClient.get('/dashboard/recent-movements', { params });
    return data;
  },
};
