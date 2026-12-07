import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './contexts';
import { authService } from '../services/authService';
import { setAuthFailureHandler } from '../services/apiClient';
import { tokenStorage } from '../utils/tokenStorage';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [activeOrganization, setActiveOrganization] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    setActiveOrganization(null);
    setOrganizations([]);
  }, []);

  const applyAuthResponse = useCallback((data) => {
    tokenStorage.setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    setActiveOrganization(data.activeOrganization);
    setOrganizations(data.organizations || []);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(() => {
      clearSession();
    });

    const bootstrapSession = async () => {
      const accessToken = tokenStorage.getAccessToken();
      if (!accessToken) {
        setIsLoading(false);
        return;
      }
      try {
        const profile = await authService.getMe();
        setUser(profile.user);
        setActiveOrganization(profile.activeOrganization);
        setOrganizations(profile.organizations || []);
      } catch {
        clearSession();
      } finally {
        setIsLoading(false);
      }
    };

    bootstrapSession();
  }, [clearSession]);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials);
      applyAuthResponse(data);
      return data;
    },
    [applyAuthResponse]
  );

  const register = useCallback(
    async (payload) => {
      const data = await authService.register(payload);
      applyAuthResponse(data);
      return data;
    },
    [applyAuthResponse]
  );

  const switchOrganization = useCallback(
    async (organizationId) => {
      const data = await authService.switchOrganization(organizationId);
      applyAuthResponse(data);
      return data;
    },
    [applyAuthResponse]
  );

  const refreshProfile = useCallback(async () => {
    const profile = await authService.getMe();
    setUser(profile.user);
    setActiveOrganization(profile.activeOrganization);
    setOrganizations(profile.organizations || []);
    return profile;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    try {
      await authService.logout(refreshToken);
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      activeOrganization,
      organizations,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      switchOrganization,
      refreshProfile,
    }),
    [
      user,
      activeOrganization,
      organizations,
      isLoading,
      login,
      register,
      logout,
      switchOrganization,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
