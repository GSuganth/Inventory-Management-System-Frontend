import apiClient from './apiClient';

export const userService = {
  listMembers: async (params = {}) => {
    const { data } = await apiClient.get('/users', { params });
    return data;
  },

  getMember: async (membershipId) => {
    const { data } = await apiClient.get(`/users/${membershipId}`);
    return data;
  },

  addMember: async (payload) => {
    const { data } = await apiClient.post('/users', payload);
    return data;
  },

  updateMember: async (membershipId, payload) => {
    const { data } = await apiClient.patch(`/users/${membershipId}`, payload);
    return data;
  },

  removeMember: async (membershipId) => {
    await apiClient.delete(`/users/${membershipId}`);
  },

  updateMyProfile: async (payload) => {
    const { data } = await apiClient.put('/users/me', payload);
    return data;
  },

  changeMyPassword: async (payload) => {
    await apiClient.put('/users/me/password', payload);
  },
};
