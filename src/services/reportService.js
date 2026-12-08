import apiClient from './apiClient';

export const reportService = {
  getInventoryValuation: async (params = {}) => {
    const { data } = await apiClient.get('/reports/inventory-valuation', { params });
    return data;
  },

  getLowStockReport: async (params = {}) => {
    const { data } = await apiClient.get('/reports/low-stock', { params });
    return data;
  },

  getSalesPurchaseSummary: async (params = {}) => {
    const { data } = await apiClient.get('/reports/sales-purchase-summary', { params });
    return data;
  },

  getTopSellingProducts: async (params = {}) => {
    const { data } = await apiClient.get('/reports/top-selling-products', { params });
    return data;
  },
};
