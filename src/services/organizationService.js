import apiClient from './apiClient';

export const organizationService = {
  listOrganizations: async () => {
    const { data } = await apiClient.get('/organizations');
    return data;
  },

  getCurrentOrganization: async () => {
    const { data } = await apiClient.get('/organizations/current');
    return data;
  },

  updateCurrentOrganization: async (payload) => {
    const { data } = await apiClient.put('/organizations/current', payload);
    return data;
  },

  createOrganization: async (payload) => {
    const { data } = await apiClient.post('/organizations', payload);
    return data;
  },

  listRoles: async () => {
    const { data } = await apiClient.get('/roles');
    return data;
  },
};
