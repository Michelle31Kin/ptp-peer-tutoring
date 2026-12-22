// Talks to the Express API. The base URL comes from client/.env (VITE_API_URL).
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'ptp_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function send(path, options) {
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
