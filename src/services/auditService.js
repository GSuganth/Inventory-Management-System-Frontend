import apiClient from './apiClient';

export const auditService = {
  listAuditLogs: async (params = {}) => {
    const { data } = await apiClient.get('/audit-logs', { params });
    return data;
  },
};
