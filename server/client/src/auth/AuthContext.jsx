import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken, idleTooLong } from '../api.js';

const AuthContext = createContext(null);

// Away for more than 30 hours? Start logged out.
function savedToken() {
  if (getToken() && idleTooLong()) setToken(null);
  return getToken();
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(savedToken()));

  // On page load, if a token is saved, ask the API who it belongs to.
  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then((d) => setUser(d.user ?? d))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  // If the tab stays open but unused for 30 hours, log out.
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      if (idleTooLong()) logout();
    }, 10 * 60 * 1000);
    return () => clearInterval(timer);
  }, [user]);

  // `before` can play an animation; the app switches pages once it covers the screen.
  const start = async (d, before) => {
    setToken(d.token);
    if (before) await before();
    setUser(d.user);
    return d.user;
  };

  const login = async (email, password, before) => start(await api('/auth/login', { method: 'POST', body: { email, password } }), before);
  const register = async (form, before) => start(await api('/auth/register', { method: 'POST', body: form }), before);
  function logout() {
    setToken(null);
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Where each role goes after logging in.
export const homeFor = (user) =>
  user?.role === 'admin' ? '/admin' : user?.role === 'tutor' ? '/tutor' : '/dashboard';
