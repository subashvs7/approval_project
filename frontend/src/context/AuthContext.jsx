import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import authService from '../services/authService';
import api, { setUnauthorizedHandler } from '../services/api';
import { TOKEN_KEY, USER_KEY } from '../config/constants';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  const persist = useCallback((nextToken, nextUser) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_KEY, nextToken);
      setToken(nextToken);
    }
    if (nextUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
      setUser(nextUser);
    }
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials);
      persist(data.token, data.user);
      return data.user;
    },
    [persist]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network/token errors during logout.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const fresh = await authService.me();
    persist(null, fresh);
    return fresh;
  }, [persist]);

  // Wire the global 401 handler to clear the session.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
  }, [clearSession]);

  // On boot, if we have a token, validate it and refresh the user profile.
  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const fresh = await authService.me();
        if (active) persist(null, fresh);
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    };
    bootstrap();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasRole = useCallback(
    (roles) => {
      if (!user?.role) return false;
      const list = Array.isArray(roles) ? roles : [roles];
      return list.includes(user.role.slug);
    },
    [user]
  );

  const hasPermission = useCallback(
    (permission) => {
      if (!user) return false;
      if (user.role?.slug === 'super-admin') return true;
      const perms = user.permissions || [];
      const list = Array.isArray(permission) ? permission : [permission];
      return list.some((p) => perms.includes(p));
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      refreshUser,
      setUser: (u) => persist(null, u),
      hasRole,
      hasPermission,
    }),
    [user, token, loading, login, logout, refreshUser, persist, hasRole, hasPermission]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Expose api for modules that need the raw instance.
export { api };
