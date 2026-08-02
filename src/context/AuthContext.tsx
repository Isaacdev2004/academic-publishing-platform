import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '../types';
import { supabase } from '../lib/supabase';
import { fetchProfile, signIn, signOut, signUp } from '../services/userService';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string, institution: string, role: UserRole) => Promise<boolean>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  isLoading: boolean;
  authError: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

async function loadUserFromSession(): Promise<User | null> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;

  try {
    return await fetchProfile(session.user.id);
  } catch {
    return {
      id: session.user.id,
      name: session.user.user_metadata?.name ?? session.user.email?.split('@')[0] ?? 'User',
      email: session.user.email ?? '',
      institution: session.user.user_metadata?.institution ?? '',
      role: (session.user.user_metadata?.role as UserRole) ?? 'reader',
      createdAt: session.user.created_at,
    };
  }
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    loadUserFromSession()
      .then(setUser)
      .finally(() => setIsLoading(false));

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profile = await loadUserFromSession();
        setUser(profile);
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { session } = await signIn(email, password);
      if (!session?.user) return false;
      const profile = await loadUserFromSession();
      setUser(profile);
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    institution: string,
    role: UserRole
  ): Promise<boolean> => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { session } = await signUp(name, email, password, institution, role);
      if (session?.user) {
        const profile = await loadUserFromSession();
        setUser(profile);
        return true;
      }
      // Email confirmation may be required
      const profile = await loadUserFromSession();
      if (profile) {
        setUser(profile);
        return true;
      }
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Registration failed');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    signOut().catch(console.error);
    setUser(null);
  };

  const refreshUser = async () => {
    const profile = await loadUserFromSession();
    setUser(profile);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        refreshUser,
        isLoading,
        authError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
