// Talks to the Express API. The base URL comes from client/.env (VITE_API_URL).
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'ptp_token';
const ACTIVE_KEY = 'ptp_last_active';
export const IDLE_LIMIT_MS = 30 * 60 * 60 * 1000; // logged out after 30 hours away

export const touch = () => localStorage.setItem(ACTIVE_KEY, String(Date.now()));
export const idleTooLong = () => {
  const last = Number(localStorage.getItem(ACTIVE_KEY) || 0);
  return last > 0 && Date.now() - last > IDLE_LIMIT_MS;
};

// Each tab keeps its own login (sessionStorage), so logging in as someone else
// in another tab no longer swaps the account under this one.
// localStorage only remembers the last login, so a new tab opens logged in.
export const getToken = () => {
  let t = sessionStorage.getItem(TOKEN_KEY);
  if (!t) {
    t = localStorage.getItem(TOKEN_KEY);
    if (t) sessionStorage.setItem(TOKEN_KEY, t);
  }
  return t;
};
export const setToken = (t) => {
  if (t) {
    sessionStorage.setItem(TOKEN_KEY, t);
    localStorage.setItem(TOKEN_KEY, t);
    touch();
  } else {
    if (localStorage.getItem(TOKEN_KEY) === sessionStorage.getItem(TOKEN_KEY)) localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  }
};

async function send(path, options) {
  if (getToken()) touch();
  let res;
  try {
    res = await fetch(BASE + path, options);
  } catch {
    throw new Error("Can't reach the server. Is it running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong. Try again.');
  return data;
}

const authHeader = () => (getToken() ? { Authorization: `Bearer ${getToken()}` } : {});

export function api(path, { method = 'GET', body } = {}) {
  return send(path, {
    method,
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: body ? JSON.stringify(body) : undefined,
  });
}

// Upload one file, e.g. upload('/uploads/photo', 'photo', file)
export function upload(path, field, file) {
  const form = new FormData();
  form.append(field, file);
  return send(path, { method: 'POST', headers: authHeader(), body: form });
}

// Download a protected file (e.g. a transcript) and open it in a new tab.
export async function openFile(path) {
  const res = await fetch(BASE + path, { headers: authHeader() });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || 'Could not open the file.');
  }
  const url = URL.createObjectURL(await res.blob());
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
