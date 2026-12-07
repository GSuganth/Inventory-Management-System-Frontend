import apiClient from './apiClient';

export const authService = {
  register: async (payload) => {
    const { data } = await apiClient.post('/auth/register', payload);
    return data;
  },

  login: async (payload) => {
    const { data } = await apiClient.post('/auth/login', payload);
    return data;
  },

  logout: async (refreshToken) => {
    if (!refreshToken) return;
    await apiClient.post('/auth/logout', { refreshToken });
  },

  getMe: async () => {
    const { data } = await apiClient.get('/auth/me');
    return data;
  },

  switchOrganization: async (organizationId) => {
    const { data } = await apiClient.post('/auth/switch-organization', { organizationId });
    return data;
  },
};
