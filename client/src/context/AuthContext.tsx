import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile, UserQuotaUpdate } from '../types';
import { authAPI } from '../services/api';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithGoogleToken: (credential: string) => Promise<void>;
  loginDemoUser: (customName?: string, customEmail?: string) => Promise<void>;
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
        setUser(data.user);
      }
    } catch (err) {
      console.error('Failed to fetch authenticated user profile', err);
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

  const loginDemoUser = async (customName?: string, customEmail?: string) => {
    setIsLoading(true);
    try {
      const demoPayload = {
        googleId: 'demo_google_1029384756',
        name: customName || 'Alex Morgan',
        email: customEmail || 'citizen@civicsense.org',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      };
      const data = await authAPI.loginWithGoogle(undefined, demoPayload);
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
        isAuthenticated: !!user,
        isLoading,
        loginWithGoogleToken,
        loginDemoUser,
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
