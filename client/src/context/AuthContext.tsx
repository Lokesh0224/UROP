import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile, UserQuotaUpdate, UserRole } from '../types';
import { governmentAPI, GOVERNMENT_SESSION_EXPIRED } from '../services/governmentApi';
import { authAPI } from '../services/api';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  role?: UserRole;
  loginWithGovernment: (email: string, password: string) => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithGoogleToken: (credential: string) => Promise<void>;
  loginWithEmailPassword: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUserQuota: (quota: UserQuotaUpdate) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('civic_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchCurrentUser = async () => {
    try {
      if (token) {
        const data = await authAPI.getMe();
        if (localStorage.getItem('civic_token') === token) setUser(data.user);
      }
    } catch (err) {
      // Never log an Axios error object: it can contain the Authorization header.
      if (localStorage.getItem('civic_token') !== token) return;
      localStorage.removeItem('civic_token');
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCurrentUser();
    } else {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const expired = () => { setToken(null); setUser(null); setIsLoading(false); };
    window.addEventListener(GOVERNMENT_SESSION_EXPIRED, expired);
    return () => window.removeEventListener(GOVERNMENT_SESSION_EXPIRED, expired);
  }, []);

  const loginWithGovernment = async (email: string, password: string) => {
    const data = await governmentAPI.login(email, password);
    localStorage.setItem('civic_token', data.token);
    setToken(data.token); setUser(data.user);
  };

  const loginWithGoogleToken = async (credential: string) => {
    setIsLoading(true);
    try {
      const data = await authAPI.loginWithGoogle(credential);
      localStorage.setItem('civic_token', data.token);
      setToken(data.token);
      setUser(data.user);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithEmailPassword = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const data = await authAPI.loginWithEmailPassword(email, password);
      localStorage.setItem('civic_token', data.token);
      setToken(data.token);
      setUser(data.user);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setIsLoading(true);
    try {
      const data = await authAPI.register(name, email, password);
      localStorage.setItem('civic_token', data.token);
      setToken(data.token);
      setUser(data.user);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('civic_token');
    setToken(null);
    setUser(null);
  };

  const updateUserQuota = (quota: UserQuotaUpdate) => {
    if (user) {
      setUser({
        ...user,
        postsCountYear: quota.postsCountYear,
        upvotesCountYear: quota.upvotesCountYear,
        postsLeft: quota.postsLeft,
        upvotesLeft: quota.upvotesLeft,
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user ? user.role ?? 'citizen' : undefined,
        loginWithGovernment,
        isAuthenticated: !!user,
        isLoading,
        loginWithGoogleToken,
        loginWithEmailPassword,
        register,
        logout,
        updateUserQuota,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
