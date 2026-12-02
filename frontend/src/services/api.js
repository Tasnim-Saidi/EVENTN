// Client HTTP du backend Java (agregateur-evenements).
// En dev, /api/* est relaye par Vite vers http://localhost:8081 (le prefixe /api est retire).
const BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'eventn.token';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* stockage indisponible */ }
}

// Construit "?a=1&b=2" en ignorant les valeurs vides
export function qs(params = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
}

async function request(method, path, body) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, 'Serveur injoignable. Vérifiez que le backend est démarré.');
  }
  if (res.status === 204) return null;

  const texte = await res.text();
  let data = null;
  try { data = texte ? JSON.parse(texte) : null; } catch { /* corps non JSON */ }

  if (!res.ok) {
    // Session expiree / revoquee : le contexte d'authentification deconnecte proprement l'utilisateur
    if (res.status === 401 && token) window.dispatchEvent(new Event('eventn:session-expiree'));
    // 5xx sans corps JSON du backend : c'est le proxy qui repond parce que l'API est arretee
    if (res.status >= 500 && !data?.erreur) throw new ApiError(0, 'Serveur injoignable. Vérifiez que le backend est démarré.');
    throw new ApiError(res.status, data?.erreur || `Erreur ${res.status}`);
  }
  return data;
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b ?? {}),
  put: (p, b) => request('PUT', p, b ?? {}),
  patch: (p, b) => request('PATCH', p, b ?? {}),
  delete: (p) => request('DELETE', p),
};
