import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  // On page load, if a token is saved, ask the API who it belongs to.
  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then((d) => setUser(d.user ?? d))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const start = (d) => {
    setToken(d.token);
    setUser(d.user);
    return d.user;
  };

  const login = async (email, password) => start(await api('/auth/login', { method: 'POST', body: { email, password } }));
  const register = async (form) => start(await api('/auth/register', { method: 'POST', body: form }));
  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Where each role goes after logging in.
export const homeFor = (user) =>
  user?.role === 'admin' ? '/admin' : user?.role === 'tutor' ? '/tutor' : '/dashboard';
