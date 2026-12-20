import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, getStoredToken, setStoredToken, setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext(null);

export function getDefaultRouteForRole(role) {
  return role === 'supplier' ? '/requests/nearby' : '/requests/mine';
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredToken()));

  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);
  const isHandling401Ref = useRef(false);

  useEffect(() => {
    locationRef.current = location;
  }, [location]);

  const clearSession = useCallback(() => {
    setStoredToken('');
    setToken('');
    setUser(null);
  }, []);

  const handleUnauthorized = useCallback(() => {
    if (isHandling401Ref.current) return;
    isHandling401Ref.current = true;

    clearSession();
    toast.error('Session expired, please log in again');

    const current = locationRef.current;
    const isAuthPage = current.pathname === '/login' || current.pathname === '/register';
    if (!isAuthPage) {
      navigate('/login', { replace: true, state: { from: current } });
    }

    setTimeout(() => {
      isHandling401Ref.current = false;
    }, 500);
  }, [clearSession, navigate]);

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => setUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  // Hydrate authenticated user on initial boot
  useEffect(() => {
    let active = true;
    const initialToken = getStoredToken();

    if (!initialToken) {
      setAuthLoading(false);
      return undefined;
    }

    api
      .me({ skipUnauthorized: true })
      .then((data) => {
        if (!active) return;
        setUser(data?.user || null);
      })
      .catch(() => {
        if (!active) return;
        clearSession();
      })
      .finally(() => {
        if (!active) return;
        setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async ({ email, password }) => {
    const data = await api.login({ email, password });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.register(payload);
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    toast.success('Signed out');
    navigate('/login', { replace: true });
  }, [clearSession, navigate]);

  const refreshMe = useCallback(async () => {
    if (!getStoredToken()) return null;
    const data = await api.me();
    setUser(data?.user || null);
    return data?.user || null;
  }, []);

  const value = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    authLoading,
    login,
    register,
    logout,
    refreshMe,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
