import { useState, useEffect, useCallback, useRef } from 'react';
import { apiClient } from '../helpers/auth';

export interface UseAuthReturn {
  user: any;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  handleLogout: () => Promise<void>;
  checkAuthStatus: () => Promise<void>;
  setError: (error: string | null) => void;
}

export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<any | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestVersion = useRef(0);
  const loggingOut = useRef(false);

  const checkAuthStatus = useCallback(async () => {
    if (loggingOut.current) return;
    const version = ++requestVersion.current;
    try {
      const response = await apiClient.get('/auth/user');
      if (version !== requestVersion.current) return;

      if (response.data.user) {
        setUser(response.data.user);
        setIsAuthenticated(true);
        setError(null);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (err: any) {
      if (version !== requestVersion.current) return;
      if (err.response?.status === 401) {
        setError('Your session has expired. Please log in again.');
        setUser(null);
        setIsAuthenticated(false);
      }
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    if (loggingOut.current) return;
    loggingOut.current = true;
    const version = ++requestVersion.current;
    try {
      await apiClient.post('/auth/logout', {});
      if (version !== requestVersion.current) return;
      setUser(null);
      setIsAuthenticated(false);
      setError(null);
    } catch (err) {
      if (version !== requestVersion.current) return;
      console.error('Logout failed:', err);
      setError('Logout failed. Please try again to end your session.');
    } finally {
      loggingOut.current = false;
      if (version === requestVersion.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
    return () => {
      requestVersion.current += 1;
    };
  }, [checkAuthStatus]);

  return {
    user,
    isAuthenticated,
    loading,
    error,
    handleLogout,
    checkAuthStatus,
    setError,
  };
}
