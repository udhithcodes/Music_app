import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, usersAPI, creatorsAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [creatorProfile, setCreatorProfile] = useState(null);
  const [creatorProfileLoading, setCreatorProfileLoading] = useState(false);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const [backendHealth, setBackendHealth] = useState('checking'); // 'online' | 'offline' | 'checking'
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'register'

  const checkHealth = useCallback(async () => {
    const health = await authAPI.getHealth();
    setBackendHealth(health.status === 'online' ? 'online' : 'offline');
  }, []);

  const fetchCreatorProfileIfApplicable = useCallback(async (role) => {
    if (role !== 'CREATOR') {
      setCreatorProfile(null);
      return null;
    }
    setCreatorProfileLoading(true);
    try {
      const cProfile = await creatorsAPI.getProfile();
      setCreatorProfile(cProfile);
      return cProfile;
    } catch (err) {
      console.error('Failed to load creator profile:', err);
      setCreatorProfile(null);
      return null;
    } finally {
      setCreatorProfileLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) {
      setUser(null);
      setCreatorProfile(null);
      setLoading(false);
      return null;
    }

    try {
      const me = await authAPI.getProfile();
      if (!me) {
        setUser(null);
        setCreatorProfile(null);
        setToken(null);
        return null;
      }

      let fullProfile = {};
      try {
        fullProfile = (await usersAPI.getProfile()) || {};
      } catch {
        // Fallback cleanly to auth/me fields if /users/profile fails transiently
      }

      const mergedUser = { ...me, ...fullProfile };
      setUser(mergedUser);
      await fetchCreatorProfileIfApplicable(mergedUser.role);
      return mergedUser;
    } catch (err) {
      console.error('Failed to load profile:', err);
      setUser(null);
      setCreatorProfile(null);
      localStorage.removeItem('token');
      setToken(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchCreatorProfileIfApplicable]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!active) return;
      await Promise.all([checkHealth(), refreshProfile()]);
    };
    init();

    const interval = setInterval(checkHealth, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [checkHealth, refreshProfile]);

  const login = async (username_or_email, password) => {
    const res = await authAPI.login({ username_or_email, password });
    if (res.access_token) {
      localStorage.setItem('token', res.access_token);
      setToken(res.access_token);
      const profile = await refreshProfile();
      setAuthModalOpen(false);
      return profile;
    }
    throw new Error('No access token returned');
  };

  const register = async ({ username, email, password, role }) => {
    const newUser = await authAPI.register({ username, email, password, role });
    try {
      await login(username, password);
    } catch {
      setAuthModalMode('login');
    }
    return newUser;
  };

  const updateUserProfile = async ({ full_name, avatar_url }) => {
    const updated = await usersAPI.updateProfile({ full_name, avatar_url });
    setUser((prev) => (prev ? { ...prev, ...updated } : updated));
    return updated;
  };

  const refreshCreatorProfile = useCallback(async () => {
    if (!user || user.role !== 'CREATOR') return null;
    return await fetchCreatorProfileIfApplicable(user.role);
  }, [user, fetchCreatorProfileIfApplicable]);

  const saveCreatorProfile = async ({ artist_name, bio, website }) => {
    const saved = creatorProfile
      ? await creatorsAPI.updateProfile({ artist_name, bio, website })
      : await creatorsAPI.createProfile({ artist_name, bio, website });
    setCreatorProfile(saved);
    return saved;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setCreatorProfile(null);
  };

  const openAuthModal = (mode = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const value = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    role: user?.role || 'GUEST',
    isAdmin: user?.role === 'ADMIN',
    isCreator: user?.role === 'CREATOR',
    loading,
    backendHealth,
    creatorProfile,
    creatorProfileLoading,
    checkHealth,
    refreshProfile,
    updateUserProfile,
    refreshCreatorProfile,
    saveCreatorProfile,
    login,
    register,
    logout,
    isAuthModalOpen,
    setAuthModalOpen,
    authModalMode,
    setAuthModalMode,
    openAuthModal,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
