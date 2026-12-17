import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { apiRequest, clearAuthToken, getAuthToken, setAuthToken } from '@/api/client';
import { AuthContext, type RegisterPayload } from '@/context/auth-context';
import type { UserProfile } from '@/types';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);

  const hydrateSession = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setInitializing(false);
      return;
    }
    try {
      const data = await apiRequest<{ user: UserProfile }>('/auth/me');
      setUser(data.user);
    } catch {
      clearAuthToken();
      setUser(null);
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ user: UserProfile; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
  };

  const register = async (payload: RegisterPayload) => {
    const data = await apiRequest<{ user: UserProfile; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    setUser(data.user);
  };

  const demoLogin = async () => {
    const data = await apiRequest<{ user: UserProfile; token: string }>('/auth/demo-login', {
      method: 'POST',
    });
    setAuthToken(data.token);
    setUser(data.user);
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout
    }
    clearAuthToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, initializing, login, register, demoLogin, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}
