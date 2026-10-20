import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '../types';
import { supabase } from '../lib/supabase';
import { ensureUserProfile, fetchProfile, signIn, signOut, signUp } from '../services/userService';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User | null>;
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
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const authUser = session.user;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      let profile = await fetchProfile(authUser.id);
      if (!profile) {
        profile = await ensureUserProfile(authUser);
      }
      if (profile) return profile;
    } catch {
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        continue;
      }
    }
    break;
  }

  // Never treat JWT user_metadata as admin — role must come from profiles.
  return {
    id: authUser.id,
    name: authUser.user_metadata?.name ?? authUser.email?.split('@')[0] ?? 'User',
    email: authUser.email ?? '',
    institution: authUser.user_metadata?.institution ?? '',
    role: 'reader',
    createdAt: authUser.created_at,
  };
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [hasSession, setHasSession] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const syncSession = async () => {
      setIsLoading(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!mounted) return;

      setHasSession(!!session?.user);
      if (!session?.user) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      const profile = await loadUserFromSession();
      if (!mounted) return;
      setUser(profile);
      setIsLoading(false);
    };

    syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      setHasSession(!!session?.user);
      if (!session?.user) {
        setUser(null);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const profile = await loadUserFromSession();
      if (!mounted) return;
      setUser(profile);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string): Promise<User | null> => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { session } = await signIn(email, password);
      if (!session?.user) return null;
      setHasSession(true);
      const profile = await loadUserFromSession();
      setUser(profile);
      return profile;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
      return null;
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
        setHasSession(true);
        const profile = await loadUserFromSession();
        setUser(profile);
        return true;
      }
      const profile = await loadUserFromSession();
      if (profile) {
        setHasSession(true);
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
    setHasSession(false);
  };

  const refreshUser = async () => {
    const profile = await loadUserFromSession();
    setUser(profile);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: hasSession,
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
