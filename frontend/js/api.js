const BASE_URL = '/api';

/**
 * Token'lı veya tokensiz fetch wrapper.
 * Tüm isteklere JSON header'ı ve varsa Authorization ekler.
 */
async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  // 401 → token geçersiz/süresi dolmuş, login'e yönlendir
  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new CustomEvent('auth:logout'));
    throw { status: 401, message: data.message || 'Your session has expired. Please log in again.' };
  }

  if (!response.ok) {
    throw { status: response.status, message: data.message || 'Something went wrong.' };
  }

  return data;
}

// ── Auth ──────────────────────────────────────────────────────────────────────
const authAPI = {
  register: (body)              => request('/auth/register',       { method: 'POST', body: JSON.stringify(body) }),
  login:    (body)              => request('/auth/login',          { method: 'POST', body: JSON.stringify(body) }),
  forgot:   (email)             => request('/auth/forgot-password',{ method: 'POST', body: JSON.stringify({ email }) }),
  reset:    (token, newPassword)=> request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword }) }),
};

// ── Books ─────────────────────────────────────────────────────────────────────
const booksAPI = {
  getAll:  (filters = {}) => {
    const params = new URLSearchParams(
      Object.fromEntries(Object.entries(filters).filter(([, v]) => v))
    ).toString();
    return request(`/books${params ? '?' + params : ''}`);
  },
  getOne:  (id)      => request(`/books/${id}`),
  create:  (body)    => request('/books',     { method: 'POST',   body: JSON.stringify(body) }),
  update:  (id, body)=> request(`/books/${id}`,{ method: 'PUT',   body: JSON.stringify(body) }),
  remove:  (id)      => request(`/books/${id}`,{ method: 'DELETE' }),
};