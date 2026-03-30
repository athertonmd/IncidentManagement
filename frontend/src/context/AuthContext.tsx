import React, { createContext, useContext, useState, useCallback } from 'react';

interface AuthTokens {
  accessToken: string;
  idToken: string;
  refreshToken?: string;
}

interface AuthContextValue {
  tokens: AuthTokens | null;
  login: (tokens: AuthTokens) => void;
  logout: () => void;
  getAccessToken: () => string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [tokens, setTokens] = useState<AuthTokens | null>(null);

  const login = useCallback((t: AuthTokens) => {
    setTokens(t);
  }, []);

  const logout = useCallback(() => {
    setTokens(null);
  }, []);

  const getAccessToken = useCallback(() => tokens?.accessToken ?? null, [tokens]);

  return (
    <AuthContext.Provider value={{ tokens, login, logout, getAccessToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
